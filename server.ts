import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import dotenv from "dotenv";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { Firestore, getFirestore } from "firebase-admin/firestore";

dotenv.config();

// ==================== SERVER AUTH & DATA STORE ====================
const DATA_DIR = path.join(process.cwd(), ".maestro_data");
const SECRET_FILE = path.join(DATA_DIR, ".session_secret");

function getOrCreateSigningKey(): string {
  const configuredSecret = process.env.SESSION_SECRET;
  if (configuredSecret) {
    if (configuredSecret.length < 32) {
      throw new Error("SESSION_SECRET must contain at least 32 characters.");
    }
    return configuredSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production.");
  }

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, "utf8").trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch (error) {
    throw new Error("Unable to load or persist the local session signing key.", { cause: error });
  }
}

const AUTH_SECRET = getOrCreateSigningKey();
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_COOKIE_NAME = "maestro_session";
const ADMIN_BOOTSTRAP_SECRET = process.env.ADMIN_BOOTSTRAP_SECRET;
if (ADMIN_BOOTSTRAP_SECRET && ADMIN_BOOTSTRAP_SECRET.length < 32) {
  throw new Error("ADMIN_BOOTSTRAP_SECRET must contain at least 32 characters.");
}

function matchesAdminBootstrapSecret(candidate: unknown): boolean {
  if (!ADMIN_BOOTSTRAP_SECRET || typeof candidate !== "string") return false;
  const expectedDigest = crypto.createHash("sha256").update(ADMIN_BOOTSTRAP_SECRET).digest();
  const candidateDigest = crypto.createHash("sha256").update(candidate).digest();
  return crypto.timingSafeEqual(expectedDigest, candidateDigest);
}

const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const serviceAccount = serviceAccountJson
  ? JSON.parse(serviceAccountJson) as { project_id?: string; private_key?: string }
  : null;
if (serviceAccount?.private_key) {
  serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
}

const adminApp = getApps()[0] || initializeApp({
  credential: serviceAccount ? cert(serviceAccount as Parameters<typeof cert>[0]) : applicationDefault(),
  ...(process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || serviceAccount?.project_id
    ? { projectId: process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || serviceAccount?.project_id }
    : {}),
});
const firestore: Firestore = getFirestore(adminApp);

type ServerUserRole = "admin" | "community";

interface StoredUser {
  id: string;
  name: string;
  email: string;
  emailLower: string;
  role: ServerUserRole;
  certTitle: string;
  primaryDomain: string;
  avatarBg: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt?: string;
}

interface SharedGlossaryMetadata {
  updatedAt: string | null;
  updatedBy: string | null;
}

const usersCollection = firestore.collection("users");
const termsCollection = firestore.collection("terms");
const aiUsageCollection = firestore.collection("ai_usage");
const glossaryMetadataRef = firestore.collection("system").doc("glossary");
const bootstrapMetadataRef = firestore.collection("system").doc("bootstrap");
const emailIndexCollection = firestore.collection("user_emails");
const DAILY_AI_REQUEST_LIMIT = Number(process.env.GEMINI_DAILY_REQUEST_LIMIT || 30);
if (!Number.isInteger(DAILY_AI_REQUEST_LIMIT) || DAILY_AI_REQUEST_LIMIT < 1 || DAILY_AI_REQUEST_LIMIT > 1000) {
  throw new Error("GEMINI_DAILY_REQUEST_LIMIT must be an integer between 1 and 1000.");
}

async function consumeDailyAiQuota(userId: string): Promise<boolean> {
  const usageId = crypto.createHash("sha256").update(userId).digest("hex");
  const usageRef = aiUsageCollection.doc(usageId);
  const today = new Date().toISOString().slice(0, 10);

  return firestore.runTransaction(async (transaction) => {
    const usageSnapshot = await transaction.get(usageRef);
    const usedToday = usageSnapshot.get("date") === today
      ? Number(usageSnapshot.get("count") || 0)
      : 0;
    if (usedToday >= DAILY_AI_REQUEST_LIMIT) return false;

    transaction.set(usageRef, {
      date: today,
      count: usedToday + 1,
      updatedAt: new Date().toISOString(),
    });
    return true;
  });
}

async function getUsers(): Promise<StoredUser[]> {
  const snapshot = await usersCollection.get();
  return snapshot.docs.map((userDoc) => userDoc.data() as StoredUser);
}

async function getUserById(id: string): Promise<StoredUser | null> {
  const snapshot = await usersCollection.doc(id).get();
  return snapshot.exists ? snapshot.data() as StoredUser : null;
}

async function getUserByEmail(emailLower: string): Promise<StoredUser | null> {
  const snapshot = await usersCollection.where("emailLower", "==", emailLower).limit(1).get();
  return snapshot.empty ? null : snapshot.docs[0].data() as StoredUser;
}

async function saveUser(user: StoredUser): Promise<void> {
  const userRef = usersCollection.doc(user.id);
  const emailRef = emailIndexCollection.doc(
    crypto.createHash("sha256").update(user.emailLower).digest("hex")
  );
  await firestore.runTransaction(async (transaction) => {
    const userSnapshot = await transaction.get(userRef);
    const emailSnapshot = await transaction.get(emailRef);
    if (emailSnapshot.exists && emailSnapshot.get("uid") !== user.id) {
      throw new Error("An account with this email already exists.");
    }

    const previousEmailLower = userSnapshot.exists
      ? userSnapshot.get("emailLower") as string | undefined
      : undefined;
    const previousEmailRef = previousEmailLower && previousEmailLower !== user.emailLower
      ? emailIndexCollection.doc(
          crypto.createHash("sha256").update(previousEmailLower).digest("hex")
        )
      : null;
    const previousEmailSnapshot = previousEmailRef
      ? await transaction.get(previousEmailRef)
      : null;

    transaction.set(userRef, user);
    transaction.set(emailRef, {
      uid: user.id,
      emailLower: user.emailLower,
      updatedAt: new Date().toISOString(),
    });
    if (previousEmailRef && previousEmailSnapshot?.get("uid") === user.id) {
      transaction.delete(previousEmailRef);
    }
  });
}

async function getTerms(): Promise<Record<string, unknown>[]> {
  const snapshot = await termsCollection.get();
  return snapshot.docs.map((termDoc) => ({ ...termDoc.data(), id: termDoc.id }));
}

