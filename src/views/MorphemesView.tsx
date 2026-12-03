import React, { useState, useMemo } from "react";
import { MorphemeItem, AcronymItem, AppLanguage, UserRole } from "../types";
import { INITIAL_MORPHEMES, INITIAL_ACRONYMS } from "../data/morphemesData";

interface MorphemesViewProps {
  language: AppLanguage;
  userRole?: UserRole;
}

interface CompoundDeconstructed {
  word: string;
  wordSpa: string;
  prefix: string;
  root: string;
  suffix: string;
  meaningEn: string;
  meaningEs: string;
  domain: "Medical" | "Legal" | "General";
  isCustom?: boolean;
}

// Curated reference compounds with detailed etymology
const CURATED_COMPOUNDS: CompoundDeconstructed[] = [
  {
    word: "Cholecystolithiasis",
    wordSpa: "Colecistolitiasis",
    prefix: "",
    root: "cholecyst/o (vesícula biliar) + lith/o (cálculo / piedra)",
    suffix: "-iasis (presencia anormal / formación patológica)",
    meaningEn: "Presence of gallstones within the gallbladder, leading to biliary colic or cholecystitis.",
    meaningEs: "Presencia o formación de cálculos (piedras biliares) en el interior de la vesícula.",
    domain: "Medical",
  },
  {
    word: "Gastroenteritis",
    wordSpa: "Gastroenteritis",
    prefix: "",
    root: "gastr/o (estómago) + enter/o (intestino delgado)",
    suffix: "-itis (inflamación o infección)",
    meaningEn: "Inflammation of the mucous membranes of the stomach and intestine, often causing diarrhea and vomiting.",
    meaningEs: "Inflamación de la mucosa del estómago y los intestinos, usualmente con vómito y diarrea.",
    domain: "Medical",
  },
  {
    word: "Encephalopathy",
    wordSpa: "Encefalopatía",
    prefix: "",
    root: "encephal/o (cerebro / encéfalo)",
    suffix: "-pathy (enfermedad / trastorno funcional)",
    meaningEn: "Any diffuse disease or dysfunction of the brain affecting cognitive function or consciousness.",
    meaningEs: "Trastorno difuso que altera la estructura o funcionamiento global del encéfalo.",
    domain: "Medical",
  },
  {
    word: "Subpoena ad testificandum",
    wordSpa: "Citatorio judicial para testificar",
    prefix: "sub- (bajo / con apercibimiento de)",
    root: "poena (pena / sanción) + testis (testigo)",
    suffix: "-andum (obligación procesal formal)",
    meaningEn: "Writ compelling a witness under legal penalty to appear and testify in court.",
    meaningEs: "Orden judicial vinculante para comparecer a rendir testimonio bajo pena de desacato.",
    domain: "Legal",
  },
  {
    word: "Arteriosclerosis",
    wordSpa: "Arterioesclerosis",
    prefix: "",
    root: "arteri/o (arteria)",
    suffix: "-sclerosis (endurecimiento / pérdida de elasticidad)",
    meaningEn: "Thickening, hardening, and loss of elasticity of the arterial walls.",
    meaningEs: "Engrosamiento y endurecimiento progresivo de las paredes arteriales.",
    domain: "Medical",
  },
  {
    word: "Habeas Corpus",
    wordSpa: "Hábeas Corpus (Garantía de libertad física)",
    prefix: "",
    root: "habeas (tengas / exhibas) + corpus (el cuerpo del detenido)",
    suffix: "",
    meaningEn: "Constitutional writ requiring a detained person to be brought before a judge to determine legality of detention.",
    meaningEs: "Garantía constitucional ante detenciones ilegales o arbitrarias ante la autoridad judicial.",
    domain: "Legal",
  },
  {
    word: "Polymyalgia Rheumatica",
    wordSpa: "Polimialgia Reumática",
    prefix: "poly- (muchos / múltiples)",
    root: "my/o (músculo)",
    suffix: "-algia (dolor) + rheumatica (reumatismo)",
    meaningEn: "Inflammatory disorder causing widespread bilateral muscle pain and severe morning stiffness.",
    meaningEs: "Trastorno inflamatorio con dolor y rigidez en múltiples grupos musculares proximales.",
    domain: "Medical",
  },
  {
    word: "Hysterosalpingectomy",
    wordSpa: "Histerosalpingectomía",
    prefix: "",
    root: "hyster/o (útero) + salping/o (trompa de Falopio)",
    suffix: "-ectomy (extirpación quirúrgica)",
    meaningEn: "Surgical removal of the uterus and one or both fallopian tubes.",
    meaningEs: "Extirpación quirúrgica del útero y de las trompas de Falopio.",
    domain: "Medical",
  },
  {
    word: "Otorhinolaryngology",
    wordSpa: "Otorrinolaringología",
    prefix: "",
    root: "ot/o (oído) + rhin/o (nariz) + laryng/o (laringe)",
    suffix: "-logy (estudio / especialidad médica)",
    meaningEn: "Surgical specialty dealing with conditions of the ear, nose, throat, and related structures of the head and neck.",
    meaningEs: "Especialidad médico-quirúrgica dedicada al oído, fosas nasales, laringe y cuello.",
    domain: "Medical",
  },
  {
    word: "Nephrolithiasis",
    wordSpa: "Nefrolitiasis",
    prefix: "",
    root: "nephr/o (riñón) + lith/o (cálculo renal / piedra)",
    suffix: "-iasis (presencia patológica / afección)",
    meaningEn: "Presence or formation of calculi (kidney stones) in the renal pelvis or calyces.",
    meaningEs: "Formación o presencia de cálculos o piedras en los riñones o vías urinarias.",
    domain: "Medical",
  },
  {
    word: "Electrocardiogram",
    wordSpa: "Electrocardiograma",
    prefix: "electr/o (actividad eléctrica)",
    root: "cardi/o (corazón)",
    suffix: "-gram (trazado / registro gráfico)",
    meaningEn: "Visual recording of the electrical conduction impulses generated by the heart muscle during each cardiac cycle.",
    meaningEs: "Registro gráfico de la actividad eléctrica del corazón durante los ciclos cardíacos.",
    domain: "Medical",
  },
  {
    word: "Thoracentesis",
    wordSpa: "Toracocentesis",
    prefix: "",
    root: "thorac/o (tórax / cavidad pleural)",
    suffix: "-centesis (punción quirúrgica para aspirar líquido)",
    meaningEn: "Invasive procedure to remove fluid or air from the pleural space for diagnostic or therapeutic purposes.",
    meaningEs: "Punción quirúrgica en el tórax para evacuar líquido o aire acumulado en el espacio pleural.",
    domain: "Medical",
  },
];

