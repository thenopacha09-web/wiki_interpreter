// Text and Character Sanitizer for Spanish & English Terminology
// Eliminates mojibake, UTF-8 / Windows-1252 mis-encodings, and Unicode replacement characters (\uFFFD)

const MOJIBAKE_MAP: [RegExp, string][] = [
  [/Ã¡/g, "á"],
  [/Ã©/g, "é"],
  [/Ã­/g, "í"],
  [/Ã³/g, "ó"],
  [/Ãº/g, "ú"],
  [/Ã±/g, "ñ"],
  [/Ã¼/g, "ü"],
  [/Ã /g, "Á"],
  [/Ã‰/g, "É"],
  [/Ã /g, "Í"],
  [/Ã“/g, "Ó"],
  [/Ãš/g, "Ú"],
  [/Ã‘/g, "Ñ"],
  [/Ãœ/g, "Ü"],
  [/Â¿/g, "¿"],
  [/Â¡/g, "¡"],
  [/â€œ/g, '"'],
  [/â€ /g, '"'],
  [/â€˜/g, "'"],
  [/â€™/g, "'"],
  [/â€“/g, "–"],
  [/â€”/g, "—"],
  [/â€¦/g, "..."],
  [/Â·/g, "·"],
  [/Â/g, ""],
];

