import { Term } from "../types";
import { sanitizeText, sanitizeTerm } from "./sanitizer";

/**
 * Robust RFC 4180 compliant CSV Parser.
 * Correctly handles:
 * - Multiline text inside cells wrapped in double quotes (e.g. definitions/examples with Alt+Enter)
 * - Escaped double quotes ("")
 * - Commas, semicolons, tabs, and pipes as delimiters (auto-detected)
 * - Trailing / leading whitespace and carriage returns
 * - Ignores apostrophes (') as quotes so contractions ("client's motion") never break parsing
 */
export function parseRFC4180CSV(rawCsv: string): string[][] {
  if (!rawCsv || !rawCsv.trim()) return [];

  // Strip Byte Order Mark (BOM) if present
  let csvText = rawCsv;
  if (csvText.charCodeAt(0) === 0xfeff) {
    csvText = csvText.slice(1);
  }

  // Auto-detect delimiter by scanning the first line(s) outside of quotes
  const sampleLines = csvText.slice(0, 4000);
  let commaCount = 0;
  let semicolonCount = 0;
  let tabCount = 0;
  let pipeCount = 0;
  let inSampleQuote = false;

  for (let i = 0; i < sampleLines.length; i++) {
    const ch = sampleLines[i];
    if (ch === '"') {
      if (inSampleQuote && sampleLines[i + 1] === '"') {
        i++;
      } else {
        inSampleQuote = !inSampleQuote;
      }
    } else if (!inSampleQuote) {
      if (ch === ",") commaCount++;
      else if (ch === ";") semicolonCount++;
      else if (ch === "\t") tabCount++;
      else if (ch === "|") pipeCount++;
    }
  }

  let delimiter = ",";
  if (semicolonCount > commaCount && semicolonCount >= tabCount) {
    delimiter = ";";
  } else if (tabCount > commaCount && tabCount > semicolonCount) {
    delimiter = "\t";
  } else if (pipeCount > commaCount && pipeCount > semicolonCount) {
    delimiter = "|";
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote "" -> single quote inside field
        currentField += '"';
        i++;
      } else {
        // Toggle quote mode
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      currentRow.push(currentField);
      currentField = "";
    } else if ((char === "\r" || char === "\n") && !inQuotes) {
      if (char === "\r" && nextChar === "\n") {
        i++; // skip CRLF
      }
      currentRow.push(currentField);
      if (currentRow.some((f) => f.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  // Flush remaining field/row
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((f) => f.trim().length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Smart Part of Speech (POS) detection & normalization.
 * Standardizes inputs (e.g., 'noun', 'v.', 'sustantivo', 'noun phrase', 'frase nominal', 'idiom', 'adj', etc.)
 * and automatically detects the POS based on morphological markers, multi-word syntax,
 * verbs, prepositional phrases, and adjectives when the POS column is missing or blank.
 */
export function detectSmartPOS(
  termEng: string,
  termSpa?: string,
  definition?: string,
  rawPosInput?: string
): string {
  // 1. If rawPosInput exists and is not a generic "N." fallback, normalize it
  if (rawPosInput && rawPosInput.trim().length > 0) {
    const rawClean = rawPosInput.trim();
    const rawLower = rawClean.toLowerCase().replace(/[.:;,]/g, "").trim();

    // Direct exact / normalized matches
    if (["n phrase", "noun phrase", "frase nominal", "nominal phrase", "compound noun", "sustantivo compuesto", "nphrase"].includes(rawLower)) {
      return "N. PHRASE";
    }
    if (["v phrase", "verb phrase", "frase verbal", "phrasal verb", "locucion verbal", "locución verbal", "vphrase"].includes(rawLower)) {
      return "V. PHRASE";
    }
    if (["prep phrase", "prepositional phrase", "frase preposicional", "locucion preposicional", "locución preposicional", "prepphrase"].includes(rawLower)) {
      return "PREP. PHRASE";
    }
    if (["idiom", "modismo", "expresion idiomatica", "expresión idiomática", "proverb", "refran", "refrán", "dicho"].includes(rawLower)) {
      return "IDIOM";
    }
    if (["v", "verb", "verbo", "vb"].includes(rawLower)) {
      return "V.";
    }
    if (["adj", "adjective", "adjetivo"].includes(rawLower)) {
      return "ADJ.";
    }
    if (["adv", "adverb", "adverbio"].includes(rawLower)) {
      return "ADV.";
    }
    if (["prep", "preposition", "preposicion", "preposición"].includes(rawLower)) {
      return "PREP.";
    }
    if (["conj", "conjunction", "conjuncion", "conjunción"].includes(rawLower)) {
      return "CONJ.";
    }
    if (["interj", "interjection", "interjeccion", "interjección"].includes(rawLower)) {
      return "INTERJ.";
    }
    if (["pron", "pronoun", "pronombre"].includes(rawLower)) {
      return "PRON.";
    }
    if (["acronym", "acronimo", "acrónimo", "sigla", "siglas", "abbreviation", "abbrev", "abbr"].includes(rawLower)) {
      return termEng && termEng.trim().split(/\s+/).length > 1 ? "N. PHRASE" : "N.";
    }

    const upper = rawClean.toUpperCase();
    if (["V.", "ADJ.", "ADV.", "N. PHRASE", "V. PHRASE", "PREP. PHRASE", "IDIOM", "CONJ.", "INTERJ.", "PRON.", "PREP."].includes(upper)) {
      return upper;
    }
  }

  // 2. Automated Smart Morphological & Syntactic Detection from Term Text
  const engTrimmed = (termEng || "").trim();
  const spaTrimmed = (termSpa || "").trim();
  const engLower = engTrimmed.toLowerCase();
  const spaLower = spaTrimmed.toLowerCase();
  const wordsEng = engTrimmed.split(/\s+/).filter(Boolean);
  const wordsSpa = spaTrimmed.split(/\s+/).filter(Boolean);

  // A. Prepositional Phrases (e.g. "Beyond a reasonable doubt", "Under oath", "In camera", "Ex parte", "Bajo juramento", "De facto")
  const prepPhraseStarters = [
    "beyond ", "under ", "in ", "on ", "at ", "by ", "with ", "without ",
    "pursuant to ", "in accordance with ", "subject to ", "per ",
    "prima facie", "ex parte", "in camera", "pro se", "de jure", "de facto",
    "inter alia", "ad hoc", "ad litem", "per diem",
    "bajo ", "en ", "por ", "con ", "sin ", "según ", "de conformidad con ", "a tenor de ",
    "a prueba", "bajo juramento", "en custodia", "bajo palabra"
  ];
  if (prepPhraseStarters.some((p) => engLower.startsWith(p) || spaLower.startsWith(p) || engLower === p.trim() || spaLower === p.trim())) {
    return "PREP. PHRASE";
  }

  // B. Idioms (e.g. "cut a deal", "face the music", "clean hands", "cold feet", "red tape", "behind bars", "under the table")
  const idiomPhrases = [
    "cut a deal", "face the music", "cold feet", "red tape", "behind bars",
    "under the table", "on the hook", "off the hook", "hang up", "jump bail",
    "rule of thumb", "bite the bullet", "pass away", "call it a day",
    "hacer de tripas corazon", "estar contra las cuerdas", "lavarse las manos"
  ];
  if (idiomPhrases.some((ip) => engLower.includes(ip) || spaLower.includes(ip))) {
    return "IDIOM";
  }

  // C. Verb or Verb Phrases
  // 1. Starts with "to " infinitive (e.g., "to plead guilty", "to testify", "to waive", "to pull over")
  if (engLower.startsWith("to ") && wordsEng.length >= 2) {
    return wordsEng.length > 2 ? "V. PHRASE" : "V.";
  }

  // 2. Action verbs common in interpreting terminology
  const actionVerbsEng = [
    "plead", "arraign", "subpoena", "testify", "waive", "overrule", "sustain",
    "remand", "acquit", "interrogate", "adjourn", "disburse", "appeal", "indict",
    "depose", "intubate", "resuscitate", "triage", "discharge", "splint",
    "administer", "foreclose", "amortize", "escrow", "underwrite", "subrogate",
    "dispatch", "extinguish", "evacuate", "detain", "apprehend", "handcuff",
    "frisk", "patrol", "intercept", "deplane", "board", "taxi", "cross-examine",
    "cross examine", "impeach", "recuse", "extradite", "impound", "collide",
    "swerve", "skid", "overturn", "tow", "prescribe", "suture", "fracture",
    "dislocate", "breathe", "swallow", "inject", "bleed", "diagnose", "examine"
  ];
  const firstWordEng = wordsEng[0]?.toLowerCase() || "";
  const isFirstWordVerb = actionVerbsEng.includes(firstWordEng);

  const actionVerbsSpa = [
    "declarar", "testificar", "apelar", "citar", "renunciar", "presentar",
    "interrogar", "intubar", "despachar", "detener", "esposar", "embarcar",
    "subrogar", "amortizar", "recusar", "extraditar", "allanar", "incautar",
    "frenar", "remolcar", "despegar", "aterrizar", "prescribir", "recetar",
    "suturar", "fracturar", "esguazar", "ceder", "derrapar", "socorrer"
  ];
  const firstWordSpa = wordsSpa[0]?.toLowerCase() || "";
  const isFirstWordSpaVerb =
    actionVerbsSpa.includes(firstWordSpa) ||
    (firstWordSpa.length > 4 &&
      (firstWordSpa.endsWith("ar") || firstWordSpa.endsWith("er") || firstWordSpa.endsWith("ir")) &&
      !["lugar", "hogar", "radar", "collar", "cancer", "cáncer", "placer", "chofer", "chófer", "menor", "mayor", "líder", "mujer", "taller"].includes(firstWordSpa));

  if (isFirstWordVerb || (isFirstWordSpaVerb && wordsSpa.length > 1 && !firstWordSpa.endsWith("or"))) {
    if (wordsEng.length === 1 && !["tion", "ment", "ness", "ity", "ance", "ence", "er", "or"].some((s) => engLower.endsWith(s))) {
      return "V.";
    }
    if (wordsEng.length > 1 || wordsSpa.length > 1) {
      return "V. PHRASE";
    }
  }

  // Single Spanish Infinitive Verb
  if (wordsSpa.length === 1 && wordsEng.length === 1) {
    if (
      (spaLower.endsWith("ar") || spaLower.endsWith("er") || spaLower.endsWith("ir")) &&
      !["lugar", "hogar", "radar", "collar", "cancer", "cáncer", "placer", "chofer", "chófer", "menor", "mayor", "líder", "mujer", "taller"].includes(spaLower)
    ) {
      return "V.";
    }
  }

  // D. Adverbs (e.g. "knowingly", "willfully", "summarily", "concurrently", "consecutively", "unlawfully")
  if (wordsEng.length === 1 && engLower.endsWith("ly") && engLower.length > 4 && !["daily", "early", "family", "belly", "tally", "ally"].includes(engLower)) {
    return "ADV.";
  }
  if (wordsSpa.length === 1 && spaLower.endsWith("mente") && spaLower.length > 6) {
    return "ADV.";
  }

  // E. Adjectives (e.g. "unresponsive", "inadmissible", "comatose", "durable", "reckless", "culpable", "bilateral", "recurrent", "statutory")
  const adjSuffixesEng = ["ic", "al", "ous", "able", "ible", "ive", "ful", "less", "ary", "ant", "ent", "proof"];
  const isAdjSuffix =
    wordsEng.length === 1 &&
    adjSuffixesEng.some((s) => engLower.endsWith(s)) &&
    !["terminal", "affidavit", "statute", "statement", "judgment", "indictment", "warrant", "appeal", "hospital", "canal", "vessel", "organ", "fossil", "fuel", "car", "unit"].includes(engLower);
  const adjKeywords = [
    "unresponsive", "inadmissible", "comatose", "durable", "reckless", "culpable",
    "bilateral", "recurrent", "statutory", "prejudicial", "consecutive", "concurrent",
    "unaccompanied", "incurable", "malignant", "chronic", "acute", "tangible", "intangible",
    "severable", "revocable", "irrevocable", "stationary", "pedestrian", "lethal", "benign",
    "inconsciente", "inadmisible", "comatoso", "culpable", "bilateral", "recurrente", "estatutario",
    "perjudicial", "agudo", "crónico", "letal", "benigno", "maligno", "tangible", "revocable"
  ];
  if (adjKeywords.some((ak) => engLower === ak || spaLower === ak) || isAdjSuffix) {
    return "ADJ.";
  }

  // F. Noun Phrase (multi-word terms) vs Single Noun
  if (wordsEng.length > 1 || wordsSpa.length > 1) {
    return "N. PHRASE";
  }

  // Default Single Noun
  return "N.";
}

/**
 * Normalizes domain strings to supported application domains
 */
export function normalizeDomain(
  domainInput?: string,
  englishOrSpanishTerm?: string,
  forcedMode: "auto" | "Legal" | "Medical" | "Financial" | "Social" | "Technical" | "General" | "Insurance" | "Emergency" | "Law Enforcement" | "Aviation" = "auto"
): Term["domain"] {
  if (forcedMode !== "auto") {
    return forcedMode;
  }

  if (domainInput) {
    const lower = domainInput.toLowerCase().trim();
    if (
      lower.includes("insur") ||
      lower.includes("segur") ||
      lower.includes("póliza") ||
      lower.includes("poliza") ||
      lower.includes("ajust") ||
      lower.includes("adjust") ||
      lower.includes("siniestro") ||
      lower.includes("claim") ||
      lower.includes("deduct") ||
      lower.includes("coasegur") ||
      lower.includes("subrog")
    ) {
      return "Insurance";
    }
    if (
      lower.includes("911") ||
      lower.includes("dispatch") ||
      lower.includes("despacho") ||
      lower.includes("paramed") ||
      lower.includes("first respond") ||
      lower.includes("primer respond") ||
      lower.includes("bomber") ||
      lower.includes("firefight") ||
      lower.includes("triage 911") ||
      lower.includes("emergency") ||
      lower.includes("emergenc") ||
      lower.includes("urgenc") ||
      lower.includes("ambulanc") ||
      lower.includes("rcp") ||
      lower.includes("cpr")
    ) {
      return "Emergency";
    }
    if (
      lower.includes("polic") ||
      lower.includes("jail") ||
      lower.includes("prison") ||
      lower.includes("correcc") ||
      lower.includes("carcel") ||
      lower.includes("cárcel") ||
      lower.includes("inmate") ||
      lower.includes("recluso") ||
      lower.includes("custody") ||
      lower.includes("custodia") ||
      lower.includes("fichaje") ||
      lower.includes("booking") ||
      lower.includes("sheriff") ||
      lower.includes("patrol") ||
      lower.includes("patrulla") ||
      lower.includes("penitenci") ||
      lower.includes("arrest")
    ) {
      return "Law Enforcement";
    }
    if (
      lower.includes("flight") ||
      lower.includes("airport") ||
      lower.includes("aeropuert") ||
      lower.includes("aviat") ||
      lower.includes("aviaci") ||
      lower.includes("aeronaut") ||
      lower.includes("vuelo") ||
      lower.includes("airline") ||
      lower.includes("aerolínea") ||
      lower.includes("aerolinea") ||
      lower.includes("embarque") ||
      lower.includes("boarding")
    ) {
      return "Aviation";
    }
    if (
      lower.includes("gen") ||
      lower.includes("trans") ||
      lower.includes("cross") ||
      lower.includes("comun") ||
      lower.includes("basic") ||
      lower.includes("all") ||
      lower.includes("administr") ||
      lower.includes("intake")
    ) {
      return "General";
    }
    if (
      lower.includes("med") ||
      lower.includes("salud") ||
      lower.includes("clin") ||
      lower.includes("hospital") ||
      lower.includes("doctor") ||
      lower.includes("anat") ||
      lower.includes("farm") ||
      lower.includes("terap") ||
      lower.includes("cirug") ||
      lower.includes("enferm") ||
      lower.includes("patol")
    ) {
      return "Medical";
    }
    if (
      lower.includes("fin") ||
      lower.includes("bank") ||
      lower.includes("banc") ||
      lower.includes("econ") ||
      lower.includes("contab") ||
      lower.includes("cred") ||
      lower.includes("tasa") ||
      lower.includes("fiscal") ||
      lower.includes("invers") ||
      lower.includes("impuest")
    ) {
      return "Financial";
    }
    if (
      lower.includes("soc") ||
      lower.includes("bienestar") ||
      lower.includes("welfare") ||
      lower.includes("famil") ||
      lower.includes("comunidad") ||
      lower.includes("asist") ||
      lower.includes("refug") ||
      lower.includes("vivienda") ||
      lower.includes("alimento") ||
      lower.includes("dmv")
    ) {
      return "Social";
    }
    if (
      lower.includes("tec") ||
      lower.includes("eng") ||
      lower.includes("ing") ||
      lower.includes("ind") ||
      lower.includes("software") ||
      lower.includes("it") ||
      lower.includes("comp") ||
      lower.includes("red") ||
      lower.includes("telecom") ||
      lower.includes("mecan") ||
      lower.includes("electr")
    ) {
      return "Technical";
    }
    if (
      lower.includes("leg") ||
      lower.includes("jur") ||
      lower.includes("tribunal") ||
      lower.includes("corte") ||
      lower.includes("penal") ||
      lower.includes("civil") ||
      lower.includes("juzgado") ||
      lower.includes("delit") ||
      lower.includes("fiscalia") ||
      lower.includes("ley") ||
      lower.includes("abog") ||
      lower.includes("notar")
    ) {
      return "Legal";
    }
  }

  if (englishOrSpanishTerm) {
    const textLower = englishOrSpanishTerm.toLowerCase().trim();

    // Insurance keywords (English and Spanish)
    const insuranceKeywords = [
      "adjuster", "claims adjuster", "deductible", "premium", "subrogation",
      "out-of-pocket", "copay", "coinsurance", "policyholder", "underwriting",
      "comprehensive coverage", "collision coverage", "bodily injury liability",
      "property damage liability", "loss of use", "declarations page", "rider",
      "loss payee", "claim number", "settlement offer", "total loss", "actuary",
      "ajustador", "perito de seguros", "deducible", "prima", "subrogación",
      "coaseguro", "copago", "tomador de la póliza", "siniestro", "póliza de seguro",
      "cobertura amplia", "responsabilidad civil", "pérdida total", "reclamación de seguro"
    ];
    if (insuranceKeywords.some((ik) => textLower.includes(ik))) {
      return "Insurance";
    }

    // Emergency & 911 keywords (English and Spanish)
    // Includes: 911 dispatch, first responders, firefighters, EMS, ambulance,
    // ALL car parts, automotive mechanics, freeway/highway scenarios, traffic accidents, roadside hazards
    const emergencyKeywords = [
      "911", "dispatcher", "cpr", "chest compressions", "choking", "heimlich",
      "defibrillator", "aed", "narcan", "naloxone", "overdose", "unresponsive",
      "scene safety", "cross streets", "first responder", "paramedic", "ems",
      "fire department", "panic button", "active shooter", "evacuate", "hazmat",
      "despachador", "compresiones torácicas", "asfixia", "desfibrilador",
      "sobredosis", "primer respondiente", "paramédico", "cuerpo de bomberos",
      "seguridad de la escena", "línea de emergencia", "triage de emergencia",
      // Car parts & automotive
      "bumper", "fender", "windshield", "rearview mirror", "side mirror", "steering wheel",
      "airbag", "seatbelt", "brake", "brakes", "antilock brake", "abs", "tire", "tires",
      "flat tire", "blowout", "transmission", "engine", "motor", "radiator", "coolant",
      "battery", "chassis", "axle", "hood", "trunk", "headlight", "headlights",
      "taillight", "taillights", "hazard lights", "blinkers", "muffler", "exhaust",
      "catalytic converter", "odometer", "speedometer", "fuel tank", "gas cap", "car seat",
      "booster seat", "ignition", "spark plug", "wiper", "wipers", "horn", "dashboard",
      "glove compartment", "tow truck", "flatbed", "winch", "jack", "jumper cables",
      "spare tire", "donut tire", "hubcap", "alternator", "serpentine belt",
      "parachoques", "defensa", "parabrisas", "espejo retrovisor", "espejo lateral",
      "volante", "timón", "bolsa de aire", "cinturón de seguridad", "freno", "frenos",
      "neumático", "llanta", "llanta desinflada", "reventón de llanta", "transmisión",
      "motor", "radiador", "refrigerante", "batería", "chasis", "eje", "capó", "maletero",
      "cajuela", "faro", "faros", "luces traseras", "luces de emergencia", "intermitentes",
      "tubo de escape", "silenciador", "convertidor catalítico", "odómetro", "velocímetro",
      "tanque de gasolina", "tapa de gasolina", "asiento de bebé", "encendido", "bujía",
      "limpiaparabrisas", "bocina", "claxon", "tablero", "guantera", "grúa", "remolque",
      "gato hidráulico", "cables de puente", "llanta de repuesto", "refacción",
      // Freeway, Highway, Roadway, Traffic & Accident Scenarios
      "freeway", "highway", "interstate", "expressway", "turnpike", "tollway", "parkway",
      "hov lane", "carpool lane", "shoulder", "hard shoulder", "median", "median strip",
      "guardrail", "jersey barrier", "exit ramp", "off ramp", "on ramp", "mile marker",
      "overpass", "underpass", "cloverleaf", "intersection", "crosswalk", "traffic light",
      "stop sign", "pothole", "skid mark", "skid marks", "debris on road", "roadkill",
      "detour", "road closure", "lane closure", "traffic jam", "gridlock", "pileup",
      "multi-vehicle collision", "rear-end collision", "rear-ended", "t-bone collision",
      "head-on collision", "sideswipe", "rollover", "overturn", "skidding", "hydroplaning",
      "tailgating", "speeding", "reckless driving", "hit and run", "stalled vehicle",
      "disabled vehicle", "vehicular accident", "traffic collision", "car crash",
      "fender bender", "roadside assistance", "flares", "warning triangle", "traffic cone",
      "rubbernecking", "dead end", "roundabout", "cul-de-sac", "pavement", "asphalt",
      "autopista", "carretera", "vía rápida", "vía expresa", "carril carpool", "carril hov",
      "arcén", "acotamiento", "berma", "mediana", "separador central", "guardarraíl",
      "barrera de contención", "rampa de salida", "rampa de entrada", "poste kilométrico",
      "marcador de milla", "paso elevado", "paso a desnivel", "cruce", "intersección",
      "semáforo", "bache", "huellas de frenado", "escombros en la vía", "desvío",
      "cierre de carril", "embotellamiento", "choque múltiple", "choque por alcance",
      "choque trasero", "choque lateral", "choque frontal", "rozón", "volcadura",
      "derrape", "hidroplaneo", "conducción temeraria", "exceso de velocidad",
      "atropello y fuga", "vehículo averiado", "accidente automovilístico", "colisión vehicular",
      "choque leve", "asistencia en carretera", "bengalas", "triángulo de emergencia",
      "cono de tráfico", "rotonda", "pavimento", "asfalto"
    ];
    if (emergencyKeywords.some((ek) => textLower.includes(ek))) {
      return "Emergency";
    }

    // Law Enforcement / Police & Jail keywords (English and Spanish)
    const lawEnforcementKeywords = [
      "booking", "mugshot", "fingerprint", "holding cell", "commissary", "inmate",
      "correctional officer", "strip search", "contraband", "handcuffs", "taser",
      "patrol car", "miranda warning", "miranda rights", "probable cause",
      "field sobriety", "breathalyzer", "felony stop", "jail intake", "visitation list",
      "cellblock", "solitary confinement", "parole officer", "lockup",
      "fichaje policial", "foto de prontuario", "huellas dactilares", "celda de detención",
      "recluso", "oficial correccional", "esposas", "patrulla", "derechos miranda",
      "prueba de alcoholemia", "ingreso a la cárcel", "aislamiento", "oficial de libertad condicional"
    ];
    if (lawEnforcementKeywords.some((lek) => textLower.includes(lek))) {
      return "Law Enforcement";
    }

    // Aviation & Airport keywords (English and Spanish)
    const aviationKeywords = [
      "boarding pass", "gate agent", "layover", "baggage claim", "tsa",
      "customs and border protection", "cbp", "tarmac delay", "jet bridge",
      "standby", "overhead bin", "carousel", "flight attendant", "cockpit",
      "unaccompanied minor", "passport control", "terminal", "red-eye flight",
      "boarding group", "carry-on", "checked bag", "itinerary", "connecting flight",
      "tarjeta de embarque", "agente de puerta", "escala", "reclamo de equipaje",
      "control aduanero", "puente de embarque", "compartimento superior", "asistente de vuelo",
      "menor no acompañado", "control de pasaportes", "equipaje de mano", "vuelo de conexión"
    ];
    if (aviationKeywords.some((ak) => textLower.includes(ak))) {
      return "Aviation";
    }

    // Medical & Healthcare keywords (English and Spanish)
    // Includes: clinical conditions, diagnostics, treatments, pharmaceuticals,
    // AND ALL anatomical body parts, organs, tissues, bones, and fluids
    const medicalKeywords = [
      "diagnosis", "symptoms", "pain", "prescription", "allergy", "dosage", "fever",
      "physician", "blood pressure", "heart rate", "surgery", "patient", "intake",
      "discharge", "nausea", "headache", "chest pain", "glucose", "insulin", "biopsy",
      "chemotherapy", "cardiac", "stroke", "infection", "vaccine", "anesthesia", "mri",
      "ultrasound", "x-ray", "fracture", "pediatric", "oncology", "therapy", "pulse",
      "asthma", "seizure", "vital signs", "icu", "triage", "hypertension", "diabetes",
      "prognosis", "pathology", "syndrome", "acute", "chronic", "artery", "vein",
      "diagnóstico", "síntomas", "receta", "dosis", "presión arterial", "cirugía",
      "alta médica", "insulina", "quimioterapia", "infarto", "infección", "anestesia",
      // Body Parts, Anatomy, Organs & Systems (English)
      "skull", "cranium", "scalp", "forehead", "temple", "eye", "eyeball", "cornea",
      "retina", "pupil", "iris", "eyelid", "eyelash", "eyebrow", "ear", "eardrum",
      "ear canal", "cochlea", "nose", "nostril", "septum", "sinus", "cheek", "jaw",
      "mandible", "maxilla", "chin", "mouth", "lip", "lips", "tooth", "teeth", "gum",
      "gums", "tongue", "palate", "throat", "pharynx", "larynx", "vocal cords", "trachea",
      "windpipe", "esophagus", "thyroid", "neck", "cervical spine", "shoulder", "clavicle",
      "collarbone", "scapula", "shoulder blade", "rotator cuff", "arm", "bicep", "tricep",
      "forearm", "elbow", "wrist", "hand", "palm", "finger", "thumb", "index finger",
      "middle finger", "ring finger", "pinky", "knuckle", "fingernail", "chest", "thorax",
      "breast", "nipple", "rib", "ribs", "sternum", "breastbone", "lung", "lungs",
      "bronchi", "alveoli", "heart", "aorta", "atrium", "ventricle", "valve", "pericardium",
      "abdomen", "stomach", "belly", "navel", "umbilicus", "liver", "gallbladder", "bile duct",
      "pancreas", "spleen", "kidney", "kidneys", "renal", "adrenal gland", "ureter",
      "bladder", "urethra", "intestine", "intestines", "small intestine", "large intestine",
      "bowel", "colon", "cecum", "appendix", "rectum", "anus", "pelvis", "pelvic bone",
      "groin", "hip", "hip joint", "spine", "spinal column", "backbone", "vertebra",
      "vertebrae", "spinal cord", "lumbar", "sacrum", "coccyx", "tailbone", "buttock",
      "thigh", "femur", "quadriceps", "hamstring", "knee", "kneecap", "patella", "meniscus",
      "acl", "mcl", "shin", "tibia", "fibula", "calf", "achilles tendon", "ankle", "heel",
      "calcaneus", "foot", "feet", "sole", "arch", "toe", "big toe", "toenail", "skin",
      "epidermis", "dermis", "muscle", "tendon", "ligament", "cartilage", "bone",
      "bone marrow", "joint", "nerve", "artery", "vein", "capillary", "blood", "plasma",
      "platelet", "leukocyte", "erythrocyte", "hemoglobin", "saliva", "phlegm", "sputum",
      "mucus", "sweat", "urine", "stool", "feces", "bile", "cerebrospinal fluid", "lymph",
      "lymph node", "tonsil", "tonsils", "adenoids", "prostate", "uterus", "womb",
      "ovary", "ovaries", "fallopian tube", "cervix", "vagina", "vulva", "testicle",
      "testis", "scrotum", "penis", "placenta", "fetus", "embryo", "umbilical cord",
      // Body Parts, Anatomy, Organs & Systems (Spanish)
      "cabeza", "cráneo", "cuero cabelludo", "frente", "sienes", "ojo", "ojos",
      "globo ocular", "córnea", "retina", "pupila", "iris", "párpado", "pestaña",
      "ceja", "oreja", "oído", "tímpano", "conducto auditivo", "nariz", "fosas nasales",
      "tabique nasal", "senos paranasales", "mejilla", "mandíbula", "mentón", "barbilla",
      "boca", "labio", "labios", "diente", "dientes", "encía", "encías", "lengua",
      "paladar", "garganta", "faringe", "laringe", "cuerdas vocales", "tráquea", "esófago",
      "tiroides", "cuello", "columna cervical", "hombro", "clavícula", "omóplato",
      "escápula", "manguito rotador", "brazo", "bíceps", "tríceps", "antebrazo", "codo",
      "muñeca", "mano", "palma", "dedo", "dedos", "pulgar", "índice", "nudillo", "uña",
      "uñas", "pecho", "tórax", "seno", "mama", "pezón", "costilla", "costillas",
      "esternón", "pulmón", "pulmones", "bronquios", "alvéolos", "corazón", "aorta",
      "aurícula", "ventrículo", "válvula cardíaca", "abdomen", "estómago", "vientre",
      "ombligo", "hígado", "vesícula biliar", "páncreas", "bazo", "riñón", "riñones",
      "uréter", "vejiga", "uretra", "intestino", "intestinos", "intestino delgado",
      "intestino grueso", "colon", "apéndice", "recto", "ano", "pelvis", "ingle",
      "cadera", "columna vertebral", "vértebra", "vértebras", "médula espinal", "zona lumbar",
      "sacro", "cóccix", "glúteo", "muslo", "fémur", "cuádriceps", "rodilla", "rótula",
      "menisco", "espinilla", "tibia", "peroné", "pantorrilla", "tendón de aquiles",
      "tobillo", "talón", "pie", "pies", "planta del pie", "dedo del pie", "piel",
      "epidermis", "dermis", "músculo", "tendón", "ligamento", "cartílago", "hueso",
      "médula ósea", "articulación", "nervio", "arteria", "vena", "capilar", "sangre",
      "plasma", "plaqueta", "glóbulo blanco", "glóbulo rojo", "hemoglobina", "saliva",
      "flema", "moco", "sudor", "orina", "heces", "materia fecal", "bilis",
      "líquido cefalorraquídeo", "ganglio linfático", "amígdala", "amígdalas", "próstata",
      "útero", "matriz", "ovario", "ovarios", "trompa de falopio", "cuello uterino",
      "cérvix", "vagina", "vulva", "testículo", "escroto", "pene", "placenta", "feto",
      "embrión", "cordón umbilical"
    ];
    if (medicalKeywords.some((mk) => textLower.includes(mk))) {
      return "Medical";
    }

    const legalKeywords = [
      "affidavit", "plaintiff", "defendant", "arraignment", "plea", "bail", "subpoena",
      "warrant", "testimony", "voir dire", "indictment", "statute", "probation", "parole",
      "injunction", "deposition", "felony", "misdemeanor", "cross-examination", "juror",
      "counsel", "attorney", "verdict", "custody", "hearing", "jurisdiction", "docket",
      "litigation", "brief", "exhibit", "notary", "tort", "contract", "testify",
      "declaración jurada", "demandante", "demandado", "lectura de cargos", "fianza",
      "orden judicial", "testimonio", "acusación formal", "delito grave", "interrogatorio"
    ];
    if (legalKeywords.some((lk) => textLower.includes(lk))) {
      return "Legal";
    }

    const financialKeywords = [
      "interest rate", "account", "balance", "loan", "mortgage", "credit score",
      "bankruptcy", "collateral", "statement", "wire transfer", "escrow", "audit",
      "tax", "income", "apr", "deposit", "debt", "principal", "refinance", "gross income",
      "net income", "payroll", "dividend", "equity", "asset", "liability", "annuity",
      "amortization", "capital", "yield", "depreciation", "invoice", "ledger",
      "tasa de interés", "hipoteca", "puntaje de crédito", "bancarrota", "garantía prendaria",
      "transferencia bancaria", "fideicomiso", "declaración de impuestos", "amortización"
    ];
    if (financialKeywords.some((fk) => textLower.includes(fk))) {
      return "Financial";
    }

    const socialKeywords = [
      "food stamps", "snap", "foster care", "caseworker", "benefits", "shelter",
      "subsidized", "tanf", "welfare", "eligibility", "child support", "social services",
      "medicaid", "section 8", "wic", "homeless", "social worker", "assistance program",
      "disability benefits", "ssi", "ssdi", "foster home", "child welfare", "nutrition",
      "cupones de alimentos", "cuidado de crianza", "trabajador social", "beneficios de asistencia",
      "refugio", "manutención infantil", "servicios sociales", "vivienda subsidiada"
    ];
    if (socialKeywords.some((sk) => textLower.includes(sk))) {
      return "Social";
    }

    const technicalKeywords = [
      "hardware", "firewall", "bandwidth", "database", "latency", "protocol",
      "router", "firmware", "encryption", "server", "ip address", "bluetooth",
      "sensor", "voltage", "calibration", "hydraulic", "algorithm", "cpu", "ram",
      "cybersecurity", "software", "infrastructure", "telecom", "pipeline",
      "ancho de banda", "base de datos", "cifrado", "servidor", "algoritmo", "fibra óptica"
    ];
    if (technicalKeywords.some((tk) => textLower.includes(tk))) {
      return "Technical";
    }
  }

  return "General";
}

/**
 * Parses raw CSV text into an array of sanitized Term objects.
 * Accurately aligns columns regardless of whether an Index column exists,
 * preserving multiline definitions and examples in single records.
 */
export function parseGlossaryCSV(
  csvText: string,
  forcedDomainMode: "auto" | "Legal" | "Medical" | "Financial" | "Social" | "Technical" | "General" | "Insurance" | "Emergency" | "Law Enforcement" | "Aviation" = "auto"
): Term[] {
  const rows = parseRFC4180CSV(csvText);
  if (rows.length === 0) return [];

  // Check if first row is a header row
  const firstRow = rows[0];
  const firstRowLower = firstRow.map((c) => c.toLowerCase().trim());

  const isHeaderMatch = (text: string) => {
    return (
      text.includes("term") ||
      text.includes("eng") ||
      text.includes("spa") ||
      text.includes("ingl") ||
      text.includes("espa") ||
      text.includes("palabra") ||
      text.includes("domain") ||
      text.includes("dominio") ||
      text.includes("defin") ||
      text.includes("signif") ||
      text.includes("pos") ||
      text.includes("part of speech") ||
      text.includes("gramm") ||
      text.includes("example") ||
      text.includes("ejemplo") ||
      text.includes("context") ||
      text.includes("index") ||
      text === "id" ||
      text === "#" ||
      text === "no" ||
      text === "no." ||
      text === "nº" ||
      text === "num"
    );
  };

  const isHeaderRow = firstRowLower.some(isHeaderMatch);

  let indexColIdx = -1;
  let engColIdx = -1;
  let spaColIdx = -1;
  let defEngColIdx = -1;
  let defSpaColIdx = -1;
  let posColIdx = -1;
  let domainColIdx = -1;
  let ctxEngColIdx = -1;
  let ctxSpaColIdx = -1;

  if (isHeaderRow) {
    firstRowLower.forEach((h, idx) => {
      // 1. Check Index/ID column
      if (
        indexColIdx === -1 &&
        (h === "#" ||
          h === "id" ||
          h === "no" ||
          h === "no." ||
          h === "nº" ||
          h === "index" ||
          h === "item" ||
          h === "num" ||
          h.includes("número") ||
          h.includes("numero") ||
          h.includes("consecutivo") ||
          h === "row")
      ) {
        indexColIdx = idx;
        return;
      }

      // 2. Check Part of Speech
      if (
        posColIdx === -1 &&
        (h === "pos" ||
          h.includes("part of speech") ||
          h.includes("gramm") ||
          h.includes("clase") ||
          h.includes("categoría gramatical") ||
          h.includes("categoria gramatical") ||
          h === "categoría" ||
          h === "categoria" ||
          h === "tipo")
      ) {
        posColIdx = idx;
        return;
      }

      // 3. Check Domain
      if (
        domainColIdx === -1 &&
        (h.includes("domain") ||
          h.includes("dominio") ||
          h.includes("campo") ||
          h.includes("área") ||
          h.includes("area") ||
          h.includes("rama") ||
          h.includes("especialidad") ||
          h.includes("materia"))
      ) {
        domainColIdx = idx;
        return;
      }

      // 4. Check Definitions
      if (
        h.includes("defin") ||
        h.includes("mean") ||
        h.includes("signif") ||
        h.includes("glosa") ||
        h.includes("concept") ||
        h.includes("descrip")
      ) {
        if (h.includes("spa") || h.includes("es") || h.includes("español") || h.includes("espanol")) {
          defSpaColIdx = idx;
        } else if (h.includes("eng") || h.includes("en") || h.includes("inglés") || h.includes("ingles")) {
          defEngColIdx = idx;
        } else if (defEngColIdx === -1) {
          defEngColIdx = idx;
        } else if (defSpaColIdx === -1) {
          defSpaColIdx = idx;
        }
        return;
      }

      // 5. Check Context / Examples
      if (
        h.includes("context") ||
        h.includes("ejemplo") ||
        h.includes("example") ||
        h.includes("oracion") ||
        h.includes("oración") ||
        h.includes("sentence") ||
        h.includes("usage") ||
        h.includes("uso")
      ) {
        if (h.includes("spa") || h.includes("es") || h.includes("español") || h.includes("espanol") || h.includes("2")) {
          ctxSpaColIdx = idx;
        } else if (h.includes("eng") || h.includes("en") || h.includes("inglés") || h.includes("ingles") || h.includes("1")) {
          ctxEngColIdx = idx;
        } else if (ctxEngColIdx === -1) {
          ctxEngColIdx = idx;
        } else if (ctxSpaColIdx === -1) {
          ctxSpaColIdx = idx;
        }
        return;
      }

      // 6. Check Spanish Term
      if (
        spaColIdx === -1 &&
        (h.includes("spa") ||
          h.includes("espa") ||
          h.includes("target") ||
          h.includes("traducc") ||
          h.includes("equivalente") ||
          h === "es")
      ) {
        spaColIdx = idx;
        return;
      }

      // 7. Check English Term
      if (
        engColIdx === -1 &&
        (h.includes("eng") ||
          h.includes("ingl") ||
          h.includes("source") ||
          h.includes("headword") ||
          h.includes("entry") ||
          h.includes("term") ||
          h.includes("término") ||
          h.includes("termino") ||
          h.includes("palabra") ||
          h === "en")
      ) {
        engColIdx = idx;
        return;
      }
    });
  }

  // Fallback index assignment if not explicitly mapped by headers
  const startIndex = isHeaderRow ? 1 : 0;
  const sampleDataRow = rows[startIndex] || [];

  // If column 0 in data is numeric (like "1", "2", "01"), treat it as Index
  const isCol0Numeric = sampleDataRow.length > 0 && /^\d+$/.test(sampleDataRow[0].trim());
  if (indexColIdx === -1 && isCol0Numeric) {
    indexColIdx = 0;
  }

  if (engColIdx === -1) {
    engColIdx = indexColIdx === 0 ? 1 : 0;
  }
  if (spaColIdx === -1) {
    spaColIdx = engColIdx === 0 ? 1 : 2;
  }

  const parsedTerms: Term[] = [];

  for (let i = startIndex; i < rows.length; i++) {
    const cols = rows[i];
    if (!cols || cols.length === 0) continue;

    const rawEng = cols[engColIdx] !== undefined ? cols[engColIdx] : "";
    const rawSpa = cols[spaColIdx] !== undefined ? cols[spaColIdx] : "";

    const termEng = sanitizeText(rawEng);
    const termSpa = sanitizeText(rawSpa);

    // Skip empty records
    if (!termEng && !termSpa) continue;

    let definitionEng = "";
    let definitionSpa = "";
    let pos = "N.";
    let domainStr = "";
    let contextSentenceEng = "";
    let contextSentenceSpa = "";

    if (defEngColIdx !== -1 && cols[defEngColIdx]) {
      definitionEng = sanitizeText(cols[defEngColIdx]);
    }
    if (defSpaColIdx !== -1 && cols[defSpaColIdx]) {
      definitionSpa = sanitizeText(cols[defSpaColIdx]);
    }
    if (posColIdx !== -1 && cols[posColIdx]) {
      pos = sanitizeText(cols[posColIdx]);
    }
    if (domainColIdx !== -1 && cols[domainColIdx]) {
      domainStr = sanitizeText(cols[domainColIdx]);
    }
    if (ctxEngColIdx !== -1 && cols[ctxEngColIdx]) {
      contextSentenceEng = sanitizeText(cols[ctxEngColIdx]);
    }
    if (ctxSpaColIdx !== -1 && cols[ctxSpaColIdx]) {
      contextSentenceSpa = sanitizeText(cols[ctxSpaColIdx]);
    }

    // Heuristic fallbacks for unmapped columns in rows with extra data
    cols.forEach((val, idx) => {
      if (
        idx === indexColIdx ||
        idx === engColIdx ||
        idx === spaColIdx ||
        idx === defEngColIdx ||
        idx === defSpaColIdx ||
        idx === posColIdx ||
        idx === domainColIdx ||
        idx === ctxEngColIdx ||
        idx === ctxSpaColIdx
      ) {
        return;
      }

      const cleanVal = sanitizeText(val);
      if (!cleanVal) return;

      const upperVal = cleanVal.toUpperCase().trim();
      // Check if this column is POS
      if (
        pos === "N." &&
        ([
          "N.", "V.", "ADJ.", "ADV.", "N. PHRASE", "V. PHRASE", "PREP. PHRASE",
          "IDIOM", "NOUN", "VERB", "ADJECTIVE", "ADVERB", "SUST.", "SUSTANTIVO", "ADJ."
        ].includes(upperVal) ||
          upperVal.startsWith("N.") ||
          upperVal.startsWith("V.") ||
          upperVal.startsWith("ADJ.") ||
          upperVal.startsWith("ADV."))
      ) {
        pos = cleanVal;
        return;
      }

      // Check if this column is Domain
      const lowerVal = cleanVal.toLowerCase().trim();
      if (
        !domainStr &&
        [
          "legal", "medical", "financial", "social", "technical", "general",
          "insurance", "emergency", "law enforcement", "aviation",
          "salud", "derecho", "banca", "judic", "insur", "segur", "póliza", "poliza",
          "911", "emergenc", "urgenc", "despacho", "dispatch", "polic", "jail",
          "carcel", "cárcel", "peniten", "aviat", "flight", "aeropuert", "airport",
          "vuelo", "bienestar", "welfare"
        ].some((d) => lowerVal.includes(d))
      ) {
        domainStr = cleanVal;
        return;
      }

      // If it's a multiline or long text (>25 chars) and definition is not set
      if (!definitionEng && (cleanVal.length > 25 || cleanVal.includes("\n"))) {
        definitionEng = cleanVal;
        return;
      }
      if (!definitionSpa && definitionEng && (cleanVal.length > 25 || cleanVal.includes("\n"))) {
        definitionSpa = cleanVal;
        return;
      }

      // Examples / Context
      if (!contextSentenceEng) {
        contextSentenceEng = cleanVal;
      } else if (!contextSentenceSpa) {
        contextSentenceSpa = cleanVal;
      }
    });

    // Combine definitions if both English and Spanish definitions were provided, or pick available
    const combinedDefinition = definitionEng
      ? definitionSpa && definitionSpa !== definitionEng
        ? `${definitionEng}\n\n[ES]: ${definitionSpa}`
        : definitionEng
      : definitionSpa || "";

    const domain = normalizeDomain(domainStr, termEng || termSpa, forcedDomainMode);
    const resolvedPos = detectSmartPOS(termEng || termSpa, termSpa, combinedDefinition, pos);

    parsedTerms.push(
      sanitizeTerm({
        id: `csv-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7)}`,
        glossaryId: "imported-csv",
        termEng: termEng || termSpa,
        termSpa: termSpa || termEng,
        domain,
        pos: resolvedPos,
        definition: combinedDefinition,
        contextSentenceEng: contextSentenceEng || "",
        contextSentenceSpa: contextSentenceSpa || "",
        tags: ["CSV IMPORT"],
      })
    );
  }

  return parsedTerms;
}

/**
 * Generates sample CSV template strings formatted for direct download or testing
 * supporting All Domains or domain-specific templates.
 */
export function generateSampleCSV(domain: string = "all"): string {
  if (domain === "Insurance") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Claims Adjuster;Ajustador de siniestros / Perito de seguros;Insurance;N. PHRASE;An investigator who examines insurance claims to determine coverage and payout.;The claims adjuster inspected the vehicle for frame damage.;El perito de seguros inspeccionó el vehículo en busca de daños estructurales.
2;Deductible;Deducible;Insurance;N.;The specific amount of money an insured individual must pay out-of-pocket before the insurer pays.;The comprehensive policy has a $500 deductible.;La póliza contra todo riesgo tiene un deducible de $500.
3;Subrogation;Subrogación;Insurance;N.;The legal right held by insurance carriers to pursue a third party that caused an insurance loss.;The insurance company initiated subrogation against the at-fault driver.;La compañía de seguros inició la subrogación contra el conductor culpable.
4;Total Loss;Pérdida total;Insurance;N. PHRASE;A condition where the repair cost exceeds the actual cash value of the vehicle.;The appraiser declared the vehicle a total loss after the rollover.;El tasador declaró el vehículo en pérdida total tras la volcadura.`;
  }

  if (domain === "Emergency") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;911 Dispatcher;Despachador del 911 / Operador de emergencias;Emergency;N. PHRASE;Emergency telecommunicator who triages calls and coordinates police, fire, or EMS response.;The 911 dispatcher instructed the caller to start chest compressions.;El operador de emergencias le indicó a la persona iniciar compresiones torácicas.
2;Chest Compressions;Compresiones torácicas;Emergency;N. PHRASE;Cardiopulmonary resuscitation technique to manually preserve intact brain function.;Maintain a rhythm of 100 to 120 chest compressions per minute.;Mantenga un ritmo de 100 a 120 compresiones torácicas por minuto.
3;Scene Safety;Seguridad de la escena;Emergency;N. PHRASE;Ensuring the physical location is free of hazards before first responders enter.;EMS waited for police arrival to confirm scene safety.;Los paramédicos esperaron a la policía para confirmar la seguridad de la escena.
4;Unresponsive;Inconsciente / No responde;Emergency;ADJ.;Lacking normal response to external stimuli or verbal commands.;The patient is unresponsive but breathing shallowly.;El paciente no responde pero respira superficialmente.`;
  }

  if (domain === "Law Enforcement") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Booking;Fichaje policial / Registro de ingreso;Law Enforcement;N.;Administrative recording of an arrestee's identity, fingerprints, charges, and property.;The detainee underwent booking and was assigned an inmate ID.;El detenido pasó por el fichaje policial y se le asignó un número de recluso.
2;Holding Cell;Celda de detención preventiva;Law Enforcement;N. PHRASE;A secure lockup area inside a precinct where arrestees are held prior to arraignment.;The arrestee was placed in a holding cell pending bail review.;El arrestado fue colocado en una celda preventiva en espera de revisión de fianza.
3;Miranda Rights;Derechos Miranda / Advertencia constitucional;Law Enforcement;N. PHRASE;Mandatory constitutional warnings given by law enforcement prior to custodial interrogation.;The officer read the suspect their Miranda rights before questioning.;El oficial leyó al sospechoso sus derechos constitucionales antes del interrogatorio.
4;Contraband;Contrabando / Objetos no autorizados;Law Enforcement;N.;Goods or items prohibited inside a correctional facility or lockup area.;Correctional staff confiscated contraband during cell inspection.;El personal penitenciario confiscó objetos no autorizados durante la inspección.`;
  }

  if (domain === "Aviation") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Boarding Pass;Tarjeta de embarque;Aviation;N. PHRASE;Document or electronic barcode provided by an airline to enter the security gate and airplane.;Please have your boarding pass and passport ready at the gate.;Tenga lista su tarjeta de embarque y pasaporte en la puerta.
2;Gate Agent;Agente de puerta de embarque;Aviation;N. PHRASE;Airline representative responsible for processing boarding, seat assignments, and gate announcements.;The gate agent announced boarding group B for the flight.;El agente de puerta anunció el grupo de embarque B para el vuelo.
3;Layover;Escala / Conexión de vuelo;Aviation;N.;A temporary stop between flight segments before reaching final destination.;We have a two-hour layover in Atlanta before the connecting flight.;Tenemos una escala de dos horas en Atlanta antes del vuelo de conexión.
4;Overhead Bin;Compartimento superior para equipaje;Aviation;N. PHRASE;Enclosed storage space situated above passenger seats inside an aircraft cabin.;Stow larger carry-on bags wheels-first in the overhead bin.;Coloque el equipaje de mano más grande primero por las ruedas en el compartimento superior.`;
  }

  if (domain === "Legal") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Arraignment;Lectura formal de cargos / Instrucción de cargos;Legal;N.;Initial criminal court proceeding where charges are formally read to the accused.;The defendant entered a plea of not guilty at the arraignment.;El acusado se declaró no culpable en la lectura de cargos.
2;Beyond a Reasonable Doubt;Más allá de una duda razonable;Legal;PREP. PHRASE;The legal standard of proof required in criminal cases for conviction.;The prosecution must prove every element beyond a reasonable doubt.;La fiscalía debe probar cada elemento más allá de una duda razonable.
3;Injunction;Mandato judicial / Medida cautelar de prohibición;Legal;N.;An equitable court order requiring a party to perform or refrain from doing specified acts.;The judge issued a preliminary injunction preventing foreclosure.;El juez dictó una medida cautelar preliminar que impidió la ejecución hipotecaria.
4;Plea Bargain;Acuerdo de culpabilidad negociado / Convenio resolutorio;Legal;N. PHRASE;An agreement in a criminal proceeding between prosecutor and defendant to resolve the case.;The defense attorney negotiated a favorable plea bargain.;El abogado defensor negoció un acuerdo resolutorio favorable.`;
  }

  if (domain === "Medical") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Myocardial Infarction;Infarto agudo de miocardio / Ataque cardíaco;Medical;N. PHRASE;Ischemic necrosis of cardiac muscle tissue due to acute coronary artery occlusion.;The patient presented to the emergency room with an acute myocardial infarction.;El paciente llegó a la sala de emergencias con un infarto agudo de miocardio.
2;Hypertension;Hipertensión arterial / Presión arterial alta;Medical;N.;Chronic elevation of systemic arterial blood pressure requiring ongoing management.;The physician prescribed an ACE inhibitor to control severe hypertension.;El médico recetó un inhibidor de la ECA para controlar la hipertensión severa.
3;Biopsy;Biopsia;Medical;N.;Removal and microscopic examination of tissue, cells, or fluids from the living body.;The surgical team scheduled an ultrasound-guided needle biopsy of the nodule.;El equipo quirúrgico programó una biopsia por aguja guiada por ecografía del nódulo.
4;Endoscopy;Endoscopia;Medical;N.;Diagnostic procedure using a flexible illuminated optical instrument to inspect interior organs.;An upper endoscopy confirmed the presence of a bleeding gastric ulcer.;Una endoscopia superior confirmó la presencia de una úlcera gástrica sangrante.`;
  }

  if (domain === "Financial") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Escrow Account;Cuenta de depósito en garantía / Cuenta de plica;Financial;N. PHRASE;A third-party holding account where funds are deposited pending fulfillment of conditions.;Property taxes and homeowners insurance are disbursed annually from the escrow account.;Los impuestos sobre la propiedad y el seguro de vivienda se desembolsan anualmente desde la cuenta de custodia.
2;Amortization;Amortización;Financial;N.;The process of gradually paying off a debt through regular scheduled principal and interest payments.;Review the loan amortization schedule to see how monthly payments reduce principal balance.;Revise el cronograma de amortización del préstamo para ver cómo los pagos mensuales reducen el saldo principal.
3;Compound Interest;Interés compuesto;Financial;N. PHRASE;Interest calculated on initial principal and accumulated interest of prior periods.;Retirement savings grow exponentially through annual compound interest.;Los ahorros para la jubilación crecen exponencialmente a través del interés compuesto anual.
4;Overdraft Fee;Cargo por sobregiro;Financial;N. PHRASE;A bank penalty fee charged when a transaction exceeds available account balance.;The checking account incurred a $35 overdraft fee after the recurring debit.;La cuenta de cheques incurrió en un cargo por sobregiro de $35 tras el débito recurrente.`;
  }

  if (domain === "Social") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Food Stamps (SNAP);Programa de Asistencia Nutricional Suplementaria (SNAP / Cupones);Social;N. PHRASE;Federal nutrition assistance program providing electronic benefits to purchase food.;The caseworker assisted the family in recertifying their monthly SNAP benefits.;El trabajador social ayudó a la familia a renovar sus beneficios mensuales de SNAP.
2;Section 8 Housing;Vivienda de Sección 8 / Vale de elección de vivienda;Social;N. PHRASE;Federal rental assistance program subsidizing housing costs for qualifying low-income tenants.;The housing authority approved a two-bedroom Section 8 housing voucher.;La autoridad de vivienda aprobó un vale de subsidio habitacional de Sección 8 para dos habitaciones.
3;Medicaid Redetermination;Redeterminación de elegibilidad de Medicaid;Social;N. PHRASE;Periodic review to confirm continued qualification for state healthcare assistance.;Complete the Medicaid redetermination packet before the deadline to prevent coverage lapse.;Complete el paquete de redeterminación de Medicaid antes del plazo para evitar la interrupción de cobertura.
4;Temporary Custody;Custodia temporal de menores;Social;N. PHRASE;Court-authorized temporary care of a minor by a designated relative or guardian.;Child Protective Services placed the children in temporary custody with their grandmother.;Servicios de Protección Infantil colocó a los niños bajo custodia temporal con su abuela.`;
  }

  if (domain === "Technical") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Fiber Optic Cable;Cable de fibra óptica;Technical;N. PHRASE;Transmission cable containing glass or plastic filaments that transmit data pulses of light.;The telecom technician spliced the damaged fiber optic cable in the manhole.;El técnico de telecomunicaciones empalmó el cable de fibra óptica dañado en la arqueta.
2;Circuit Breaker;Interruptor termomagnético / Disyuntor eléctrico;Technical;N. PHRASE;Automatic electrical safety switch that interrupts current flow to prevent overload or fire.;The main circuit breaker tripped due to an overloaded branch circuit in the workshop.;El disyuntor principal se disparó debido a un circuito derivado sobrecargado en el taller.
3;Bandwidth;Ancho de banda;Technical;N.;The maximum data transfer capacity of a network or internet connection over a given period.;Upgrading broadband infrastructure quadrupled the building's available bandwidth.;La modernización de la infraestructura de banda ancha cuadriplicó el ancho de banda del edificio.
4;Calibration;Calibración;Technical;N.;Comparison of measurement values delivered by a device under test with those of a standard of known accuracy.;The lab technician completed quarterly calibration of the industrial torque sensors.;El técnico de laboratorio completó la calibración trimestral de los sensores de torsión industrial.`;
  }

  if (domain === "General") {
    return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Power of Attorney;Poder notarial / Carta poder otorgada;General;N. PHRASE;Legal authorization allowing a designated individual to act on behalf of another person.;She executed a durable power of attorney naming her brother as attorney-in-fact.;Ella formalizó un poder notarial duradero nombrando a su hermano como apoderado.
2;Notarized Signature;Firma notarizada / Firma legalizada ante notario;General;N. PHRASE;A signature verified and sealed by a certified notary public to prevent fraud.;The bank requires a notarized signature on the affidavit before processing the wire transfer.;El banco requiere una firma notarizada en la declaración jurada antes de procesar la transferencia.
3;Proof of Residency;Comprobante de domicilio / Prueba de residencia;General;N. PHRASE;Official documentation (utility bill, lease) verifying an individual's physical residence.;Please provide two recent utility bills as proof of residency for the application.;Por favor proporcione dos facturas recientes de servicios públicos como comprobante de domicilio.
4;Certified Copy;Copia certificada / Copia legalizada;General;N. PHRASE;An official reproduction of a document certified as an exact and true reproduction of the original.;Order a certified copy of the birth certificate from the vital statistics office.;Solicite una copia certificada del acta de nacimiento en la oficina del registro civil.`;
  }

  // Master template containing representative entries across all 10 domains
  return `#;Term (ENG);Term (SPA);Domain;POS;Definition;Example (ENG);Example (SPA)
1;Claims Adjuster;Ajustador de siniestros / Perito de seguros;Insurance;N. PHRASE;Investigates insurance claims to determine liability, policy coverage, and payouts.;The claims adjuster assessed storm damage to the property.;El perito de siniestros evaluó los daños de la tormenta en la propiedad.
2;911 Dispatcher;Despachador del 911 / Operador de emergencias;Emergency;N. PHRASE;Telecommunicator who triages emergency calls and coordinates police, fire, or EMS units.;The 911 dispatcher stayed on the line to guide CPR.;El despachador del 911 se mantuvo en la línea para guiar la RCP.
3;Booking;Fichaje policial / Ingreso al centro de detención;Law Enforcement;N.;Administrative intake of an arrestee including mugshot, fingerprinting, and property inventory.;Booking was completed before transfer to the county detention facility.;El fichaje policial se completó antes del traslado al centro de detención del condado.
4;Boarding Pass;Tarjeta de embarque;Aviation;N. PHRASE;Pass permitting passengers to clear airport security and board an aircraft.;Display your mobile boarding pass at the gate scanner.;Muestre su tarjeta de embarque móvil en el escáner de la puerta.
5;Arraignment;Lectura formal de cargos;Legal;N.;Initial court hearing where formal charges are presented to the defendant.;The defendant pled not guilty at the arraignment.;El acusado se declaró no culpable en la lectura de cargos.
6;Myocardial Infarction;Infarto agudo de miocardio;Medical;N. PHRASE;Heart attack caused by acute ischemia and tissue necrosis in cardiac muscle.;The patient presented with signs of acute myocardial infarction.;El paciente presentó signos de infarto agudo de miocardio.
7;Escrow Account;Cuenta de depósito en garantía / Plica;Financial;N. PHRASE;A separate holding account where funds are deposited until contractual conditions are fulfilled.;Property taxes are held in the escrow account.;Los impuestos sobre bienes inmuebles se mantienen en la cuenta de custodia.
8;Food Stamps (SNAP);Cupones de alimentos (SNAP);Social;N. PHRASE;Government nutrition assistance program for qualifying low-income households.;The caseworker helped submit the SNAP renewal application.;El trabajador social ayudó a presentar la solicitud de renovación de SNAP.
9;Fiber Optic Cable;Cable de fibra óptica;Technical;N. PHRASE;Network transmission medium that carries data pulses of light using glass strands.;High-speed broadband requires fiber optic infrastructure.;La banda ancha de alta velocidad requiere infraestructura de fibra óptica.
10;Power of Attorney;Poder notarial / Carta poder;General;N. PHRASE;Legal authorization allowing a designated individual to act on someone else's behalf.;She granted power of attorney to her legal representative.;Ella otorgó un poder notarial a su representante legal.`;
}