// Affix dictionary for dynamic parser
const KNOWN_PREFIXES: Record<string, { en: string; es: string }> = {
  brady: { en: "slow / delayed", es: "lento / disminuido" },
  tachy: { en: "fast / rapid", es: "rápido / acelerado" },
  dys: { en: "difficult / painful / abnormal", es: "difícil / doloroso / defectuoso" },
  hyper: { en: "excessive / elevated", es: "excesivo / elevado" },
  hypo: { en: "deficient / below normal", es: "deficiente / por debajo de lo normal" },
  poly: { en: "many / multiple", es: "muchos / múltiples" },
  oligo: { en: "scanty / few", es: "escaso / poco" },
  sub: { en: "under / beneath", es: "debajo / inferior" },
  supra: { en: "above / superior", es: "encima / superior" },
  intra: { en: "within / inside", es: "dentro / en el interior" },
  inter: { en: "between / among", es: "entre / en medio" },
  peri: { en: "around / surrounding", es: "alrededor / circundante" },
  endo: { en: "inner / inside", es: "interno / dentro" },
  epi: { en: "upon / over", es: "sobre / superficial" },
  anti: { en: "against / opposing", es: "contra / opuesto" },
  pre: { en: "before / preceding", es: "antes de / previo" },
  post: { en: "after / following", es: "después de / posterior" },
  trans: { en: "across / through", es: "a través de" },
  electro: { en: "electrical activity", es: "actividad eléctrica" },
};