// Contextual Spanish accent restorations for common legal, clinical, and administrative terms
const SPANISH_ACCENT_RESTORES: [RegExp, string][] = [
  [/\bgarant[ \uFFFD\?]+a\b/gi, "garantía"],
  [/\bgarant[ \uFFFD\?]+as\b/gi, "garantías"],
  [/\bpresunci[ \uFFFD\?]+n\b/gi, "presunción"],
  [/\badjudicaci[ \uFFFD\?]+n\b/gi, "adjudicación"],
  [/\bdeclaraci[ \uFFFD\?]+n\b/gi, "declaración"],
  [/\binstrucci[ \uFFFD\?]+n\b/gi, "instrucción"],
  [/\bacusaci[ \uFFFD\?]+n\b/gi, "acusación"],
  [/\bcitaci[ \uFFFD\?]+n\b/gi, "citación"],
  [/\bpetici[ \uFFFD\?]+n\b/gi, "petición"],
  [/\bresoluci[ \uFFFD\?]+n\b/gi, "resolución"],
  [/\bacci[ \uFFFD\?]+n\b/gi, "acción"],
  [/\bobligaci[ \uFFFD\?]+n\b/gi, "obligación"],
  [/\bapelaci[ \uFFFD\?]+n\b/gi, "apelación"],
  [/\bdisposici[ \uFFFD\?]+n\b/gi, "disposición"],
  [/\bnotificaci[ \uFFFD\?]+n\b/gi, "notificación"],
  [/\bsituaci[ \uFFFD\?]+n\b/gi, "situación"],
  [/\bcondici[ \uFFFD\?]+n\b/gi, "condición"],
  [/\bfunci[ \uFFFD\?]+n\b/gi, "función"],
  [/\bsecci[ \uFFFD\?]+n\b/gi, "sección"],
  [/\badministraci[ \uFFFD\?]+n\b/gi, "administración"],
  [/\binformaci[ \uFFFD\?]+n\b/gi, "información"],
  [/\bdirecci[ \uFFFD\?]+n\b/gi, "dirección"],
  [/\bclasificaci[ \uFFFD\?]+n\b/gi, "clasificación"],
  [/\bevaluaci[ \uFFFD\?]+n\b/gi, "evaluación"],
  [/\basociaci[ \uFFFD\?]+n\b/gi, "asociación"],
  [/\bdistribuci[ \uFFFD\?]+n\b/gi, "distribución"],
  [/\batenci[ \uFFFD\?]+n\b/gi, "atención"],
  [/\bprotecci[ \uFFFD\?]+n\b/gi, "protección"],
  [/\bsancci[ \uFFFD\?]+n\b/gi, "sanción"],
  [/\bejecuci[ \uFFFD\?]+n\b/gi, "ejecución"],
  [/\bexcepci[ \uFFFD\?]+n\b/gi, "excepción"],
  [/\binterposici[ \uFFFD\?]+n\b/gi, "interposición"],
  [/\brevisi[ \uFFFD\?]+n\b/gi, "revisión"],
  [/\bprisi[ \uFFFD\?]+n\b/gi, "prisión"],
  [/\bremisi[ \uFFFD\?]+n\b/gi, "remisión"],
  [/\badmisi[ \uFFFD\?]+n\b/gi, "admisión"],
  [/\bsuspensi[ \uFFFD\?]+n\b/gi, "suspensión"],
  [/\bconcesi[ \uFFFD\?]+n\b/gi, "concesión"],
  [/\btraducci[ \uFFFD\?]+n\b/gi, "traducción"],
  [/\binterpretaci[ \uFFFD\?]+n\b/gi, "interpretación"],
  [/\bcomprensi[ \uFFFD\?]+n\b/gi, "comprensión"],
  [/\bextradici[ \uFFFD\?]+n\b/gi, "extradición"],
  [/\bjurisdicci[ \uFFFD\?]+n\b/gi, "jurisdicción"],
  [/\bratificaci[ \uFFFD\?]+n\b/gi, "ratificación"],
  [/\btransacci[ \uFFFD\?]+n\b/gi, "transacción"],
  [/\bcauci[ \uFFFD\?]+n\b/gi, "caución"],
  [/\bcomisi[ \uFFFD\?]+n\b/gi, "comisión"],
  [/\bdivisi[ \uFFFD\?]+n\b/gi, "división"],
  [/\bprofesi[ \uFFFD\?]+n\b/gi, "profesión"],
  [/\bversi[ \uFFFD\?]+n\b/gi, "versión"],
  [/\bdiscusi[ \uFFFD\?]+n\b/gi, "discusión"],
  [/\bconclusi[ \uFFFD\?]+n\b/gi, "conclusión"],
  [/\bexclusi[ \uFFFD\?]+n\b/gi, "exclusión"],
  [/\binclusi[ \uFFFD\?]+n\b/gi, "inclusión"],
  [/\breclusi[ \uFFFD\?]+n\b/gi, "reclusión"],
  [/\bopini[ \uFFFD\?]+n\b/gi, "opinión"],
  [/\buni[ \uFFFD\?]+n\b/gi, "unión"],
  [/\breuni[ \uFFFD\?]+n\b/gi, "reunión"],
  [/\belecci[ \uFFFD\?]+n\b/gi, "elección"],
  [/\blecci[ \uFFFD\?]+n\b/gi, "lección"],
  [/\breacci[ \uFFFD\?]+n\b/gi, "reacción"],
  [/\bfracci[ \uFFFD\?]+n\b/gi, "fracción"],
  [/\bintenci[ \uFFFD\?]+n\b/gi, "intención"],
  [/\bposici[ \uFFFD\?]+n\b/gi, "posición"],
  [/\bpetici[ \uFFFD\?]+n\b/gi, "petición"],
  [/\badquisici[ \uFFFD\?]+n\b/gi, "adquisición"],
  [/\bdisposici[ \uFFFD\?]+n\b/gi, "disposición"],
  [/\bv[ \uFFFD\?]+ctima\b/gi, "víctima"],
  [/\bv[ \uFFFD\?]+ctimas\b/gi, "víctimas"],
  [/\bc[ \uFFFD\?]+digo\b/gi, "código"],
  [/\bc[ \uFFFD\?]+digos\b/gi, "códigos"],
  [/\bart[ \uFFFD\?]+culo\b/gi, "artículo"],
  [/\bart[ \uFFFD\?]+culos\b/gi, "artículos"],
  [/\bt[ \uFFFD\?]+rmino\b/gi, "término"],
  [/\bt[ \uFFFD\?]+rminos\b/gi, "términos"],
  [/\bp[ \uFFFD\?]+rdida\b/gi, "pérdida"],
  [/\bp[ \uFFFD\?]+rdidas\b/gi, "pérdidas"],
  [/\bm[ \uFFFD\?]+dico\b/gi, "médico"],
  [/\bm[ \uFFFD\?]+dicos\b/gi, "médicos"],
  [/\bm[ \uFFFD\?]+dica\b/gi, "médica"],
  [/\bm[ \uFFFD\?]+dicas\b/gi, "médicas"],
  [/\bjur[ \uFFFD\?]+dico\b/gi, "jurídico"],
  [/\bjur[ \uFFFD\?]+dicos\b/gi, "jurídicos"],
  [/\bjur[ \uFFFD\?]+dica\b/gi, "jurídica"],
  [/\bjur[ \uFFFD\?]+dicas\b/gi, "jurídicas"],
  [/\bcl[ \uFFFD\?]+nico\b/gi, "clínico"],
  [/\bcl[ \uFFFD\?]+nicos\b/gi, "clínicos"],
  [/\bcl[ \uFFFD\?]+nica\b/gi, "clínica"],
  [/\bcl[ \uFFFD\?]+nicas\b/gi, "clínicas"],
  [/\bt[ \uFFFD\?]+cnico\b/gi, "técnico"],
  [/\bt[ \uFFFD\?]+cnicos\b/gi, "técnicos"],
  [/\bt[ \uFFFD\?]+cnica\b/gi, "técnica"],
  [/\bt[ \uFFFD\?]+cnicas\b/gi, "técnicas"],
  [/\bb[ \uFFFD\?]+sico\b/gi, "básico"],
  [/\bb[ \uFFFD\?]+sicos\b/gi, "básicos"],
  [/\bb[ \uFFFD\?]+sica\b/gi, "básica"],
  [/\bb[ \uFFFD\?]+sicas\b/gi, "básicas"],
  [/\bcl[ \uFFFD\?]+usula\b/gi, "cláusula"],
  [/\bcl[ \uFFFD\?]+usulas\b/gi, "cláusulas"],
  [/\bespa[ \uFFFD\?]+ol\b/gi, "español"],
  [/\bespa[ \uFFFD\?]+ola\b/gi, "española"],
  [/\ba[ \uFFFD\?]+o\b/gi, "año"],
  [/\ba[ \uFFFD\?]+os\b/gi, "años"],
  [/\bd[ \uFFFD\?]+a\b/gi, "día"],
  [/\bd[ \uFFFD\?]+as\b/gi, "días"],
  [/\bgu[ \uFFFD\?]+a\b/gi, "guía"],
  [/\bgu[ \uFFFD\?]+as\b/gi, "guías"],
  [/\bper[ \uFFFD\?]+odo\b/gi, "período"],
  [/\bper[ \uFFFD\?]+odos\b/gi, "períodos"],
  [/\bp[ \uFFFD\?]+blica\b/gi, "pública"],
  [/\bp[ \uFFFD\?]+blico\b/gi, "público"],
  [/\bp[ \uFFFD\?]+blicos\b/gi, "públicos"],
  [/\bp[ \uFFFD\?]+blicas\b/gi, "públicas"],
  [/\br[ \uFFFD\?]+gimen\b/gi, "régimen"],
  [/\br[ \uFFFD\?]+gimenes\b/gi, "regímenes"],
  [/\bl[ \uFFFD\?]+mite\b/gi, "límite"],
  [/\bl[ \uFFFD\?]+mites\b/gi, "límites"],
  [/\bl[ \uFFFD\?]+nea\b/gi, "línea"],
  [/\bl[ \uFFFD\?]+neas\b/gi, "líneas"],
  [/\bpr[ \uFFFD\?]+ctica\b/gi, "práctica"],
  [/\bpr[ \uFFFD\?]+cticas\b/gi, "prácticas"],
  [/\bcar[ \uFFFD\?]+cter\b/gi, "carácter"],
  [/\btambi[ \uFFFD\?]+n\b/gi, "también"],
  [/\bdespu[ \uFFFD\?]+s\b/gi, "después"],
  [/\bdem[ \uFFFD\?]+s\b/gi, "demás"],
  [/\binter[ \uFFFD\?]+s\b/gi, "interés"],
  [/\binter[ \uFFFD\?]+ses\b/gi, "intereses"],
  [/\bcompa[ \uFFFD\?]+[ií]a\b/gi, "compañía"],
  [/\bcompa[ \uFFFD\?]+[ií]as\b/gi, "compañías"],
  [/\bpol[ \uFFFD\?]+tica\b/gi, "política"],
  [/\bpol[ \uFFFD\?]+ticas\b/gi, "políticas"],
  [/\bpol[ \uFFFD\?]+tico\b/gi, "político"],
  [/\bpol[ \uFFFD\?]+ticos\b/gi, "políticos"],
  [/\bm[ \uFFFD\?]+nimo\b/gi, "mínimo"],
  [/\bm[ \uFFFD\?]+nimos\b/gi, "mínimos"],
  [/\bm[ \uFFFD\?]+nima\b/gi, "mínima"],
  [/\bm[ \uFFFD\?]+nimas\b/gi, "mínimas"],
  [/\bm[ \uFFFD\?]+ximo\b/gi, "máximo"],
  [/\bm[ \uFFFD\?]+ximos\b/gi, "máximos"],
  [/\bm[ \uFFFD\?]+xima\b/gi, "máxima"],
  [/\bm[ \uFFFD\?]+ximas\b/gi, "máximas"],
  [/\bsesi[ \uFFFD\?]+n\b/gi, "sesión"],
  [/\bsesi[ \uFFFD\?]+nes\b/gi, "sesiones"],
  [/\btr[ \uFFFD\?]+mite\b/gi, "trámite"],
  [/\btr[ \uFFFD\?]+mites\b/gi, "trámites"],
  [/\bv[ \uFFFD\?]+lido\b/gi, "válido"],
  [/\bv[ \uFFFD\?]+lida\b/gi, "válida"],
  [/\bv[ \uFFFD\?]+lidos\b/gi, "válidos"],
  [/\bv[ \uFFFD\?]+lidas\b/gi, "válidas"],
  // Generic pattern restorations for trailing -ción / -sión / -gía / -ría etc with broken spaces
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)ci[ \uFFFD\?]+n\b/gi, "$1ción"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)si[ \uFFFD\?]+n\b/gi, "$1sión"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)xi[ \uFFFD\?]+n\b/gi, "$1xión"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)g[ \uFFFD\?]+a\b/gi, "$1gía"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)g[ \uFFFD\?]+as\b/gi, "$1gías"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)r[ \uFFFD\?]+a\b/gi, "$1ría"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)r[ \uFFFD\?]+as\b/gi, "$1rías"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)t[ \uFFFD\?]+a\b/gi, "$1tía"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)m[ \uFFFD\?]+a\b/gi, "$1mía"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)d[ \uFFFD\?]+a\b/gi, "$1día"],
  [/\b([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)n[ \uFFFD\?]+a\b/gi, "$1nía"],
];