function isValidTermArray(value: unknown): value is Record<string, unknown>[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  return value.every((term) => {
    if (
      !term ||
      typeof term !== "object" ||
      typeof term.id !== "string" ||
      !term.id.trim() ||
      term.id.includes("/") ||
      typeof term.termEng !== "string" ||
      typeof term.termSpa !== "string" ||
      ids.has(term.id)
    ) {
      return false;
    }
    ids.add(term.id);
    return true;
  });
}

async function saveTerms(terms: Record<string, unknown>[], updatedBy: string): Promise<string> {
  const updatedAt = new Date().toISOString();
  for (let offset = 0; offset < terms.length; offset += 400) {
    const batch = firestore.batch();
    for (const term of terms.slice(offset, offset + 400)) {
      batch.set(termsCollection.doc(String(term.id)), term);
    }
    await batch.commit();
  }
  const countSnapshot = await termsCollection.count().get();
  await glossaryMetadataRef.set({
    updatedAt,
    updatedBy,
    termCount: countSnapshot.data().count,
  }, { merge: true });
  return updatedAt;
}

function asyncRoute(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next);
  };
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64);
  return { salt, hash: derived.toString("hex") };
}

function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signSessionToken(user: StoredUser): string {
  const payload = {
    uid: user.id,
    email: user.emailLower,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token: string): { uid: string; email: string; role: ServerUserRole } | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  try {
    const expectedSig = crypto.createHmac("sha256", AUTH_SECRET).update(payloadB64).digest();
    const actualSig = Buffer.from(sigB64, "base64url");
    if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!payload?.uid || !payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    return {
      uid: String(payload.uid),
      email: String(payload.email || ""),
      role: payload.role === "admin" ? "admin" : "community",
    };
  } catch {
    return null;
  }
}

function parseCookies(req: Request): Record<string, string> {
  const cookieHeader = req.headers.cookie;
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  return null;
}

function setSessionCookie(res: Response, token: string, req?: Request) {
  const host = (req?.headers?.host || "").toLowerCase();
  const isHttps =
    Boolean(req?.secure) ||
    req?.headers?.["x-forwarded-proto"] === "https" ||
    process.env.NODE_ENV === "production" ||
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1");

  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=None",
    "Partitioned",
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearSessionCookie(res: Response, req?: Request) {
  const host = (req?.headers?.host || "").toLowerCase();
  const isHttps =
    Boolean(req?.secure) ||
    req?.headers?.["x-forwarded-proto"] === "https" ||
    process.env.NODE_ENV === "production" ||
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1");

  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=None",
    "Partitioned",
    "Max-Age=0",
  ];
  if (isHttps) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

function toSafePublicUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    certTitle: user.certTitle,
    primaryDomain: user.primaryDomain,
    avatarBg: user.avatarBg,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
}

function hasValidCsrfOriginOrHeader(req: Request): boolean {
  if (req.headers["x-requested-with"] === "XMLHttpRequest") {
    return true;
  }
  const origin = req.headers.origin;
  const expectedHost = (req.headers["x-forwarded-host"] || req.headers.host) as string | undefined;
  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const firstExpected = expectedHost.split(",")[0].trim().toLowerCase();
      return originHost === firstExpected;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const usedBearer = Boolean(authHeader && authHeader.startsWith("Bearer "));
  const token = extractToken(req);
  const claims = token ? verifySessionToken(token) : null;
  if (!claims) {
    return res.status(401).json({ error: "Authentication required" });
  }
  if (!usedBearer && ["POST", "PUT", "PATCH", "DELETE"].includes(req.method.toUpperCase())) {
    if (!hasValidCsrfOriginOrHeader(req)) {
      return res.status(403).json({ error: "Forbidden: invalid request origin" });
    }
  }
  getUserById(claims.uid).then((liveUser) => {
    if (!liveUser) {
      return res.status(401).json({ error: "Session user no longer exists" });
    }
    req.authUser = liveUser;
    return next();
  }).catch(next);
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role !== "admin") {
      return res.status(403).json({ error: "Administrator privileges required" });
    }
    return next();
  });
}

function requireAiQuota(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireAuth(req, res, () => {
    if (!req.authUser) {
      return res.status(401).json({ error: "Authentication required" });
    }

    return consumeDailyAiQuota(req.authUser.id).then((allowed) => {
      if (!allowed) {
        return res.status(429).json({
          error: "Daily AI request limit reached. Please try again tomorrow.",
          limit: DAILY_AI_REQUEST_LIMIT,
        });
      }
      res.setHeader("X-RateLimit-Limit", String(DAILY_AI_REQUEST_LIMIT));
      return next();
    }).catch(next);
  });
}

// Comprehensive Expert Interpreter Knowledge Fallback Engine
const INTERPRETER_KNOWLEDGE_BASE: Record<
  string,
  {
    termEng: string;
    termSpa: string;
    altTranslations: string[];
    partOfSpeech: string;
    definition: string;
    contextSentenceEng: string;
    contextSentenceSpa: string;
    culturalNotes?: string;
    regionalTags: string[];
  }
