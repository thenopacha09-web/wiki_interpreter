import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ==================== SERVER AUTH & DATA STORE ====================
const DATA_DIR = path.join(process.cwd(), ".maestro_data");
const SECRET_FILE = path.join(DATA_DIR, ".session_secret");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const GLOSSARY_FILE = path.join(DATA_DIR, "glossary.json");

function getOrCreateSigningKey(): string {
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
  } catch {
    return crypto.randomBytes(32).toString("hex");
  }
}

const AUTH_SECRET = getOrCreateSigningKey();
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_COOKIE_NAME = "maestro_session";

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

interface SharedGlossaryStore {
  terms: any[] | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // fallback to memory-only if filesystem is read-only
  }
}

function loadUsersFromDisk(): StoredUser[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const raw = fs.readFileSync(USERS_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore read errors
  }
  return [];
}

function saveUsersToDisk(users: StoredUser[]) {
  try {
    ensureDataDir();
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
  } catch {
    // ignore write errors
  }
}

function loadGlossaryFromDisk(): SharedGlossaryStore {
  try {
    if (fs.existsSync(GLOSSARY_FILE)) {
      const raw = fs.readFileSync(GLOSSARY_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.terms)) {
        return {
          terms: parsed.terms,
          updatedAt: parsed.updatedAt || null,
          updatedBy: parsed.updatedBy || null,
        };
      }
    }
  } catch {
    // ignore read errors
  }
  return { terms: null, updatedAt: null, updatedBy: null };
}

function saveGlossaryToDisk(store: SharedGlossaryStore) {
  try {
    ensureDataDir();
    fs.writeFileSync(GLOSSARY_FILE, JSON.stringify(store), "utf8");
  } catch {
    // ignore write errors
  }
}