/**
 * Fixes broken mojibake encoding in text strings
 */
export function sanitizeText(text: string | undefined | null): string {
  if (!text) return "";
  let clean = String(text);

  for (const [regex, replacement] of MOJIBAKE_MAP) {
    clean = clean.replace(regex, replacement);
  }

  for (const [regex, replacement] of SPANISH_ACCENT_RESTORES) {
    clean = clean.replace(regex, replacement);
  }

  // Remove any remaining Unicode replacement characters without leaving broken words
  clean = clean.replace(/\uFFFD/g, "");

  return clean.trim();
}

/**
 * Recursively cleans all string fields of a Term object
 */
export function sanitizeTerm<T extends Record<string, any>>(term: T): T {
  if (!term || typeof term !== "object") return term;

  const result: any = Array.isArray(term) ? [] : {};
  for (const key of Object.keys(term)) {
    const val = term[key];
    if (typeof val === "string") {
      result[key] = sanitizeText(val);
    } else if (Array.isArray(val)) {
      result[key] = val.map((item) =>
        typeof item === "string" ? sanitizeText(item) : sanitizeTerm(item)
      );
    } else if (val && typeof val === "object") {
      result[key] = sanitizeTerm(val);
    } else {
      result[key] = val;
    }
  }
  return result as T;
}

/**
 * Decodes an ArrayBuffer from a CSV file trying UTF-8 first, and falling back to Windows-1252 / ISO-8859-1
 * to correctly handle accented characters from Excel exports without corrupting CSV structure.
 */
export function decodeCSVBuffer(buffer: ArrayBuffer): string {
  let decoded = "";
  try {
    const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
    decoded = utf8Decoder.decode(buffer);
  } catch {
    try {
      const winDecoder = new TextDecoder("windows-1252");
      decoded = winDecoder.decode(buffer);
    } catch {
      const isoDecoder = new TextDecoder("iso-8859-1");
      decoded = isoDecoder.decode(buffer);
    }
  }

  // Strip UTF-8 Byte Order Mark (BOM) if present at start of Excel export
  if (decoded.charCodeAt(0) === 0xfeff) {
    decoded = decoded.slice(1);
  }

  return decoded;
}