const KNOWN_ROOTS: Record<string, { en: string; es: string }> = {
  cardi: { en: "heart", es: "corazón" },
  cardio: { en: "heart", es: "corazón" },
  gastr: { en: "stomach", es: "estómago" },
  gastro: { en: "stomach", es: "estómago" },
  enter: { en: "intestine", es: "intestino" },
  entero: { en: "intestine", es: "intestino" },
  cholecyst: { en: "gallbladder", es: "vesícula biliar" },
  cholecysto: { en: "gallbladder", es: "vesícula biliar" },
  lith: { en: "stone / calculus", es: "cálculo / piedra" },
  litho: { en: "stone / calculus", es: "cálculo / piedra" },
  encephal: { en: "brain", es: "encéfalo / cerebro" },
  encephalo: { en: "brain", es: "encéfalo / cerebro" },
  hepat: { en: "liver", es: "hígado" },
  hepato: { en: "liver", es: "hígado" },
  nephr: { en: "kidney", es: "riñón" },
  nephro: { en: "kidney", es: "riñón" },
  ren: { en: "kidney", es: "riñón" },
  pulmon: { en: "lung", es: "pulmón" },
  pneum: { en: "lung / air", es: "pulmón / aire" },
  pneumo: { en: "lung / air", es: "pulmón / aire" },
  pneumon: { en: "lung", es: "pulmón" },
  thorac: { en: "chest / thorax", es: "tórax" },
  thoraco: { en: "chest / thorax", es: "tórax" },
  oste: { en: "bone", es: "hueso" },
  osteo: { en: "bone", es: "hueso" },
  arthr: { en: "joint", es: "articulación" },
  arthro: { en: "joint", es: "articulación" },
  my: { en: "muscle", es: "músculo" },
  myo: { en: "muscle", es: "músculo" },
  neur: { en: "nerve / nervous system", es: "nervio / sistema nervioso" },
  neuro: { en: "nerve / nervous system", es: "nervio / sistema nervioso" },
  derm: { en: "skin", es: "piel" },
  dermat: { en: "skin", es: "piel" },
  dermato: { en: "skin", es: "piel" },
  hyster: { en: "uterus", es: "útero" },
  hystero: { en: "uterus", es: "útero" },
  salping: { en: "fallopian tube", es: "trompa de Falopio" },
  salpingo: { en: "fallopian tube", es: "trompa de Falopio" },
  ot: { en: "ear", es: "oído" },
  oto: { en: "ear", es: "oído" },
  rhin: { en: "nose", es: "nariz" },
  rhino: { en: "nose", es: "nariz" },
  laryng: { en: "larynx / voice box", es: "laringe" },
  laryngo: { en: "larynx / voice box", es: "laringe" },
  col: { en: "colon / large intestine", es: "colon / intestino grueso" },
  colo: { en: "colon / large intestine", es: "colon / intestino grueso" },
  cyt: { en: "cell", es: "célula" },
  cyto: { en: "cell", es: "célula" },
  thromb: { en: "blood clot", es: "trombo / coágulo sanguíneo" },
  thrombo: { en: "blood clot", es: "trombo / coágulo sanguíneo" },
  arteri: { en: "artery", es: "arteria" },
  arterio: { en: "artery", es: "arteria" },
  glyc: { en: "sugar / glucose", es: "glucosa / azúcar" },
  poena: { en: "legal penalty / fine", es: "pena judicial / sanción" },
  testis: { en: "witness", es: "testigo" },
  habeas: { en: "you shall have / bring", es: "tengas / exhibas" },
  corpus: { en: "the physical body", es: "el cuerpo físico" },
  jur: { en: "law / right", es: "derecho / ley" },
  judic: { en: "judge / court decision", es: "juicio / decisión judicial" },
};

const KNOWN_SUFFIXES: Record<string, { en: string; es: string }> = {
  itis: { en: "inflammation / infection", es: "inflamación / infección" },
  ectomy: { en: "surgical excision / removal", es: "extirpación quirúrgica" },
  scopy: { en: "visual endoscopic inspection", es: "inspección visual o endoscópica" },
  ostomy: { en: "surgical creation of an artificial opening", es: "creación quirúrgica de un estoma" },
  otomy: { en: "surgical incision / cut into", es: "incisión quirúrgica" },
  plasty: { en: "surgical repair or reconstruction", es: "reparación o reconstrucción quirúrgica" },
  pathy: { en: "disease / disorder / abnormality", es: "enfermedad o trastorno funcional" },
  megaly: { en: "abnormal enlargement", es: "agrandamiento o aumento anormal" },
  algia: { en: "pain / aching", es: "dolor" },
  emia: { en: "blood condition / presence in blood", es: "afección o nivel en sangre" },
  uria: { en: "condition of urine / presence in urine", es: "afección en la orina" },
  iasis: { en: "abnormal condition / stone formation", es: "presencia o formación anómala" },
  sclerosis: { en: "abnormal hardening / loss of elasticity", es: "endurecimiento patológico" },
  stenosis: { en: "abnormal narrowing / constriction", es: "estrechamiento patológico" },
  malacia: { en: "abnormal softening", es: "reblandecimiento patológico" },
  oma: { en: "tumor / mass / neoplasm", es: "tumor / masa neoplásica" },
  plegia: { en: "paralysis", es: "parálisis" },
  pnea: { en: "breathing / respiration", es: "respiración" },
  phagia: { en: "eating / swallowing", es: "deglución / acción de tragar" },
  penia: { en: "deficiency / decreased count", es: "deficiencia o disminución en conteo" },
  centesis: { en: "surgical puncture to aspirate fluid", es: "punción quirúrgica para aspirar" },
  rrhea: { en: "flow / discharge", es: "flujo excesivo / secreción" },
  gram: { en: "record / tracing", es: "registro gráfico" },
  graphy: { en: "process of recording / imaging", es: "proceso o técnica de registro" },
  logy: { en: "study / medical science", es: "estudio o disciplina científica" },
  logist: { en: "specialist / practitioner", es: "especialista médico" },
};

