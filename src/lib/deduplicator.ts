import { ContextualDefinition, DomainType, Term } from "../types";
import { sanitizeTerm, sanitizeText } from "./sanitizer";

export interface DeduplicateOptions {
  mergeCrossDomain?: boolean;
  mergeNearVariants?: boolean;
}

export interface DuplicateGroupPreview {
  key: string;
  primaryTerm: Term;
  duplicates: Term[];
  mergedTerm: Term;
  domainsMerged: DomainType[];
  variantsCount: number;
}

export interface DeduplicateResult {
  terms: Term[];
  originalCount: number;
  uniqueCount: number;
  removedCount: number;
  mergedGroupsCount: number;
  crossDomainMergedCount: number;
  previews: DuplicateGroupPreview[];
  idRemap: Record<string, string>;
}

const NON_PLURAL_WORDS = new Set([
  "news",
  "ethics",
  "series",
  "species",
  "status",
  "corpus",
  "habeas",
  "alias",
  "bias",
  "gas",
  "bus",
  "lens",
  "iris",
  "pelvis",
  "sinus",
  "uterus",
  "fetus",
  "mucus",
  "pus",
  "stress",
  "process",
  "access",
  "excess",
  "loss",
  "gross",
  "cross",
  "witness",
  "duress",
  "illness",
  "wellness",
  "homeless",
  "wireless",
  "reckless",
  "harmless",
  "careless",
  "business",
  "fairness",
  "fitness",
  "earnings",
  "savings",
  "damages",
  "proceedings",
  "goods",
  "customs",
  "premises",
  "scissors",
  "shorts",
  "glasses",
  "stairs",
  "means",
  "works",
]);

/**
 * Splits a string by delimiters while respecting parentheses so notes like
 * "Liquidador (Argentina, Chile)" are never broken in the middle.
 */
export function splitRespectingParens(input: string, delimiters: string[] = ["/", ";", "|", ","]): string[] {
  if (!input || !input.trim()) return [];
  const parts: string[] = [];
  let current = "";
  let depth = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "(" || ch === "[" || ch === "{") {
      depth++;
      current += ch;
    } else if ((ch === ")" || ch === "]" || ch === "}") && depth > 0) {
      depth--;
      current += ch;
    } else if (depth === 0 && delimiters.includes(ch)) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = "";
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

/**
 * Strips accents/diacritics and normalizes text for reliable comparison.
 */