> = {
  "congested": {
    termEng: "Congested / Nasal Congestion",
    termSpa: "Congestionado / Congestión nasal",
    altTranslations: ["Tupido", "Obstrucción nasal", "Constipado (regional)"],
    partOfSpeech: "ADJECTIVE / NOUN",
    definition: "Presencia de acumulación excesiva de sangre, líquido o mucosidad en las vías respiratorias o senos paranasales, provocando inflamación y dificultad para respirar.",
    contextSentenceEng: "The patient reported feeling severely congested with difficulty breathing through the nose and facial pressure.",
    contextSentenceSpa: "El paciente refirió sentirse sumamente congestionado, con dificultad para respirar por la nariz y presión facial.",
    culturalNotes: "En el caribe y partes de Latinoamérica se usa frecuentemente 'estar tupido'. Evitar confundir 'constipado' en español con el falso amigo en inglés 'constipated' (que significa estreñido).",
    regionalTags: ["CLINICAL MEDICINE", "OTORHINOLARYNGOLOGY", "PRIMARY CARE"],
  },
  "congestion": {
    termEng: "Congestion",
    termSpa: "Congestión",
    altTranslations: ["Congestión nasal", "Congestión pulmonar"],
    partOfSpeech: "NOUN",
    definition: "Acumulación anormal de fluidos, sangre o secreciones mucosas en los vasos sanguíneos o cavidades de un órgano.",
    contextSentenceEng: "The doctor prescribed an antihistamine to relieve chest and sinus congestion.",
    contextSentenceSpa: "El médico recetó un antihistamínico para aliviar la congestión pectoral y de los senos paranasales.",
    culturalNotes: "En medicina se distingue congestión nasal (sinusitis/rinitis) de congestión pulmonar (edema o neumonía).",
    regionalTags: ["MEDICAL", "CLINICAL"],
  },
  "res ipsa loquitur": {
    termEng: "Res ipsa loquitur",
    termSpa: "La cosa habla por sí misma / Evidencia prima facie de negligencia",
    altTranslations: ["Evidencia elocuente", "La culpa se deduce de los hechos"],
    partOfSpeech: "LOC. LAT. / DOCTRINA",
    definition:
      "Doctrina jurídica probatoria en derecho procesal civil y daños mediante la cual la negligencia del demandado se presume deducible por la naturaleza misma del accidente ocurrido.",
    contextSentenceEng:
      "The plaintiff invoked res ipsa loquitur because surgical clamps were left inside after an operation.",
    contextSentenceSpa:
      "La parte demandante invocó la doctrina de 'res ipsa loquitur' debido a que se dejaron pinzas quirúrgicas en el paciente tras la intervención.",
    culturalNotes:
      "En tribunales federales y estatales de EE. UU., los jueces suelen mantener el aforismo latino explicando su significado probatorio al jurado.",
    regionalTags: ["US FEDERAL", "COMMON LAW", "CIVIL PROCEDURE"],
  },
  "subpoena duces tecum": {
    termEng: "Subpoena duces tecum",
    termSpa: "Citación para comparecer y exhibir documentos / Orden de comparecencia con documentos",
    altTranslations: ["Auto de presentación de pruebas documentales", "Citación con apercibimiento de exhibición"],
    partOfSpeech: "LOC. LAT. / PROCESAL",
    definition:
      "Orden judicial expedida por un tribunal que conmina a una persona a comparecer ante el juez o gran jurado y presentar libros, registros, historias clínicas o documentos específicos.",
    contextSentenceEng:
      "The hospital records custodian received a subpoena duces tecum for the surgical logs.",
    contextSentenceSpa:
      "El custodio de archivos del hospital recibió una citación con apercibimiento para presentar las bitácoras quirúrgicas.",
    culturalNotes:
      "Diferenciar siempre de la citación testimonial simple ('Subpoena ad testificandum').",
    regionalTags: ["FEDERAL & STATE COURTS", "CRIMINAL PROCEDURE"],
  },
  "myocardial infarction": {
    termEng: "Myocardial infarction (MI)",
    termSpa: "Infarto agudo de miocardio (IAM) / Ataque cardíaco",
    altTranslations: ["Infarto cardíaco", "Necrosis miocárdica", "Ataque al corazón"],
    partOfSpeech: "N. PHRASE",
    definition:
      "Necrosis isquémica de una porción del músculo cardíaco provocada por la obstrucción súbita del flujo sanguíneo coronario.",
    contextSentenceEng:
      "The emergency physician diagnosed an acute ST-elevation myocardial infarction on the ECG.",
    contextSentenceSpa:
      "El médico de urgencias diagnosticó un infarto agudo de miocardio con elevación del segmento ST en el electrocardiograma.",
    culturalNotes:
      "En interpretación comunitaria/médica para pacientes hispanohablantes, aclarar 'ataque al corazón' junto con el término clínico.",
    regionalTags: ["CARDIOLOGY", "EMERGENCY MEDICINE"],
  },
  "anaphylaxis": {
    termEng: "Anaphylaxis",
    termSpa: "Anafilaxia / Choque anafiláctico",
    altTranslations: ["Reacción anafiláctica grave", "Reacción alérgica sistémica aguda"],
    partOfSpeech: "NOUN",
    definition:
      "Reacción alérgica sistémica grave, de instauración rápida y potencialmente mortal, caracterizada por compromiso respiratorio, colapso circulatorio y edema angioneurótico.",
    contextSentenceEng:
      "The patient developed anaphylaxis after intravenous penicillin administration.",
    contextSentenceSpa:
      "El paciente presentó anafilaxia tras la administración intravenosa de penicilina.",
    culturalNotes:
      "Explicar claramente los síntomas de estridor laríngeo y dificultad respiratoria al paciente y familiares.",
    regionalTags: ["CLINICAL MEDICINE", "IMMUNOLOGY"],
  },
  "shortness of breath": {
    termEng: "Shortness of breath (Dyspnea)",
    termSpa: "Falta de aire / Dificultad para respirar / Disnea",
    altTranslations: ["Ahogo", "Sofoco", "Fatiga respiratoria"],
    partOfSpeech: "N. PHRASE",
    definition: "Sensación subjetiva y molesta de falta de aire o respiración laboriosa e incómoda.",
    contextSentenceEng: "The patient complained of severe shortness of breath when lying flat.",
    contextSentenceSpa: "El paciente se quejó de una grave falta de aire al acostarse bocarriba.",
    culturalNotes: "Muchos pacientes de origen hispano expresan este síntoma diciendo 'me ahogo', 'me fatigo' o 'siento el pecho cerrado'.",
    regionalTags: ["PULMONOLOGY", "TRIAGE"],
  },
  "numbness": {
    termEng: "Numbness (Paresthesia)",
    termSpa: "Entumecimiento / Adormecimiento / Parestesia",
    altTranslations: ["Pérdida de sensibilidad", "Acorchamiento"],
    partOfSpeech: "NOUN",
    definition: "Pérdida parcial o total de la sensibilidad en una zona anatómica del cuerpo, a menudo acompañada de hormigueo.",
    contextSentenceEng: "The patient reported sudden numbness and tingling in the left arm and fingers.",
    contextSentenceSpa: "El paciente informó de entumecimiento y hormigueo repentinos en el brazo y dedos izquierdos.",
    culturalNotes: "Comúnmente los pacientes dicen 'se me durmió el brazo' o 'siento hormigueo'.",
    regionalTags: ["NEUROLOGY", "EMERGENCY"],
  },
  "injunction": {
    termEng: "Injunction",
    termSpa: "Mandamiento judicial inhibitorio / Medida cautelar de no innovar",
    altTranslations: ["Orden judicial de cesación", "Interdicto judicial"],
    partOfSpeech: "NOUN",
    definition:
      "Orden judicial expedida con carácter de equidad que exige a una parte realizar o abstenerse de realizar un acto específico bajo apercibimiento de desacato.",
    contextSentenceEng:
      "The federal judge issued a preliminary injunction enjoining the enforcement of the statute.",
    contextSentenceSpa:
      "El juez federal emitió una medida cautelar preliminar suspendiendo la aplicación de la ley.",
    culturalNotes:
      "No confundir con una simple advertencia; acarrea sanciones penales por desacato ('contempt of court').",
    regionalTags: ["US FEDERAL", "EQUITY"],
  },
  "arraignment": {
    termEng: "Arraignment",
    termSpa: "Lectura formal de cargos / Audiencia de imputación y declaración",
    altTranslations: ["Audiencia inicial de instrucción de cargos", "Instrucción de cargos"],
    partOfSpeech: "NOUN",
    definition:
      "Audiencia penal formal donde se da lectura al pliego acusatorio (Indictment/Information) al acusado y este emite su declaración formal (Guilty, Not Guilty o Nolo Contendere).",
    contextSentenceEng:
      "During the arraignment, the defendant entered a plea of not guilty with private counsel.",
    contextSentenceSpa:
      "Durante la lectura formal de cargos, el acusado se declaró no culpable asistido por su abogado particular.",
    culturalNotes:
      "Paso indispensable en el debido proceso del sistema penal estadounidense (Regla 10 de las Reglas Federales de Procedimiento Penal).",
    regionalTags: ["CRIMINAL PROCEDURE", "US COURTS"],
  },
  "escrow account": {
    termEng: "Escrow account",
    termSpa: "Cuenta de custodia en plica / Cuenta de garantía bloqueada",
    altTranslations: ["Cuenta en fideicomiso de custodia", "Cuenta de depósito en garantía"],
    partOfSpeech: "N. PHRASE",
    definition:
      "Cuenta fiduciaria temporal gestionada por un tercero neutral (agente de plica) para retener fondos o escrituras hasta el cumplimiento de condiciones contractuales.",
    contextSentenceEng:
      "Property taxes and homeowners insurance are disbursed annually from the escrow account.",
    contextSentenceSpa:
      "Los impuestos sobre la propiedad y el seguro de vivienda se desembolsan anualmente desde la cuenta de custodia en plica.",
    culturalNotes:
      "En hipotecas de EE. UU., los pagos mensuales combinan principal, interés, impuestos y seguro (PITI). Evitar traducir falsamente como 'escritura'.",
    regionalTags: ["FINANCE", "REAL ESTATE"],
  },
  "yield curve": {
    termEng: "Yield curve",
    termSpa: "Curva de rendimiento / Curva de tipos de interés",
    altTranslations: ["Estructura temporal de tipos de interés"],
    partOfSpeech: "N. PHRASE",
    definition: "Gráfico que representa la relación entre la tasa de rentabilidad o interés y el tiempo de vencimiento de bonos de igual calidad crediticia.",
    contextSentenceEng: "Investors closely monitor the yield curve for signs of inversion preceding economic downturns.",
    contextSentenceSpa: "Los inversionistas vigilan de cerca la curva de rendimiento en busca de señales de inversión que precedan a desaceleraciones económicas.",
    culturalNotes: "Una curva invertida (donde tasas a corto plazo superan a largo plazo) es indicador clave de recesión.",
    regionalTags: ["SECURITIES", "MACROECONOMICS"],
  },
  "foreclosure": {
    termEng: "Foreclosure",
    termSpa: "Ejecución hipotecaria / Juicio hipotecario",
    altTranslations: ["Desahucio por impago de hipoteca", "Remate judicial hipotecario"],
    partOfSpeech: "NOUN",
    definition: "Procedimiento legal mediante el cual el acreedor hipotecario embarga y liquida el bien inmueble gravado debido al incumplimiento reiterado de pagos.",
    contextSentenceEng: "The bank initiated foreclosure after the borrower missed six consecutive mortgage installments.",
    contextSentenceSpa: "El banco inició la ejecución hipotecaria después de que el prestatario omitiera seis pagos hipotecarios consecutivos.",
    culturalNotes: "Distinguir entre 'judicial foreclosure' (vía judicial con juez) y 'non-judicial foreclosure' (vía cláusula de venta).",
    regionalTags: ["BANKING", "MORTGAGE LAW"],
  },
  "child protective services": {
    termEng: "Child Protective Services (CPS)",
    termSpa: "Servicios de Protección Infantil (CPS)",
    altTranslations: ["Procuraduría de Protección al Menor", "DIF (México)"],
    partOfSpeech: "N. PHRASE",
    definition: "Agencia estatal encargada de investigar denuncias de maltrato, negligencia o desamparo de menores de edad y asegurar su bienestar.",
    contextSentenceEng: "The caseworker from Child Protective Services conducted a home safety evaluation.",
    contextSentenceSpa: "El trabajador social de los Servicios de Protección Infantil realizó una evaluación de seguridad domiciliaria.",
    culturalNotes: "En México equivale al DIF (Desarrollo Integral de la Familia); en otros países a Sename o Protección de la Infancia.",
    regionalTags: ["SOCIAL WORK", "FAMILY LAW"],
  },
};