// Dynamic morphological deconstruction function
function dynamicallyDeconstructWord(rawWord: string): CompoundDeconstructed {
  const clean = rawWord.trim().replace(/[-–—]/g, "");
  const lower = clean.toLowerCase();

  // Check exact curated database first
  const matchCurated = CURATED_COMPOUNDS.find(
    (c) => c.word.toLowerCase() === lower || c.wordSpa.toLowerCase() === lower
  );
  if (matchCurated) return matchCurated;

  // Also check if it exists in INITIAL_MORPHEMES examples
  for (const m of INITIAL_MORPHEMES) {
    for (const ex of m.examples || []) {
      if (
        ex.compoundWord.toLowerCase() === lower ||
        ex.compoundWordSpa.toLowerCase() === lower
      ) {
        return {
          word: ex.compoundWord,
          wordSpa: ex.compoundWordSpa,
          prefix: m.type === "prefix" ? `${m.morpheme} (${m.meaningSpa})` : "",
          root: m.type === "root" ? `${m.morpheme} (${m.meaningSpa})` : ex.breakdown,
          suffix: m.type === "suffix" ? `${m.morpheme} (${m.meaningSpa})` : "",
          meaningEn: ex.definitionEng,
          meaningEs: ex.definitionSpa,
          domain: m.domain as any,
        };
      }
    }
  }

  // Algorithmic breakdown
  let detectedPrefix = "";
  let detectedPrefixData: { en: string; es: string } | null = null;
  let remaining = lower;

  // 1. Detect prefix
  for (const [pref, data] of Object.entries(KNOWN_PREFIXES)) {
    if (remaining.startsWith(pref)) {
      detectedPrefix = pref + "-";
      detectedPrefixData = data;
      remaining = remaining.slice(pref.length);
      break;
    }
  }

  // 2. Detect suffix
  let detectedSuffix = "";
  let detectedSuffixData: { en: string; es: string } | null = null;
  for (const [suf, data] of Object.entries(KNOWN_SUFFIXES)) {
    if (remaining.endsWith(suf)) {
      detectedSuffix = "-" + suf;
      detectedSuffixData = data;
      remaining = remaining.slice(0, remaining.length - suf.length);
      break;
    }
  }

  // 3. Detect root(s) in the remainder
  const foundRoots: { root: string; data: { en: string; es: string } }[] = [];
  let rootSearch = remaining;
  while (rootSearch.length > 2) {
    let matched = false;
    // Try matching longest root first
    const sortedRoots = Object.entries(KNOWN_ROOTS).sort((a, b) => b[0].length - a[0].length);
    for (const [rootKey, data] of sortedRoots) {
      const idx = rootSearch.indexOf(rootKey);
      if (idx !== -1) {
        foundRoots.push({ root: rootKey, data });
        rootSearch = rootSearch.slice(idx + rootKey.length);
        matched = true;
        break;
      }
    }
    if (!matched) break;
  }

  const prefixStr = detectedPrefixData
    ? `${detectedPrefix} (${detectedPrefixData.es})`
    : "";
  const suffixStr = detectedSuffixData
    ? `${detectedSuffix} (${detectedSuffixData.es})`
    : "";
  const rootStr = foundRoots.length > 0
    ? foundRoots.map((r) => `${r.root}/o (${r.data.es})`).join(" + ")
    : remaining.length > 0
    ? `${remaining} (núcleo léxico)`
    : "";

  const capitalizedWord = rawWord.charAt(0).toUpperCase() + rawWord.slice(1);

  // Generate composite definition
  const enParts: string[] = [];
  const esParts: string[] = [];
  if (detectedSuffixData) {
    enParts.push(detectedSuffixData.en);
    esParts.push(detectedSuffixData.es);
  }
  if (foundRoots.length > 0) {
    enParts.push(`related to ${foundRoots.map((r) => r.data.en).join(" and ")}`);
    esParts.push(`referente a ${foundRoots.map((r) => r.data.es).join(" y ")}`);
  }
  if (detectedPrefixData) {
    enParts.push(`characterized by ${detectedPrefixData.en} progression`);
    esParts.push(`caracterizado por estado ${detectedPrefixData.es}`);
  }

  const meaningEn = enParts.length > 0
    ? enParts.join(", ") + "."
    : `Etymological analysis for "${capitalizedWord}".`;
  const meaningEs = esParts.length > 0
    ? esParts.join(", ") + "."
    : `Análisis etimológico estructurado para "${capitalizedWord}".`;

  return {
    word: capitalizedWord,
    wordSpa: capitalizedWord,
    prefix: prefixStr,
    root: rootStr,
    suffix: suffixStr,
    meaningEn,
    meaningEs,
    domain: "Medical",
    isCustom: true,
  };
}