let usersStore: StoredUser[] = loadUsersFromDisk();
let glossaryStore: SharedGlossaryStore = loadGlossaryFromDisk();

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
  const liveUser = usersStore.find((u) => u.id === claims.uid);
  if (!liveUser) {
    return res.status(401).json({ error: "Session user no longer exists" });
  }
  req.authUser = liveUser;
  return next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role !== "admin") {
      return res.status(403).json({ error: "Administrator privileges required" });
    }
    return next();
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
  app.use(express.json({ limit: "250kb" }));

  // API Routes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // ==================== AUTH & USER MANAGEMENT ROUTES ====================
  app.get("/api/auth/bootstrap-status", (_req, res) => {
    const hasAdmin = usersStore.some((u) => u.role === "admin");
    res.json({
      hasAdmin,
      totalUsers: usersStore.length,
    });
  });

  app.post("/api/auth/register", (req, res) => {
    const {
      name,
      email,
      password,
      certTitle,
      primaryDomain,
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

    if (usersStore.some((u) => u.emailLower === emailLower)) {
      return res.status(409).json({
        error: "An account with this email already exists. Please sign in instead.",
      });
    }

    const hasAdmin = usersStore.some((u) => u.role === "admin");
    const isClaimingInitialAdmin = !hasAdmin;

    let assignedRole: ServerUserRole = "community";
    if (isClaimingInitialAdmin) {
      if (password.length < 8) {
        return res.status(400).json({
          error: "Initial superadmin password must be at least 8 characters.",
        });
      }
      assignedRole = "admin";
    } else if (password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters.",
      });
    }

    const { salt, hash } = hashPassword(password);
    const nowIso = new Date().toISOString();
    const newUser: StoredUser = {
      id: `u-${crypto.randomUUID()}`,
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

    usersStore.push(newUser);
    saveUsersToDisk(usersStore);

    const token = signSessionToken(newUser);
    setSessionCookie(res, token, req);
    return res.status(201).json({
      user: toSafePublicUser(newUser),
      token,
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const emailLower = email.trim().toLowerCase();
    const user = usersStore.find((u) => u.emailLower === emailLower);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    user.lastLoginAt = new Date().toISOString();
    saveUsersToDisk(usersStore);

    const token = signSessionToken(user);
    setSessionCookie(res, token, req);
    return res.json({
      user: toSafePublicUser(user),
      token,
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    clearSessionCookie(res, req);
    return res.json({ ok: true });
  });

  app.get("/api/auth/me", (req, res) => {
    const token = extractToken(req);
    const claims = token ? verifySessionToken(token) : null;
    if (!claims) {
      return res.json({ user: null });
    }
    const liveUser = usersStore.find((u) => u.id === claims.uid);
    if (!liveUser) {
      return res.json({ user: null });
    }
    const refreshedToken = signSessionToken(liveUser);
    return res.json({
      user: toSafePublicUser(liveUser),
      token: refreshedToken,
    });
  });

  app.patch("/api/auth/profile", requireAuth, (req: AuthenticatedRequest, res) => {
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
      if (
        nextEmailLower !== user.emailLower &&
        usersStore.some((u) => u.id !== user.id && u.emailLower === nextEmailLower)
      ) {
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

    saveUsersToDisk(usersStore);
    const freshToken = signSessionToken(user);
    setSessionCookie(res, freshToken, req);
    return res.json({
      user: toSafePublicUser(user),
      token: freshToken,
    });
  });

  // ==================== ADMIN USER & ROLE MANAGEMENT ROUTES ====================
  app.get("/api/admin/users", requireAdmin, (_req, res) => {
    res.json({
      users: usersStore.map(toSafePublicUser),
    });
  });

  app.patch("/api/admin/users/:id/role", requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = req.params.id;
    const { role } = req.body || {};
    if (role !== "admin" && role !== "community") {
      return res.status(400).json({ error: "Invalid role. Expected 'admin' or 'community'." });
    }

    const target = usersStore.find((u) => u.id === targetId);
    if (!target) {
      return res.status(404).json({ error: "User not found." });
    }

    if (target.role === "admin" && role === "community") {
      const otherAdmins = usersStore.filter((u) => u.role === "admin" && u.id !== target.id);
      if (otherAdmins.length === 0) {
        return res.status(400).json({
          error: "Cannot demote the last remaining administrator.",
        });
      }
    }

    target.role = role;
    target.avatarBg = role === "admin" ? "bg-amber-600" : "bg-primary";
    saveUsersToDisk(usersStore);
    return res.json({ user: toSafePublicUser(target) });
  });

  app.delete("/api/admin/users/:id", requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.authUser?.id) {
      return res.status(400).json({ error: "You cannot delete your own administrator account." });
    }

    const idx = usersStore.findIndex((u) => u.id === targetId);
    if (idx === -1) {
      return res.status(404).json({ error: "User not found." });
    }

    const target = usersStore[idx];
    if (target.role === "admin") {
      const otherAdmins = usersStore.filter((u) => u.role === "admin" && u.id !== target.id);
      if (otherAdmins.length === 0) {
        return res.status(400).json({ error: "Cannot delete the last remaining administrator." });
      }
    }

    usersStore.splice(idx, 1);
    saveUsersToDisk(usersStore);
    return res.json({ ok: true });
  });

  // ==================== SHARED TEAM GLOSSARY SNAPSHOT ====================
  app.get("/api/glossary", (_req, res) => {
    res.json({
      terms: glossaryStore.terms,
      updatedAt: glossaryStore.updatedAt,
      updatedBy: glossaryStore.updatedBy,
    });
  });

  app.put(
    "/api/glossary",
    express.json({ limit: "25mb" }),
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const { terms } = req.body || {};
      if (!Array.isArray(terms)) {
        return res.status(400).json({ error: "Expected an array of terms." });
      }
      const validTerms = terms.filter(
        (item) =>
          item &&
          typeof item === "object" &&
          typeof item.id === "string" &&
          typeof item.termEng === "string" &&
          typeof item.termSpa === "string"
      );

      glossaryStore = {
        terms: validTerms,
        updatedAt: new Date().toISOString(),
        updatedBy: req.authUser?.email || "admin",
      };
      saveGlossaryToDisk(glossaryStore);
      return res.json({
        ok: true,
        count: validTerms.length,
        updatedAt: glossaryStore.updatedAt,
      });
    }
  );

  // AI Term translation & Interpreter breakdown
  app.post("/api/gemini/translate", async (req, res) => {
    const { text, domain = "General", sourceLang = "English", targetLang = "Spanish" } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text is required" });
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
  app.post("/api/gemini/tts", async (req, res) => {
    const { text, voiceName = "Kore" } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text is required" });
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

  // Vite middleware for development vs Production static serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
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