function generateFallbackBreakdown(text: string, domain: string) {
  const normalized = text.toLowerCase().trim();
  // Check exact or partial match in knowledge base
  for (const [key, val] of Object.entries(INTERPRETER_KNOWLEDGE_BASE)) {
    if (normalized === key || normalized.includes(key) || key.includes(normalized)) {
      return val;
    }
  }

  // Domain-specific intelligent fallback mapping
  const pos = normalized.split(" ").length > 1 ? "N. PHRASE" : "NOUN";

  if (domain === "Medical") {
    return {
      termEng: text,
      termSpa: text,
      altTranslations: [`Término clínico en ${domain}`],
      partOfSpeech: pos,
      definition: `Término del área de medicina y ciencias de la salud utilizado en consultas, diagnósticos clínicos y salas de urgencias.`,
      contextSentenceEng: `The clinician evaluated the patient regarding ${text} during the clinical intake examination.`,
      contextSentenceSpa: `El médico evaluó al paciente con respecto a ${text} durante el examen clínico de admisión.`,
      culturalNotes: `Verificar la terminología médica con el paciente para asegurar que comprende el síntoma o diagnóstico con claridad.`,
      regionalTags: ["CLINICAL", "HEALTHCARE"],
    };
  }

  if (domain === "Financial") {
    return {
      termEng: text,
      termSpa: text,
      altTranslations: [`Término financiero en ${domain}`],
      partOfSpeech: pos,
      definition: `Concepto de contabilidad, banca o mercados bursátiles empleado en estados financieros y contratos comerciales.`,
      contextSentenceEng: `The financial analyst evaluated the impact of ${text} on the quarterly balance sheet.`,
      contextSentenceSpa: `El analista financiero evaluó el impacto de ${text} en el balance general trimestral.`,
      culturalNotes: `Revisar si existen diferencias en normas contables (IFRS vs US GAAP) al traducir términos financieros.`,
      regionalTags: ["FINANCE", "BANKING"],
    };
  }

  if (domain === "Social") {
    return {
      termEng: text,
      termSpa: text,
      altTranslations: [`Término de servicios sociales`],
      partOfSpeech: pos,
      definition: `Concepto utilizado en programas de asistencia comunitaria, trabajo social y bienestar familiar.`,
      contextSentenceEng: `The caseworker discussed eligibility for ${text} with the applicant family.`,
      contextSentenceSpa: `El trabajador social conversó sobre la elegibilidad para ${text} con la familia solicitante.`,
      culturalNotes: `Adaptar el vocabulario al nivel sociocultural del solicitante para garantizar acceso a los beneficios públicos.`,
      regionalTags: ["SOCIAL SERVICES", "PUBLIC AID"],
    };
  }

  if (domain === "Technical") {
    return {
      termEng: text,
      termSpa: text,
      altTranslations: [`Término de ingeniería / TI`],
      partOfSpeech: pos,
      definition: `Concepto especializado en sistemas computacionales, infraestructura técnica o procesos de ingeniería.`,
      contextSentenceEng: `The systems engineer inspected the ${text} configuration in the server infrastructure.`,
      contextSentenceSpa: `El ingeniero de sistemas inspeccionó la configuración de ${text} en la infraestructura de servidores.`,
      culturalNotes: `Muchos términos técnicos en tecnología se mantienen como anglicismos aceptados en el sector.`,
      regionalTags: ["TECHNICAL", "ENGINEERING"],
    };
  }

  // Legal default
  return {
    termEng: text,
    termSpa: text,
    altTranslations: [`Término legal`],
    partOfSpeech: pos,
    definition: `Concepto jurídico utilizado en procedimientos judiciales, declaraciones testimoniales y contratos legales.`,
    contextSentenceEng: `Counsel questioned the witness regarding ${text} during the formal deposition.`,
    contextSentenceSpa: `El abogado interrogó al testigo sobre ${text} durante la declaración formal bajo juramento.`,
    culturalNotes: `En interpretación jurídica, mantener la estricta equivalencia legal sin emitir asesoramiento jurídico al declarante.`,
    regionalTags: ["LEGAL", "COURTROOM"],
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", 1);
  app.use(express.json({ limit: "25mb" }));

  // API Routes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // ==================== AUTH & USER MANAGEMENT ROUTES ====================
  app.get("/api/auth/bootstrap-status", asyncRoute(async (_req, res) => {
    const users = await getUsers();
    const hasAdmin = users.some((u) => u.role === "admin");
    res.json({
      hasAdmin,
      totalUsers: users.length,
    });
  }));

  app.post("/api/auth/register", asyncRoute(async (req, res) => {
    const {
      name,
      email,
      password,
      certTitle,
      primaryDomain,
      bootstrapSecret,
    } = req.body || {};

    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const emailLower = cleanEmail.toLowerCase();

    if (!cleanName || cleanName.length > 120) {
      return res.status(400).json({ error: "Please enter a valid full name." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters.",
      });
    }

    const { salt, hash } = hashPassword(password);
    const nowIso = new Date().toISOString();
    const userId = `u-${crypto.randomUUID()}`;
    const userRef = usersCollection.doc(userId);
    const emailRef = emailIndexCollection.doc(
      crypto.createHash("sha256").update(emailLower).digest("hex")
    );
    const registration = await firestore.runTransaction(async (transaction) => {
      const emailIndexSnapshot = await transaction.get(emailRef);
      if (emailIndexSnapshot.exists) return { error: "duplicate" as const };

      const emailUserSnapshot = await transaction.get(
        usersCollection.where("emailLower", "==", emailLower).limit(1)
      );
      if (!emailUserSnapshot.empty) return { error: "duplicate" as const };

      const bootstrapSnapshot = await transaction.get(bootstrapMetadataRef);
      let existingAdmin: StoredUser | null = null;
      if (!bootstrapSnapshot.exists || bootstrapSnapshot.get("adminClaimed") !== true) {
        const adminsSnapshot = await transaction.get(
          usersCollection.where("role", "==", "admin").limit(1)
        );
        if (!adminsSnapshot.empty) {
          existingAdmin = adminsSnapshot.docs[0].data() as StoredUser;
        }
      }

      const isClaimingInitialAdmin =
        (!bootstrapSnapshot.exists || bootstrapSnapshot.get("adminClaimed") !== true) &&
        !existingAdmin;
      if (isClaimingInitialAdmin && !matchesAdminBootstrapSecret(bootstrapSecret)) {
        return { error: "bootstrap-secret" as const };
      }
      if (isClaimingInitialAdmin && password.length < 8) {
        return { error: "initial-admin-password" as const };
      }
      const assignedRole: ServerUserRole = isClaimingInitialAdmin ? "admin" : "community";
      const newUser: StoredUser = {
        id: userId,
        name: cleanName,
        email: cleanEmail,
        emailLower,
        role: assignedRole,
        certTitle:
          typeof certTitle === "string" && certTitle.trim()
            ? certTitle.trim().slice(0, 140)
            : assignedRole === "admin"
            ? "Chief Glossary Administrator & Senior Terminologist"
            : "Certified Professional Interpreter",
        primaryDomain:
          typeof primaryDomain === "string" && primaryDomain.trim()
            ? primaryDomain.trim().slice(0, 80)
            : assignedRole === "admin"
            ? "All Domains"
            : "Legal & Medical",
        avatarBg: assignedRole === "admin" ? "bg-amber-600" : "bg-primary",
        passwordSalt: salt,
        passwordHash: hash,
        createdAt: nowIso,
        lastLoginAt: nowIso,
      };

      if (isClaimingInitialAdmin) {
        transaction.set(bootstrapMetadataRef, {
          adminClaimed: true,
          adminId: userId,
          claimedAt: nowIso,
        });
      } else if (existingAdmin) {
        transaction.set(bootstrapMetadataRef, {
          adminClaimed: true,
          adminId: existingAdmin.id,
          claimedAt: nowIso,
        }, { merge: true });
      }
      transaction.create(userRef, newUser);
      transaction.create(emailRef, { uid: userId, emailLower, createdAt: nowIso });
      return { user: newUser };
    });

    if ("error" in registration) {
      if (registration.error === "duplicate") {
        return res.status(409).json({
          error: "An account with this email already exists. Please sign in instead.",
        });
      }
      if (registration.error === "bootstrap-secret") {
        return res.status(403).json({
          error: "Initial administrator registration requires a valid bootstrap secret.",
        });
      }
      return res.status(400).json({
        error: "Initial superadmin password must be at least 8 characters.",
      });
    }
    const newUser = registration.user;

    const token = signSessionToken(newUser);
    setSessionCookie(res, token, req);
    return res.status(201).json({
      user: toSafePublicUser(newUser),
      token,
    });
  }));

  app.post("/api/auth/login", asyncRoute(async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const emailLower = email.trim().toLowerCase();
    const user = await getUserByEmail(emailLower);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    user.lastLoginAt = new Date().toISOString();
    await saveUser(user);

    const token = signSessionToken(user);
    setSessionCookie(res, token, req);
    return res.json({
      user: toSafePublicUser(user),
      token,
    });
  }));

  app.post("/api/auth/logout", (req, res) => {
    clearSessionCookie(res, req);
    return res.json({ ok: true });
  });

  app.get("/api/auth/me", asyncRoute(async (req, res) => {
    const token = extractToken(req);
    const claims = token ? verifySessionToken(token) : null;
    if (!claims) {
      return res.json({ user: null });
    }
    const liveUser = await getUserById(claims.uid);
    if (!liveUser) {
      return res.json({ user: null });
    }
    const refreshedToken = signSessionToken(liveUser);
    return res.json({
      user: toSafePublicUser(liveUser),
      token: refreshedToken,
    });
  }));

  app.patch("/api/auth/profile", requireAuth, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const {
      name,
      email,
      certTitle,
      primaryDomain,
      currentPassword,
      newPassword,
    } = req.body || {};

    if (typeof name === "string") {
      const trimmedName = name.trim();
      if (!trimmedName || trimmedName.length > 120) {
        return res.status(400).json({ error: "Invalid name." });
      }
      user.name = trimmedName;
    }

    if (typeof email === "string") {
      const trimmedEmail = email.trim();
      const nextEmailLower = trimmedEmail.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmailLower)) {
        return res.status(400).json({ error: "Invalid email address." });
      }
      const emailOwner = nextEmailLower !== user.emailLower
        ? await getUserByEmail(nextEmailLower)
        : null;
      if (emailOwner && emailOwner.id !== user.id) {
        return res.status(409).json({ error: "That email address is already registered to another account." });
      }
      user.email = trimmedEmail;
      user.emailLower = nextEmailLower;
    }

    if (typeof certTitle === "string") {
      user.certTitle = certTitle.trim().slice(0, 140) || "Certified Professional Interpreter";
    }
    if (typeof primaryDomain === "string") {
      user.primaryDomain = primaryDomain.trim().slice(0, 80) || "Legal & Medical";
    }

    if (typeof newPassword === "string" && newPassword.length > 0) {
      if (typeof currentPassword !== "string" || !currentPassword) {
        return res.status(400).json({ error: "Current password is required to set a new password." });
      }
      if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
        return res.status(401).json({ error: "Current password is incorrect." });
      }
      const minLen = user.role === "admin" ? 8 : 6;
      if (newPassword.length < minLen) {
        return res.status(400).json({
          error: `New password must be at least ${minLen} characters.`,
        });
      }
      const { salt, hash } = hashPassword(newPassword);
      user.passwordSalt = salt;
      user.passwordHash = hash;
    }

    await saveUser(user);
    const freshToken = signSessionToken(user);
    setSessionCookie(res, freshToken, req);
    return res.json({
      user: toSafePublicUser(user),
      token: freshToken,
    });
  }));

  // ==================== ADMIN USER & ROLE MANAGEMENT ROUTES ====================
  app.get("/api/admin/users", requireAdmin, asyncRoute(async (_req, res) => {
    const users = await getUsers();
    res.json({
      users: users.map(toSafePublicUser),
    });
  }));

  app.patch("/api/admin/users/:id/role", requireAdmin, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const targetId = req.params.id;
    const { role } = req.body || {};
    if (role !== "admin" && role !== "community") {
      return res.status(400).json({ error: "Invalid role. Expected 'admin' or 'community'." });
    }

    const users = await getUsers();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      return res.status(404).json({ error: "User not found." });
    }

    if (target.role === "admin" && role === "community") {
      const otherAdmins = users.filter((u) => u.role === "admin" && u.id !== target.id);
      if (otherAdmins.length === 0) {
        return res.status(400).json({
          error: "Cannot demote the last remaining administrator.",
        });
      }
    }

    target.role = role;
    target.avatarBg = role === "admin" ? "bg-amber-600" : "bg-primary";
    await saveUser(target);
    return res.json({ user: toSafePublicUser(target) });
  }));

  app.delete("/api/admin/users/:id", requireAdmin, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.authUser?.id) {
      return res.status(400).json({ error: "You cannot delete your own administrator account." });
    }

    const users = await getUsers();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      return res.status(404).json({ error: "User not found." });
    }

    if (target.role === "admin") {
      const otherAdmins = users.filter((u) => u.role === "admin" && u.id !== target.id);
      if (otherAdmins.length === 0) {
        return res.status(400).json({ error: "Cannot delete the last remaining administrator." });
      }
    }

    const emailRef = emailIndexCollection.doc(
      crypto.createHash("sha256").update(target.emailLower).digest("hex")
    );
    const deletionBatch = firestore.batch();
    deletionBatch.delete(usersCollection.doc(targetId));
    deletionBatch.delete(emailRef);
    await deletionBatch.commit();
    return res.json({ ok: true });
  }));

  // ==================== SHARED TEAM GLOSSARY ====================
  app.get("/api/glossary", asyncRoute(async (_req, res) => {
    const snapshot = await glossaryMetadataRef.get();
    const metadata = snapshot.exists ? snapshot.data() as SharedGlossaryMetadata : null;
    res.json({
      updatedAt: metadata?.updatedAt || null,
      updatedBy: metadata?.updatedBy || null,
    });
  }));

  app.get("/api/terms", requireAuth, asyncRoute(async (_req, res) => {
    res.json({ terms: await getTerms() });
  }));

  app.put(
    "/api/glossary",
    requireAdmin,
    asyncRoute(async (req: AuthenticatedRequest, res) => {
      const { terms } = req.body || {};
      if (!isValidTermArray(terms)) {
        return res.status(400).json({ error: "Expected terms with unique Firestore-safe ids, termEng, and termSpa fields." });
      }
      const updatedAt = await saveTerms(terms, req.authUser?.email || "admin");
      return res.json({
        ok: true,
        count: terms.length,
        updatedAt,
      });
    })
  );

  app.put("/api/terms", requireAdmin, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const { terms } = req.body || {};
    if (!isValidTermArray(terms)) {
      return res.status(400).json({ error: "Expected terms with unique Firestore-safe ids, termEng, and termSpa fields." });
    }

    const updatedAt = await saveTerms(terms, req.authUser?.email || "admin");
    return res.json({ ok: true, count: terms.length, updatedAt });
  }));

  app.put("/api/terms/:id", requireAdmin, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const term = req.body;
    if (
      !term ||
      typeof term !== "object" ||
      term.id !== req.params.id ||
      typeof term.termEng !== "string" ||
      typeof term.termSpa !== "string"
    ) {
      return res.status(400).json({ error: "Term id, termEng, and termSpa must be valid." });
    }
    await termsCollection.doc(req.params.id).set(term);
    await glossaryMetadataRef.set({
      updatedAt: new Date().toISOString(),
      updatedBy: req.authUser?.email || "admin",
    }, { merge: true });
    return res.json({ ok: true });
  }));

  app.delete("/api/terms/:id", requireAdmin, asyncRoute(async (req: AuthenticatedRequest, res) => {
    await termsCollection.doc(req.params.id).delete();
    await glossaryMetadataRef.set({
      updatedAt: new Date().toISOString(),
      updatedBy: req.authUser?.email || "admin",
      termCount: (await termsCollection.count().get()).data().count,
    }, { merge: true });
    return res.json({ ok: true });
  }));

  app.put("/api/users/:id/favorites", requireAuth, asyncRoute(async (req: AuthenticatedRequest, res) => {
    if (req.params.id !== req.authUser?.id && req.authUser?.role !== "admin") {
      return res.status(403).json({ error: "You may only update your own favorites." });
    }
    const termIds = req.body?.termIds;
    if (!Array.isArray(termIds) || termIds.some((id: unknown) => typeof id !== "string")) {
      return res.status(400).json({ error: "termIds must be an array of strings." });
    }
    await usersCollection.doc(req.params.id).collection("favorites").doc("default").set({
      termIds,
      updatedAt: new Date().toISOString(),
    });
    return res.json({ ok: true });
  }));

  app.get("/api/users/:id/favorites", requireAuth, asyncRoute(async (req: AuthenticatedRequest, res) => {
    if (req.params.id !== req.authUser?.id && req.authUser?.role !== "admin") {
      return res.status(403).json({ error: "You may only read your own favorites." });
    }
    const snapshot = await usersCollection
      .doc(req.params.id)
      .collection("favorites")
      .doc("default")
      .get();
    const termIds = snapshot.exists && Array.isArray(snapshot.get("termIds"))
      ? snapshot.get("termIds") as string[]
      : [];
    return res.json({ termIds });
  }));

  app.put("/api/data/:collection/:id", requireAuth, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const collectionName = req.params.collection;
    if (!["support_tickets", "edit_queue", "resources"].includes(collectionName)) {
      return res.status(404).json({ error: "Data collection not found." });
    }
    const record = req.body;
    if (!record || typeof record !== "object" || record.id !== req.params.id) {
      return res.status(400).json({ error: "Record id must match the request path." });
    }
    const admin = req.authUser?.role === "admin";
    if (collectionName === "resources" && !admin) {
      return res.status(403).json({ error: "Administrator privileges required." });
    }
    if (collectionName === "edit_queue" && record.status !== "pending" && !admin) {
      return res.status(403).json({ error: "Only administrators may change suggestion status." });
    }

    const targetCollection = firestore.collection(collectionName);
    const recordRef = targetCollection.doc(req.params.id);
    const existing = await recordRef.get();
    if (collectionName === "support_tickets") {
      const ownerId = existing.exists ? existing.get("createdBy") : req.authUser?.id;
      const ownerEmail = existing.exists ? existing.get("userEmail") : req.authUser?.email;
      if (!admin && ownerId !== req.authUser?.id && ownerEmail !== req.authUser?.email) {
        return res.status(403).json({ error: "You may only update your own support tickets." });
      }
      if (!existing.exists) {
        record.userEmail = req.authUser?.email;
        record.createdBy = req.authUser?.id;
      } else if (!admin) {
        if (typeof ownerEmail === "string") record.userEmail = ownerEmail;
        else delete record.userEmail;
        if (typeof ownerId === "string") record.createdBy = ownerId;
        else delete record.createdBy;
      }
    }
    if (collectionName === "edit_queue") {
      const ownerId = existing.exists ? existing.get("submittedByUid") : req.authUser?.id;
      if (!admin && existing.exists && ownerId !== req.authUser?.id) {
        return res.status(403).json({ error: "You may only update your own suggestions." });
      }
      if (!admin) {
        record.submittedByUid = req.authUser?.id;
      }
    }
    await recordRef.set({ ...record, updatedAt: new Date().toISOString() }, { merge: true });
    return res.json({ ok: true });
  }));

  app.delete("/api/data/:collection/:id", requireAuth, asyncRoute(async (req: AuthenticatedRequest, res) => {
    if (req.params.collection !== "resources") {
      return res.status(404).json({ error: "Data collection not found." });
    }
    if (req.authUser?.role !== "admin") {
      return res.status(403).json({ error: "Administrator privileges required." });
    }
    await firestore.collection("resources").doc(req.params.id).delete();
    return res.json({ ok: true });
  }));

  app.post("/api/admin/migrate", requireAdmin, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const terms = Array.isArray(req.body) ? req.body : req.body?.terms;
    if (!isValidTermArray(terms)) {
      return res.status(400).json({ error: "Expected a JSON array of terms with unique original ids and valid term fields." });
    }

    const updatedAt = await saveTerms(terms, req.authUser?.email || "admin");
    return res.json({ ok: true, count: terms.length, updatedAt });
  }));

  app.post("/api/admin/reindex", requireAdmin, asyncRoute(async (req: AuthenticatedRequest, res) => {
    const terms = await getTerms();
    const indexCollection = firestore.collection("term_search_index");
    const existingSnapshot = await indexCollection.get();
    const currentIds = new Set(terms.map((term) => String(term.id)));
    const obsoleteIds = existingSnapshot.docs
      .map((indexDoc) => indexDoc.id)
      .filter((id) => !currentIds.has(id));

    for (let offset = 0; offset < terms.length; offset += 400) {
      const batch = firestore.batch();
      for (const term of terms.slice(offset, offset + 400)) {
        const searchableText = [
          term.termEng,
          term.termSpa,
          term.altEng,
          term.altSpa,
          ...(Array.isArray(term.tags) ? term.tags : []),
        ]
          .filter((value): value is string => typeof value === "string")
          .join(" ")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
        const tokens = Array.from(new Set(searchableText.match(/[\p{L}\p{N}]+/gu) || []));
        batch.set(indexCollection.doc(String(term.id)), {
          termId: term.id,
          domain: term.domain || "General",
          tokens,
          searchableText,
        });
      }
      await batch.commit();
    }

    for (let offset = 0; offset < obsoleteIds.length; offset += 400) {
      const batch = firestore.batch();
      for (const id of obsoleteIds.slice(offset, offset + 400)) {
        batch.delete(indexCollection.doc(id));
      }
      await batch.commit();
    }

    const rebuiltAt = new Date().toISOString();
    await firestore.collection("system").doc("searchIndex").set({
      termCount: terms.length,
      rebuiltAt,
      rebuiltBy: req.authUser?.email || "admin",
    });
    return res.json({ ok: true, count: terms.length, rebuiltAt });
  }));

  // AI Term translation & Interpreter breakdown
  app.post("/api/gemini/translate", requireAiQuota, async (req: AuthenticatedRequest, res) => {
    const { text, domain = "General", sourceLang = "English", targetLang = "Spanish" } = req.body;
    if (typeof text !== "string" || !text.trim() || text.length > 2000) {
      return res.status(400).json({ error: "Text is required and must not exceed 2000 characters." });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // If API key is available, call Gemini API
    if (apiKey && apiKey.trim().length > 0) {
      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });

        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `You are an expert master interpreter and terminologist specializing in ${domain} domain translating between ${sourceLang} and ${targetLang}.
Provide a thorough, highly accurate professional breakdown for the term "${text}".

CRITICAL DOMAIN RULES:
- If domain is Medical: Context sentences MUST describe realistic doctor-patient dialogues, clinic visits, triage, symptoms, or hospital procedures. Never use court or legal phrasing.
- If domain is Financial: Context sentences MUST describe banking, loans, investments, accounting, or economic transactions.
- If domain is Social: Context sentences MUST describe casework, welfare programs, public housing, or community assistance.
- If domain is Technical: Context sentences MUST describe software, IT infrastructure, hardware, or engineering.
- If domain is Legal: Context sentences MUST describe courtroom hearings, depositions, motions, or attorney consultations.
- If domain is General: Context sentences MUST describe standard administrative or institutional procedures.

Return JSON with:
- termEng: English term
- termSpa: Accurate Spanish translation (e.g. for "congested", provide "Congestionado / Congestión nasal", never circular descriptions)
- altTranslations: Array of authentic alternative or regional translations
- partOfSpeech: Part of speech (e.g., "NOUN", "VERB", "ADJECTIVE", "N. PHRASE", "LOC. LAT.")
- definition: Clear, concise definition in Spanish
- contextSentenceEng: Realistic usage sentence in ${sourceLang} tailored strictly to ${domain}
- contextSentenceSpa: Accurate Spanish translation of the usage sentence
- culturalNotes: Dialectal nuances, regional variations, or false cognates
- regionalTags: 2-4 uppercase tags (e.g. ["CLINICAL", "OTOLARYNGOLOGY"] or ["US FEDERAL", "CRIMINAL LAW"])`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                termEng: { type: Type.STRING },
                termSpa: { type: Type.STRING },
                altTranslations: { type: Type.ARRAY, items: { type: Type.STRING } },
                partOfSpeech: { type: Type.STRING },
                definition: { type: Type.STRING },
                contextSentenceEng: { type: Type.STRING },
                contextSentenceSpa: { type: Type.STRING },
                culturalNotes: { type: Type.STRING },
                regionalTags: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["termEng", "termSpa", "partOfSpeech", "definition"],
            },
          },
        });

        const parsed = JSON.parse(response.text || "{}");
        return res.json({ result: parsed, source: "gemini" });
      } catch (geminiErr: any) {
        console.warn("Gemini API call failed, switching to expert fallback:", geminiErr.message);
        const fallback = generateFallbackBreakdown(text, domain);
        return res.json({ result: fallback, source: "knowledge_base" });
      }
    }

    // When no API key is provided, provide high quality instant knowledge engine response
    const fallback = generateFallbackBreakdown(text, domain);
    return res.json({ result: fallback, source: "knowledge_base" });
  });

  // AI TTS Pronunciation (Gemini Free Tier)
  app.post("/api/gemini/tts", requireAiQuota, async (req: AuthenticatedRequest, res) => {
    const { text, voiceName = "Kore" } = req.body;
    if (typeof text !== "string" || !text.trim() || text.length > 1000) {
      return res.status(400).json({ error: "Text is required and must not exceed 1000 characters." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim().length > 0) {
      try {
        const ttsAi = new GoogleGenAI({
          apiKey,
          apiVersion: "v1beta",
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });

        const response = await ttsAi.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Say clearly in a professional interpreter voice: ${text}`,
                  speechMetadata: {
                    style: "Clear, neutral, articulate professional interpreter pronunciation",
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          return res.json({ audio: base64Audio, source: "gemini-tts" });
        }
      } catch (err: any) {
        console.warn("Gemini TTS fallback:", err.message);
      }
    }

    // Return fallback status so client browser speech synthesis takes over flawlessly
    return res.json({ fallback: true, source: "browser-tts" });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("API request failed:", error);
    if (res.headersSent) return;
    return res.status(500).json({ error: "The server could not complete the request." });
  });

  // Vite middleware for development vs Production static serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.get(["/server.cjs", "/server.cjs.map"], (_req, res) => res.sendStatus(404));
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