export const MorphemesView: React.FC<MorphemesViewProps> = ({ language }) => {
  const [activeTab, setActiveTab] = useState<"all" | "prefix" | "root" | "suffix" | "acronym">("all");
  const [selectedDomain, setSelectedDomain] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [studioInputWord, setStudioInputWord] = useState<string>("Cholecystolithiasis");
  const [activeDeconstructed, setActiveDeconstructed] = useState<CompoundDeconstructed>(
    CURATED_COMPOUNDS[0]
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Handle selecting or submitting a word for real-time deconstruction
  const handleSelectWordToBreakdown = (word: string) => {
    setStudioInputWord(word);
    const result = dynamicallyDeconstructWord(word);
    setActiveDeconstructed(result);
  };

  const handleCustomStudioSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studioInputWord.trim()) return;
    const result = dynamicallyDeconstructWord(studioInputWord.trim());
    setActiveDeconstructed(result);
  };

  // Filtered Morphemes
  const filteredMorphemes = useMemo(() => {
    return INITIAL_MORPHEMES.filter((m) => {
      if (activeTab !== "all" && activeTab !== "acronym" && m.type !== activeTab) return false;
      if (activeTab === "acronym") return false;

      if (selectedDomain !== "all" && m.domain !== selectedDomain) return false;

      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;

      return (
        m.morpheme.toLowerCase().includes(q) ||
        m.meaningEng.toLowerCase().includes(q) ||
        m.meaningSpa.toLowerCase().includes(q) ||
        m.examples.some(
          (ex) =>
            ex.compoundWord.toLowerCase().includes(q) ||
            ex.compoundWordSpa.toLowerCase().includes(q) ||
            ex.definitionEng.toLowerCase().includes(q) ||
            ex.definitionSpa.toLowerCase().includes(q)
        )
      );
    });
  }, [activeTab, selectedDomain, searchQuery]);

  // Filtered Acronyms
  const filteredAcronyms = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "acronym") return [];

    return INITIAL_ACRONYMS.filter((a) => {
      if (selectedDomain !== "all") {
        if (selectedDomain === "Medical" && a.domain !== "Medical") return false;
        if (selectedDomain === "Legal" && a.domain !== "Legal") return false;
        if (selectedDomain === "Interpreting & RSI" && a.domain !== "Interpreting & RSI") return false;
      }

      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;

      return (
        a.acronym.toLowerCase().includes(q) ||
        a.expansionEng.toLowerCase().includes(q) ||
        a.expansionSpa.toLowerCase().includes(q) ||
        a.definitionEng.toLowerCase().includes(q) ||
        a.definitionSpa.toLowerCase().includes(q)
      );
    });
  }, [activeTab, selectedDomain, searchQuery]);

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 pb-20 gap-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-3xl border border-outline-variant/30 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 bg-secondary-container/30 text-secondary rounded-2xl border border-secondary-container/40">
            <span className="material-symbols-outlined text-[32px]">spellcheck</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                {language === "es" ? "REFERENCIA LINGÜÍSTICA Y ETIMOLOGÍA" : "LINGUISTICS & ETYMOLOGY REFERENCE"}
              </span>
              <span className="text-[10px] font-mono bg-secondary/10 text-secondary font-bold px-2 py-0.5 rounded-full">
                {language === "es" ? "Médico, Judicial y Siglas" : "Clinical, Legal & Acronyms"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-0.5">
              {language === "es" ? "Prefijos, Sufijos, Raíces y Siglas" : "Morphemes & Acronyms Reference"}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              {language === "es"
                ? "Herramienta de desglosamiento en tiempo real para cualquier término médico o procesal complejo, raíces grecolatinas y descifrado de siglas."
                : "Real-time affix decrypter and comprehensive reference for Greek and Latin roots, medical compound deconstruction, and judicial acronyms."}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Word Decrypter / Morpheme Deconstruction Studio */}
      <div className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col gap-3 border-b border-outline-variant/15 pb-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-primary/10 text-primary rounded-xl">
                <span className="material-symbols-outlined text-[20px]">architecture</span>
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-on-surface">
                  {language === "es" ? "Estudio de Desglose de Palabras Compuestas" : "Compound Word Breakdown Studio"}
                </h2>
                <p className="text-[11px] text-on-surface-variant">
                  {language === "es"
                    ? "Escriba cualquier término médico o jurídico complejo, o elija un ejemplo para analizar su ensamblaje etimológico:"
                    : "Type ANY complex medical or legal word, or select an example to deconstruct its morphological components:"}
                </p>
              </div>
            </div>
          </div>

          {/* Dynamic Interactive Input Field */}
          <form onSubmit={handleCustomStudioSubmit} className="flex flex-col sm:flex-row items-center gap-2 pt-1">
            <div className="relative flex-1 w-full">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2">
                edit_note
              </span>
              <input
                type="text"
                value={studioInputWord}
                onChange={(e) => setStudioInputWord(e.target.value)}
                placeholder={
                  language === "es"
                    ? "Escriba cualquier término (ej: Gastroenteritis, Cholecystectomy, Pneumothorax, Arteriosclerosis, etc.)..."
                    : "Enter any term to deconstruct (e.g. Gastroenteritis, Cholecystectomy, Pneumothorax, Arteriosclerosis, etc.)..."
                }
                className="w-full bg-surface-container border border-outline-variant/30 rounded-2xl pl-10 pr-4 py-2 text-xs sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary font-mono font-medium"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2 bg-primary text-on-primary rounded-2xl text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer shadow-xs whitespace-nowrap flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">build_circle</span>
              <span>{language === "es" ? "Desglosar Término" : "Deconstruct Term"}</span>
            </button>
          </form>

          {/* Preset / High-Yield Examples Carousel */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mr-1">
              {language === "es" ? "Ejemplos Destacados:" : "High-Yield Examples:"}
            </span>
            {CURATED_COMPOUNDS.map((preset) => (
              <button
                key={preset.word}
                type="button"
                onClick={() => handleSelectWordToBreakdown(preset.word)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeDeconstructed.word.toLowerCase() === preset.word.toLowerCase()
                    ? "bg-primary text-on-primary shadow-xs font-bold ring-2 ring-primary/30"
                    : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline-variant/20"
                }`}
              >
                {preset.word}
              </button>
            ))}
          </div>
        </div>

        {/* Breakdown Display Card */}
        <div className="bg-surface-container/40 p-5 rounded-2xl border border-outline-variant/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex flex-col gap-2 flex-1">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold font-mono text-on-surface">
                {activeDeconstructed.word}
              </span>
              <span className="text-sm font-semibold text-secondary">
                ⇄ {activeDeconstructed.wordSpa}
              </span>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-secondary/15 text-secondary">
                {activeDeconstructed.domain}
              </span>
              {activeDeconstructed.isCustom && (
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-teal-500/15 text-teal-800 border border-teal-500/30">
                  {language === "es" ? "Análisis Dinámico" : "Live Analyzed"}
                </span>
              )}
            </div>

            {/* Visual Morpheme Pills Chain */}
            <div className="flex items-center gap-2 flex-wrap mt-1 text-xs">
              {activeDeconstructed.prefix && (
                <div className="flex items-center gap-1 bg-cyan-500/10 text-cyan-900 border border-cyan-500/30 px-2.5 py-1 rounded-lg">
                  <span className="font-bold uppercase text-[10px] text-cyan-800">{language === "es" ? "Prefijo:" : "Prefix:"}</span>
                  <span className="font-mono font-bold">{activeDeconstructed.prefix}</span>
                </div>
              )}
              {activeDeconstructed.root && (
                <div className="flex items-center gap-1 bg-amber-500/10 text-amber-900 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                  <span className="font-bold uppercase text-[10px] text-amber-800">{language === "es" ? "Raíz:" : "Root:"}</span>
                  <span className="font-mono font-bold">{activeDeconstructed.root}</span>
                </div>
              )}
              {activeDeconstructed.suffix && (
                <div className="flex items-center gap-1 bg-purple-500/10 text-purple-900 border border-purple-500/30 px-2.5 py-1 rounded-lg">
                  <span className="font-bold uppercase text-[10px] text-purple-800">{language === "es" ? "Sufijo:" : "Suffix:"}</span>
                  <span className="font-mono font-bold">{activeDeconstructed.suffix}</span>
                </div>
              )}
            </div>

            {/* Bilingual Meaning */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 pt-2 border-t border-outline-variant/15 text-xs">
              <div className="text-on-surface-variant">
                <span className="font-bold text-on-surface mr-1.5">EN:</span>
                {activeDeconstructed.meaningEn}
              </div>
              <div className="text-on-surface-variant">
                <span className="font-bold text-on-surface mr-1.5">ES:</span>
                {activeDeconstructed.meaningEs}
              </div>
            </div>
          </div>

          <button
            onClick={() => handleCopyText(`${activeDeconstructed.word} -> ${activeDeconstructed.wordSpa}`, "preset-copy")}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-surface-container-high hover:bg-surface-container-highest text-on-surface border border-outline-variant/30 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">
              {copiedId === "preset-copy" ? "check" : "content_copy"}
            </span>
            {copiedId === "preset-copy"
              ? (language === "es" ? "¡Copiado!" : "Copied!")
              : (language === "es" ? "Copiar Desglose" : "Copy Breakdown")}
          </button>
        </div>
      </div>

      {/* Search & Tabs Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === "es"
                  ? "Buscar raíz (cholecyst, nephr), prefijo (brady), o sigla (HIPAA, SOB)..."
                  : "Search root (cholecyst, nephr), prefix (brady), or acronym (HIPAA, SOB)..."
              }
              className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            )}
          </div>

          {/* Domain Filter Chips - Fully wrapped and non-truncated */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSelectedDomain("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedDomain === "all"
                  ? "bg-secondary text-on-secondary shadow-2xs"
                  : "bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant border border-outline-variant/30"
              }`}
            >
              {language === "es" ? "Todos los Dominios" : "All Domains"}
            </button>
            <button
              onClick={() => setSelectedDomain("Medical")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedDomain === "Medical"
                  ? "bg-rose-700 text-white shadow-2xs"
                  : "bg-surface-container-lowest hover:bg-surface-container text-rose-800 border border-outline-variant/30"
              }`}
            >
              {language === "es" ? "Médico y Anatomía" : "Clinical & Medical"}
            </button>
            <button
              onClick={() => setSelectedDomain("Legal")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedDomain === "Legal"
                  ? "bg-amber-700 text-white shadow-2xs"
                  : "bg-surface-container-lowest hover:bg-surface-container text-amber-800 border border-outline-variant/30"
              }`}
            >
              {language === "es" ? "Legal y Tribunales" : "Court & Legal"}
            </button>
            <button
              onClick={() => setSelectedDomain("Interpreting & RSI")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedDomain === "Interpreting & RSI"
                  ? "bg-teal-700 text-white shadow-2xs"
                  : "bg-surface-container-lowest hover:bg-surface-container text-teal-800 border border-outline-variant/30"
              }`}
            >
              {language === "es" ? "Interpretación y RSI" : "Interpreting & RSI"}
            </button>
          </div>
        </div>

        {/* Type Navigation Tabs - Fully wrapped */}
        <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/20 pb-3">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "all"
                ? "bg-primary text-on-primary shadow-2xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">view_list</span>
            {language === "es" ? "Todo el Repertorio" : "Complete Repertory"}
          </button>

          <button
            onClick={() => setActiveTab("prefix")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "prefix"
                ? "bg-cyan-700 text-white shadow-2xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">first_page</span>
            {language === "es" ? "Prefijos" : "Prefixes"}
          </button>

          <button
            onClick={() => setActiveTab("root")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "root"
                ? "bg-amber-700 text-white shadow-2xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">nature</span>
            {language === "es" ? "Raíces y Formas Combinadas" : "Roots & Combining Forms"}
          </button>

          <button
            onClick={() => setActiveTab("suffix")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "suffix"
                ? "bg-purple-700 text-white shadow-2xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">last_page</span>
            {language === "es" ? "Sufijos" : "Suffixes"}
          </button>

          <button
            onClick={() => setActiveTab("acronym")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "acronym"
                ? "bg-secondary text-on-secondary shadow-2xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">short_text</span>
            {language === "es" ? "Siglas y Abreviaciones" : "Acronyms & Abbreviations"}
          </button>
        </div>
      </div>

      {/* Main Grid: Morphemes and Acronyms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Morpheme Cards */}
        {filteredMorphemes.map((item) => (
          <div
            key={item.id}
            className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 shadow-xs flex flex-col justify-between gap-4 hover:border-outline-variant/60 transition-colors"
          >
            <div className="flex flex-col gap-3">
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-lg font-bold font-mono text-on-surface bg-surface-container px-2.5 py-1 rounded-xl border border-outline-variant/20">
                    {item.morpheme}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      item.type === "prefix"
                        ? "bg-cyan-500/15 text-cyan-900 border border-cyan-500/30"
                        : item.type === "root"
                        ? "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                        : "bg-purple-500/15 text-purple-900 border border-purple-500/30"
                    }`}
                  >
                    {item.type}
                  </span>
                  {item.origin && (
                    <span className="text-[10px] font-medium text-on-surface-variant bg-surface-container/70 px-2 py-0.5 rounded-md">
                      {item.origin}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => handleCopyText(`${item.morpheme}: ${item.meaningEng} / ${item.meaningSpa}`, item.id)}
                  className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                  title="Copy definition"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {copiedId === item.id ? "check" : "content_copy"}
                  </span>
                </button>
              </div>

              {/* Meanings */}
              <div className="flex flex-col gap-1 bg-surface-container/20 p-3 rounded-xl border border-outline-variant/10 text-xs">
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-on-surface min-w-[32px]">EN:</span>
                  <span className="font-semibold text-primary">{item.meaningEng}</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-on-surface min-w-[32px]">ES:</span>
                  <span className="font-semibold text-secondary">{item.meaningSpa}</span>
                </div>
              </div>

              {/* Examples Breakdown */}
              {item.examples && item.examples.length > 0 && (
                <div className="flex flex-col gap-2 pt-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    {language === "es" ? "Ejemplos Desglosados:" : "Breakdown Examples:"}
                  </span>
                  <div className="flex flex-col gap-2">
                    {item.examples.map((ex, exIdx) => (
                      <div
                        key={exIdx}
                        className="bg-surface-container/50 p-2.5 rounded-xl border border-outline-variant/15 text-xs flex flex-col gap-1.5"
                      >
                        <div className="flex items-baseline justify-between gap-2 flex-wrap">
                          <span className="font-bold text-on-surface font-mono">
                            {ex.compoundWord} ⇄ {ex.compoundWordSpa}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-secondary font-mono bg-surface-container px-1.5 py-0.5 rounded">
                              {ex.breakdown}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-on-surface-variant">
                          {language === "es" ? ex.definitionSpa : ex.definitionEng}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {(item.notes || item.notesSpa) && (
                <div className="flex items-start gap-1.5 text-[11px] text-amber-900 bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">
                  <span className="material-symbols-outlined text-[15px] text-amber-700 shrink-0 mt-0.5">
                    info
                  </span>
                  <span>{language === "es" ? item.notesSpa || item.notes : item.notes}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Acronym Cards */}
        {filteredAcronyms.map((ac) => (
          <div
            key={ac.id}
            className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 shadow-xs flex flex-col justify-between gap-4 hover:border-outline-variant/60 transition-colors"
          >
            <div className="flex flex-col gap-3">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl font-bold font-mono text-primary bg-primary/10 px-3 py-1 rounded-xl border border-primary/20">
                    {ac.acronym}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-secondary/15 text-secondary border border-secondary/30">
                    {ac.domain}
                  </span>
                </div>

                <button
                  onClick={() => handleCopyText(`${ac.acronym}: ${ac.expansionEng} (${ac.expansionSpa})`, ac.id)}
                  className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                  title="Copy acronym expansion"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {copiedId === ac.id ? "check" : "content_copy"}
                  </span>
                </button>
              </div>

              {/* Expansion in EN and ES */}
              <div className="flex flex-col gap-1 bg-surface-container/30 p-3 rounded-xl border border-outline-variant/15 text-xs">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase text-on-surface-variant">English Expansion:</span>
                  <span className="font-bold text-on-surface text-sm">{ac.expansionEng}</span>
                </div>
                <div className="flex flex-col mt-1 pt-1 border-t border-outline-variant/15">
                  <span className="text-[10px] font-bold uppercase text-secondary">Equivalente Oficial en Español:</span>
                  <span className="font-bold text-secondary text-sm">{ac.expansionSpa}</span>
                </div>
              </div>

              {/* Definition */}
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {language === "es" ? ac.definitionSpa : ac.definitionEng}
              </p>

              {/* Caution / False Cognate Trap */}
              {(ac.caution || ac.cautionSpa) && (
                <div className="flex items-start gap-2 text-xs text-rose-900 bg-rose-500/10 p-3 rounded-xl border border-rose-500/30">
                  <span className="material-symbols-outlined text-[18px] text-rose-600 shrink-0 mt-0.5">
                    warning
                  </span>
                  <div className="flex flex-col">
                    <span className="font-bold text-[10px] uppercase tracking-wider text-rose-800">
                      {language === "es" ? "Alerta de Trampa Lingüística / Falso Cognado" : "Linguistic Caution / Trap"}
                    </span>
                    <span className="text-[11px] mt-0.5 leading-snug">
                      {language === "es" ? ac.cautionSpa || ac.caution : ac.caution}
                    </span>
                  </div>
                </div>
              )}

              {/* Context usage */}
              {(ac.contextUsageEng || ac.contextUsageSpa) && (
                <div className="bg-surface-container/20 p-2.5 rounded-xl border border-outline-variant/10 text-[11px] text-on-surface-variant italic">
                  "{language === "es" ? ac.contextUsageSpa || ac.contextUsageEng : ac.contextUsageEng}"
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredMorphemes.length === 0 && filteredAcronyms.length === 0 && (
        <div className="bg-surface-container-lowest rounded-3xl p-12 text-center border border-outline-variant/30 flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
            search_off
          </span>
          <h3 className="text-base font-bold text-on-surface">
            {language === "es" ? "No se encontraron prefijos, raíces o siglas" : "No Morphemes or Acronyms Found"}
          </h3>
          <p className="text-xs text-on-surface-variant max-w-md">
            {language === "es"
              ? "Pruebe ajustando el filtro de dominio o borrando el término en la barra de búsqueda."
              : "Try adjusting the domain filter or clearing your search keywords."}
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedDomain("all");
              setActiveTab("all");
            }}
            className="mt-2 px-4 py-2 bg-secondary text-on-secondary rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            {language === "es" ? "Restablecer Filtros" : "Reset Filters"}
          </button>
        </div>
      )}
    </div>
  );
};