export function normalizeForComparison(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[’'`"]/g, "'")
    .replace(/[-–—_]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[.,;:!?()\s]+|[.,;:!?()\s]+$/g, "")
    .trim();
}

/**
 * Counts Spanish diacritics so accented forms win over unaccented duplicates
 * (e.g. "citación" beats "citacion").
 */
function diacriticScore(text: string): number {
  const matches = (text || "").match(/[áéíóúüñÁÉÍÓÚÜÑ]/g);
  return matches ? matches.length : 0;
}

/**
 * Builds canonical matching key for an English headword.
 */
export function buildCanonicalEnglishKey(
  termEng: string,
  options: { stripParens?: boolean; stripLeadingTo?: boolean; singularize?: boolean } = {}
): string {
  let working = (termEng || "").trim();

  if (options.stripParens) {
    // Strip trailing or inline parenthetical acronyms/clarifiers when base remains meaningful
    const withoutParens = working.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (withoutParens.length >= 3) {
      working = withoutParens;
    }
  }

  let norm = normalizeForComparison(working);

  if (options.stripLeadingTo && norm.startsWith("to ")) {
    const rest = norm.slice(3).trim();
    if (rest.length >= 3) {
      norm = rest;
    }
  }

  if (options.singularize) {
    const words = norm.split(" ");
    const last = words[words.length - 1] || "";
    if (
      last.length > 4 &&
      !NON_PLURAL_WORDS.has(last) &&
      !last.endsWith("ss") &&
      !last.endsWith("us") &&
      !last.endsWith("is") &&
      !last.endsWith("ics")
    ) {
      if (last.endsWith("ies") && last.length > 5) {
        words[words.length - 1] = last.slice(0, -3) + "y";
      } else if (last.endsWith("s")) {
        words[words.length - 1] = last.slice(0, -1);
      }
      norm = words.join(" ");
    }
  }

  return norm;
}

/**
 * Deduplicates a list of string variants case- and accent-insensitively,
 * always keeping the cleanest accented/capitalized representation.
 */
function mergeUniqueVariants(candidates: string[]): string[] {
  const byNorm = new Map<string, string>();

  for (const raw of candidates) {
    const cleaned = sanitizeText(raw).replace(/\s+/g, " ").trim();
    if (!cleaned) continue;
    const norm = normalizeForComparison(cleaned);
    if (!norm) continue;

    const existing = byNorm.get(norm);
    if (!existing) {
      byNorm.set(norm, cleaned);
    } else {
      const existingAccents = diacriticScore(existing);
      const newAccents = diacriticScore(cleaned);
      // Prefer more Spanish accents, or proper capitalization over all-lowercase
      if (
        newAccents > existingAccents ||
        (newAccents === existingAccents &&
          existing === existing.toLowerCase() &&
          cleaned !== cleaned.toLowerCase())
      ) {
        byNorm.set(norm, cleaned);
      }
    }
  }

  return Array.from(byNorm.values());
}

/**
 * Ranks POS specificity so specific tags (V. PHRASE, N. PHRASE, ADJ., V.) win over generic "N.".
 */
function rankPosSpecificity(pos: string): number {
  const upper = (pos || "").toUpperCase().trim();
  if (!upper) return 0;
  if (upper === "N.") return 1;
  if (["V.", "ADJ.", "ADV.", "PREP.", "CONJ.", "PRON.", "INTERJ."].includes(upper)) return 3;
  if (upper.includes("PHRASE") || upper === "IDIOM" || upper.includes("LOC.")) return 4;
  return 2;
}

/**
 * Chooses the best primary term record from a duplicate group.
 */
function pickPrimaryTerm(group: Term[]): Term {
  return [...group].sort((a, b) => {
    const aMaster = a.id.startsWith("csv-") || a.glossaryId === "imported-csv" ? 0 : 1;
    const bMaster = b.id.startsWith("csv-") || b.glossaryId === "imported-csv" ? 0 : 1;
    if (aMaster !== bMaster) return bMaster - aMaster;

    const aCtx = a.contextualDefinitions?.length || 0;
    const bCtx = b.contextualDefinitions?.length || 0;
    if (aCtx !== bCtx) return bCtx - aCtx;

    const aScore =
      (a.definition?.length || 0) +
      (a.contextSentenceEng?.length || 0) +
      (a.contextSentenceSpa?.length || 0) +
      (a.culturalNotes?.length || 0) +
      diacriticScore(a.termSpa) * 20;
    const bScore =
      (b.definition?.length || 0) +
      (b.contextSentenceEng?.length || 0) +
      (b.contextSentenceSpa?.length || 0) +
      (b.culturalNotes?.length || 0) +
      diacriticScore(b.termSpa) * 20;

    return bScore - aScore;
  })[0];
}

/**
 * Merges a group of duplicate Term objects into one consolidated Term
 * preserving every English/Spanish/regional variant and domain sense.
 */
function mergeGroupIntoSingleTerm(group: Term[]): {
  merged: Term;
  domainsMerged: DomainType[];
  variantsCount: number;
} {
  if (group.length === 1) {
    const clean = sanitizeTerm(group[0]);
    return {
      merged: clean,
      domainsMerged: [clean.domain],
      variantsCount: 1,
    };
  }

  const sanitizedGroup = group.map((item) => sanitizeTerm(item));
  const primary = pickPrimaryTerm(sanitizedGroup);

  // 1. Collect all English headword variants
  const engCandidates: string[] = [];
  for (const item of sanitizedGroup) {
    engCandidates.push(item.termEng);
    if (item.altEng) {
      engCandidates.push(...splitRespectingParens(item.altEng, [",", ";", "|"]));
    }
  }
  const uniqueEng = mergeUniqueVariants(engCandidates);
  const canonicalTermEng = uniqueEng[0] || primary.termEng;
  const primaryEngNorm = normalizeForComparison(canonicalTermEng);

  // Also include individual slash sub-variants if distinct from primary
  const engSlashParts = splitRespectingParens(canonicalTermEng, ["/"]).map((p) =>
    normalizeForComparison(p)
  );
  const altEngList = uniqueEng.filter((v) => {
    const norm = normalizeForComparison(v);
    return norm !== primaryEngNorm && !engSlashParts.includes(norm);
  });

  // 2. Collect all Spanish translations & variants
  const spaPrimaryParts = splitRespectingParens(primary.termSpa, ["/", ";", "|"]);
  const allSpaCandidates: string[] = [...spaPrimaryParts];

  for (const item of sanitizedGroup) {
    allSpaCandidates.push(...splitRespectingParens(item.termSpa, ["/", ";", "|"]));
    if (item.altSpa) {
      allSpaCandidates.push(...splitRespectingParens(item.altSpa, ["/", ";", "|", ","]));
    }
  }

  const uniqueSpa = mergeUniqueVariants(allSpaCandidates);

  // Keep primary Spanish translation clean (1–2 main forms), upgrading accents if a duplicate had accents
  const primarySpaSliceCount = Math.min(Math.max(1, spaPrimaryParts.length), 2);
  const mainSpaParts = uniqueSpa.slice(0, primarySpaSliceCount);
  const resolvedTermSpa = mainSpaParts.join(" / ") || primary.termSpa;

  const mainSpaNorms = new Set(mainSpaParts.map((p) => normalizeForComparison(p)));
  const altSpaList = uniqueSpa.filter((v) => !mainSpaNorms.has(normalizeForComparison(v)));

  // 3. Build / Merge Contextual Definitions if multiple domains exist
  const domainMap = new Map<
    DomainType,
    {
      termEngs: string[];
      termSpas: string[];
      definitions: string[];
      ctxEngs: string[];
      ctxSpas: string[];
      notes: string[];
    }
  >();

  const addDomainEntry = (
    domain: DomainType,
    tEng: string,
    tSpa: string,
    def?: string,
    ctxEng?: string,
    ctxSpa?: string,
    note?: string
  ) => {
    const existing = domainMap.get(domain) || {
      termEngs: [],
      termSpas: [],
      definitions: [],
      ctxEngs: [],
      ctxSpas: [],
      notes: [],
    };
    if (tEng) existing.termEngs.push(tEng);
    if (tSpa) existing.termSpas.push(...splitRespectingParens(tSpa, ["/", ";", "|"]));
    if (def && def.trim()) existing.definitions.push(def.trim());
    if (ctxEng && ctxEng.trim()) existing.ctxEngs.push(ctxEng.trim());
    if (ctxSpa && ctxSpa.trim()) existing.ctxSpas.push(ctxSpa.trim());
    if (note && note.trim()) existing.notes.push(note.trim());
    domainMap.set(domain, existing);
  };

  for (const item of sanitizedGroup) {
    addDomainEntry(
      item.domain,
      item.termEng,
      item.termSpa,
      item.definition,
      item.contextSentenceEng,
      item.contextSentenceSpa,
      item.culturalNotes
    );
    if (item.altSpa && item.contextualDefinitions?.length === 0) {
      addDomainEntry(item.domain, item.termEng, item.altSpa);
    }
    if (item.contextualDefinitions) {
      for (const ctx of item.contextualDefinitions) {
        addDomainEntry(
          ctx.domain,
          ctx.termEng,
          ctx.termSpa,
          ctx.definition,
          ctx.contextSentenceEng,
          ctx.contextSentenceSpa,
          ctx.notes
        );
      }
    }
  }

  const domainsMerged = Array.from(domainMap.keys());
  let mergedContextualDefinitions: ContextualDefinition[] | undefined = primary.contextualDefinitions;

  if (domainsMerged.length > 1) {
    // Order primary domain first, then alphabetically
    const orderedDomains = [
      primary.domain,
      ...domainsMerged.filter((d) => d !== primary.domain).sort((a, b) => a.localeCompare(b)),
    ];

    mergedContextualDefinitions = orderedDomains.map((dom) => {
      const entry = domainMap.get(dom)!;
      const domEngs = mergeUniqueVariants(entry.termEngs);
      const domSpas = mergeUniqueVariants(entry.termSpas);
      const domDefs = mergeUniqueVariants(entry.definitions);
      const domCtxEng = mergeUniqueVariants(entry.ctxEngs);
      const domCtxSpa = mergeUniqueVariants(entry.ctxSpas);
      const domNotes = mergeUniqueVariants(entry.notes);

      return {
        domain: dom,
        termEng: domEngs[0] || canonicalTermEng,
        termSpa: domSpas.join(" / ") || resolvedTermSpa,
        definition: domDefs[0] || primary.definition || "",
        contextSentenceEng: domCtxEng[0],
        contextSentenceSpa: domCtxSpa[0],
        notes: domNotes.length > 0 ? domNotes.join(" | ") : undefined,
      };
    });
  }

  // 4. Merge Definitions (keep richest + any distinct supplemental meaning)
  const uniqueDefs = mergeUniqueVariants(
    sanitizedGroup.map((t) => t.definition || "").filter(Boolean)
  ).sort((a, b) => b.length - a.length);

  let mergedDefinition = uniqueDefs[0] || "";
  for (let i = 1; i < uniqueDefs.length; i++) {
    const candidate = uniqueDefs[i];
    const normExisting = normalizeForComparison(mergedDefinition);
    const normCand = normalizeForComparison(candidate);
    if (normCand && !normExisting.includes(normCand) && normCand.length > 12) {
      mergedDefinition += `\n• ${candidate}`;
    }
  }

  // 5. Merge Context Sentences
  const uniqueCtxEng = mergeUniqueVariants(
    sanitizedGroup.map((t) => t.contextSentenceEng || "").filter(Boolean)
  ).sort((a, b) => b.length - a.length);
  const uniqueCtxSpa = mergeUniqueVariants(
    sanitizedGroup.map((t) => t.contextSentenceSpa || "").filter(Boolean)
  ).sort((a, b) => b.length - a.length);

  // 6. Merge Cultural Notes & Warnings
  const uniqueNotes = mergeUniqueVariants(
    sanitizedGroup.map((t) => t.culturalNotes || "").filter(Boolean)
  );
  const uniqueWarnings = mergeUniqueVariants(
    sanitizedGroup.map((t) => t.warning || "").filter(Boolean)
  );

  // 7. Merge Tags (preserve clean tags + domain indicators if cross-domain)
  const tagSet = new Map<string, string>();
  for (const item of sanitizedGroup) {
    for (const tag of item.tags || []) {
      const cleanTag = tag.trim().toUpperCase();
      if (cleanTag && !tagSet.has(cleanTag)) {
        tagSet.set(cleanTag, cleanTag);
      }
    }
  }
  if (domainsMerged.length > 1) {
    for (const dom of domainsMerged) {
      const domTag = dom.toUpperCase();
      if (!tagSet.has(domTag)) tagSet.set(domTag, domTag);
    }
  }

  // 8. Pick most specific POS
  const bestPos =
    [...sanitizedGroup]
      .map((t) => t.pos)
      .filter(Boolean)
      .sort((a, b) => rankPosSpecificity(b) - rankPosSpecificity(a))[0] ||
    primary.pos ||
    "N.";

  // 9. Preserve Favorite / Quick Pin status
  const isFavorite = sanitizedGroup.some((t) => Boolean(t.isFavorite));
  const isQuickPinned = sanitizedGroup.some((t) => Boolean(t.isQuickPinned));

  const merged: Term = sanitizeTerm({
    ...primary,
    termEng: canonicalTermEng,
    altEng: altEngList.length > 0 ? altEngList.join(", ") : undefined,
    termSpa: resolvedTermSpa,
    altSpa: altSpaList.length > 0 ? altSpaList.join(" | ") : undefined,
    pos: bestPos,
    definition: mergedDefinition,
    contextSentenceEng: uniqueCtxEng[0] || undefined,
    contextSentenceSpa: uniqueCtxSpa[0] || undefined,
    culturalNotes: uniqueNotes.length > 0 ? uniqueNotes.join(" | ") : undefined,
    warning: uniqueWarnings.length > 0 ? uniqueWarnings.join(" | ") : undefined,
    tags: Array.from(tagSet.values()),
    isFavorite,
    isQuickPinned,
    contextualDefinitions: mergedContextualDefinitions,
  });

  return {
    merged,
    domainsMerged,
    variantsCount: uniqueSpa.length + altEngList.length,
  };
}

/**
 * Deduplicates an array of Terms, grouping duplicates and merging ALL variants
 * (English variants, Spanish translations, altSpa, definitions, examples, cultural notes,
 * tags, and multi-domain contextual definitions) into a single clean Term per concept.
 */
export function deduplicateAndMergeTerms(
  terms: Term[],
  options: DeduplicateOptions = {}
): DeduplicateResult {
  const { mergeCrossDomain = true, mergeNearVariants = true } = options;

  if (!terms || terms.length === 0) {
    return {
      terms: [],
      originalCount: 0,
      uniqueCount: 0,
      removedCount: 0,
      mergedGroupsCount: 0,
      crossDomainMergedCount: 0,
      previews: [],
      idRemap: {},
    };
  }

  // Union-Find clustering so transitive variant matches (e.g., "to waive", "waive", "Waive (Right)")
  // merge cleanly into a single group.
  const n = terms.length;
  const parent = Array.from({ length: n }, (_, i) => i);

  const find = (i: number): number => {
    let curr = i;
    while (parent[curr] !== curr) {
      parent[curr] = parent[parent[curr]];
      curr = parent[curr];
    }
    return curr;
  };

  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent[rb] = ra;
    }
  };

  // Map keys -> first index holding that key
  const keyToIndex = new Map<string, number>();

  const registerKey = (idx: number, rawKey: string) => {
    if (!rawKey) return;
    const scopedKey = mergeCrossDomain
      ? rawKey
      : `${rawKey}::${terms[idx].domain.toLowerCase()}`;

    const existingIdx = keyToIndex.get(scopedKey);
    if (existingIdx !== undefined) {
      union(existingIdx, idx);
    } else {
      keyToIndex.set(scopedKey, idx);
    }
  };

  for (let i = 0; i < n; i++) {
    const t = terms[i];
    // 1. Exact normalized + parenthetical-stripped + "to " stripped
    const strictKey = buildCanonicalEnglishKey(t.termEng, {
      stripParens: true,
      stripLeadingTo: true,
      singularize: false,
    });
    registerKey(i, strictKey);

    // 2. Also link exact raw normalized key (in case parens stripping collided or missed)
    const rawNorm = normalizeForComparison(t.termEng);
    if (rawNorm && rawNorm !== strictKey) {
      registerKey(i, rawNorm);
    }

    // 3. Near variants (singular/plural and altEng aliases)
    if (mergeNearVariants) {
      const singularKey = buildCanonicalEnglishKey(t.termEng, {
        stripParens: true,
        stripLeadingTo: true,
        singularize: true,
      });
      if (singularKey && singularKey.length >= 4 && singularKey !== strictKey) {
        registerKey(i, singularKey);
      }

      // Check slash-separated headwords (e.g. "Car / Automobile" matching "Car" ONLY when length >= 5)
      if (t.termEng.includes("/")) {
        const slashParts = splitRespectingParens(t.termEng, ["/"]);
        for (const sp of slashParts) {
          const spKey = buildCanonicalEnglishKey(sp, {
            stripParens: true,
            stripLeadingTo: true,
            singularize: false,
          });
          if (spKey.length >= 5) {
            registerKey(i, spKey);
          }
        }
      }
    }
  }

  // Group indices by root
  const groupsByRoot = new Map<number, Term[]>();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    const arr = groupsByRoot.get(root);
    if (arr) {
      arr.push(terms[i]);
    } else {
      groupsByRoot.set(root, [terms[i]]);
    }
  }

  const dedupedTerms: Term[] = [];
  const previews: DuplicateGroupPreview[] = [];
  const idRemap: Record<string, string> = {};
  let mergedGroupsCount = 0;
  let crossDomainMergedCount = 0;

  for (const group of groupsByRoot.values()) {
    const { merged, domainsMerged, variantsCount } = mergeGroupIntoSingleTerm(group);
    dedupedTerms.push(merged);

    for (const item of group) {
      idRemap[item.id] = merged.id;
    }

    if (group.length > 1) {
      mergedGroupsCount++;
      if (domainsMerged.length > 1) {
        crossDomainMergedCount++;
      }
      previews.push({
        key: normalizeForComparison(merged.termEng),
        primaryTerm: pickPrimaryTerm(group),
        duplicates: group,
        mergedTerm: merged,
        domainsMerged,
        variantsCount,
      });
    }
  }

  // Sort previews with largest duplicate groups first
  previews.sort((a, b) => b.duplicates.length - a.duplicates.length);

  return {
    terms: dedupedTerms,
    originalCount: n,
    uniqueCount: dedupedTerms.length,
    removedCount: n - dedupedTerms.length,
    mergedGroupsCount,
    crossDomainMergedCount,
    previews,
    idRemap,
  };
}
