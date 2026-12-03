import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Term, AppLanguage, UserRole, User } from "../types";
import { INITIAL_MORPHEMES, INITIAL_ACRONYMS } from "../data/morphemesData";

interface StudyViewProps {
  allTerms: Term[];
  favoriteTerms: Term[];
  masteredTermIds: string[];
  onToggleMastered: (termId: string) => void;
  onToggleFavorite: (termId: string) => void;
  studyStreak?: number;
  lastStudyDate?: string;
  studySessionsCount?: number;
  cardsReviewedCount?: number;
  onRecordStudyActivity: () => void;
  language: AppLanguage;
  userRole?: UserRole;
  currentUser?: User;
  initialDeck?: "all" | "favorites" | "Legal" | "Medical" | "Financial" | "Social" | "Technical" | "morphemes" | "acronyms";
}

interface FlashcardItem {
  id: string;
  termEng: string;
  termSpa: string;
  domain: string;
  pos?: string;
  definition: string;
  contextSentenceEng?: string;
  contextSentenceSpa?: string;
  warning?: string;
  culturalNotes?: string;
  isFavorite?: boolean;
  isMastered: boolean;
  type: "standard" | "morpheme" | "acronym";
}

interface QuizQuestion {
  id: string;
  termEng: string;
  correctSpa: string;
  domain: string;
  definition: string;
  contextSentenceEng?: string;
  options: string[];
  answeredOption: string | null;
  isCorrect: boolean | null;
}

export const StudyView: React.FC<StudyViewProps> = ({
  allTerms,
  favoriteTerms,
  masteredTermIds,
  onToggleMastered,
  onToggleFavorite,
  studyStreak,
  lastStudyDate,
  onRecordStudyActivity,
  language,
  initialDeck = "all",
}) => {
  const [activeTab, setActiveTab] = useState<"flashcards" | "quiz" | "mastered">("flashcards");
  const [selectedDeck, setSelectedDeck] = useState<string>(initialDeck);
  const [direction, setDirection] = useState<"en-es" | "es-en">("en-es");
  const [filterMode, setFilterMode] = useState<"all" | "unmastered" | "mastered">("all");

  // Flashcards deck state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [shuffledSeed, setShuffledSeed] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [cardsReviewedCount, setCardsReviewedCount] = useState(0);

  // Practice Quiz state
  const [quizQuestionCount, setQuizQuestionCount] = useState<number>(5);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuizIdx, setCurrentQuizIdx] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Mastered search
  const [masteredSearch, setMasteredSearch] = useState("");

  const masteredSet = useMemo(() => new Set(masteredTermIds), [masteredTermIds]);

  // Convert standard terms, morphemes, and acronyms into unified flashcard items
  const fullDeck: FlashcardItem[] = useMemo(() => {
    let items: FlashcardItem[] = [];

    if (selectedDeck === "morphemes") {
      items = INITIAL_MORPHEMES.map((m) => ({
        id: m.id,
        termEng: `${m.morpheme} (${m.type})`,
        termSpa: m.meaningSpa,
        domain: m.domain,
        pos: m.type.toUpperCase(),
        definition: `${m.meaningEng} — ${m.origin || "Greek/Latin"} origin`,
        contextSentenceEng: m.examples[0] ? `${m.examples[0].compoundWord}: ${m.examples[0].definitionEng}` : undefined,
        contextSentenceSpa: m.examples[0] ? `${m.examples[0].compoundWordSpa}: ${m.examples[0].definitionSpa}` : undefined,
        culturalNotes: m.notesSpa || m.notes,
        isFavorite: false,
        isMastered: masteredSet.has(m.id),
        type: "morpheme",
      }));
    } else if (selectedDeck === "acronyms") {
      items = INITIAL_ACRONYMS.map((a) => ({
        id: a.id,
        termEng: a.acronym,
        termSpa: `${a.expansionSpa} (${a.expansionEng})`,
        domain: a.domain,
        pos: "ACRONYM",
        definition: a.definitionEng,
        contextSentenceEng: a.contextUsageEng,
        contextSentenceSpa: a.contextUsageSpa,
        warning: a.cautionSpa || a.caution,
        isFavorite: false,
        isMastered: masteredSet.has(a.id),
        type: "acronym",
      }));
    } else {
      let filteredTerms = allTerms;
      if (selectedDeck === "favorites") {
        filteredTerms = favoriteTerms;
      } else if (selectedDeck !== "all") {
        filteredTerms = allTerms.filter((t) => t.domain === selectedDeck);
      }

      items = filteredTerms.map((t) => ({
        id: t.id,
        termEng: t.termEng,
        termSpa: t.termSpa + (t.altSpa ? ` / ${t.altSpa}` : ""),
        domain: t.domain,
        pos: t.pos,
        definition: t.definition,
        contextSentenceEng: t.contextSentenceEng,
        contextSentenceSpa: t.contextSentenceSpa,
        warning: t.warning,
        culturalNotes: t.culturalNotes,
        isFavorite: t.isFavorite,
        isMastered: masteredSet.has(t.id),
        type: "standard",
      }));
    }

    // Filter by mastery status if needed
    if (filterMode === "unmastered") {
      items = items.filter((i) => !masteredSet.has(i.id));
    } else if (filterMode === "mastered") {
      items = items.filter((i) => masteredSet.has(i.id));
    }

    // Apply shuffle if requested
    if (shuffledSeed > 0) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    return items;
  }, [allTerms, favoriteTerms, selectedDeck, filterMode, masteredSet, shuffledSeed]);

  // Adjust current index if out of bounds
  useEffect(() => {
    if (currentIndex >= fullDeck.length && fullDeck.length > 0) {
      setCurrentIndex(0);
    }
  }, [fullDeck.length, currentIndex]);

  const currentCard = fullDeck[currentIndex] || null;

  // Track study progress and streak
  const handleCardInteraction = useCallback(() => {
    setCardsReviewedCount((prev) => {
      const next = prev + 1;
      if (next >= 3) {
        onRecordStudyActivity();
      }
      return next;
    });
  }, [onRecordStudyActivity]);

  // Navigation handlers for flashcards
  const handleNextCard = () => {
    setIsFlipped(false);
    handleCardInteraction();
    if (fullDeck.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % fullDeck.length);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    handleCardInteraction();
    if (fullDeck.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + fullDeck.length) % fullDeck.length);
  };

  const handleShuffle = () => {
    setIsFlipped(false);
    setCurrentIndex(0);
    setShuffledSeed((prev) => prev + 1);
  };

  const handleToggleCurrentMastered = () => {
    if (!currentCard) return;
    onToggleMastered(currentCard.id);
    onRecordStudyActivity();
  };

  const handleToggleCurrentFavorite = () => {
    if (!currentCard) return;
    onToggleFavorite(currentCard.id);
  };

  // Audio Speech Synthesis
  const handlePlayAudio = (text: string, langCode: "en-US" | "es-ES") => {
    setIsPlayingAudio(true);
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = langCode;
        utterance.rate = 0.9;
        utterance.onend = () => setIsPlayingAudio(false);
        utterance.onerror = () => setIsPlayingAudio(false);
        window.speechSynthesis.speak(utterance);
      } else {
        setIsPlayingAudio(false);
      }
    } catch {
      setIsPlayingAudio(false);
    }
  };

  // Keyboard Shortcuts for Flashcards
  useEffect(() => {
    if (activeTab !== "flashcards") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        handleNextCard();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        handlePrevCard();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        handleToggleCurrentMastered();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        handleToggleCurrentFavorite();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, currentCard, fullDeck.length]);

  // Generate Quiz Questions
  const startQuiz = (count: number) => {
    const sourcePool = fullDeck.length >= 4 ? fullDeck : allTerms.map((t) => ({
      id: t.id,
      termEng: t.termEng,
      termSpa: t.termSpa,
      domain: t.domain,
      definition: t.definition,
      contextSentenceEng: t.contextSentenceEng,
      isMastered: masteredSet.has(t.id),
      type: "standard" as const,
    }));

    if (sourcePool.length < 4) return;

    const shuffledPool = [...sourcePool].sort(() => Math.random() - 0.5);
    const selected = shuffledPool.slice(0, Math.min(count, sourcePool.length));

    const generated: QuizQuestion[] = selected.map((item) => {
      const otherPool = sourcePool.filter((p) => p.id !== item.id);
      const distractors = [...otherPool]
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((p) => p.termSpa);

      const options = [item.termSpa, ...distractors].sort(() => Math.random() - 0.5);

      return {
        id: item.id,
        termEng: item.termEng,
        correctSpa: item.termSpa,
        domain: item.domain,
        definition: item.definition,
        contextSentenceEng: item.contextSentenceEng,
        options,
        answeredOption: null,
        isCorrect: null,
      };
    });

    setQuizQuestions(generated);
    setCurrentQuizIdx(0);
    setQuizScore(0);
    setQuizFinished(false);
    setQuizStarted(true);
  };

  const handleAnswerQuestion = (selectedOption: string) => {
    if (quizQuestions[currentQuizIdx]?.answeredOption !== null) return;

    const currentQ = quizQuestions[currentQuizIdx];
    const isCorrect = selectedOption === currentQ.correctSpa;

    const updated = [...quizQuestions];
    updated[currentQuizIdx] = {
      ...currentQ,
      answeredOption: selectedOption,
      isCorrect,
    };

    setQuizQuestions(updated);
    if (isCorrect) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const handleNextQuizQuestion = () => {
    if (currentQuizIdx + 1 < quizQuestions.length) {
      setCurrentQuizIdx((prev) => prev + 1);
    } else {
      setQuizFinished(true);
      onRecordStudyActivity();
    }
  };

  // Mastered list filtered
  const masteredTermsList = useMemo(() => {
    const list = allTerms.filter((t) => masteredSet.has(t.id));
    if (!masteredSearch.trim()) return list;
    const q = masteredSearch.toLowerCase().trim();
    return list.filter(
      (t) =>
        t.termEng.toLowerCase().includes(q) ||
        t.termSpa.toLowerCase().includes(q) ||
        (t.altEng && t.altEng.toLowerCase().includes(q)) ||
        (t.altSpa && t.altSpa.toLowerCase().includes(q)) ||
        t.domain.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q)
    );
  }, [allTerms, masteredSet, masteredSearch]);

  const totalTermsCount = allTerms.length;
  const masteredPercentage = totalTermsCount > 0
    ? Math.round((masteredTermIds.length / totalTermsCount) * 100)
    : 0;

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 pb-20 gap-6">
      {/* Top Banner & Study Stats */}
      <div className="bg-surface-container-lowest p-6 rounded-3xl border border-outline-variant/30 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3.5 bg-secondary/15 text-secondary rounded-2xl border border-secondary/30 shrink-0">
            <span className="material-symbols-outlined text-[32px]">school</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                {language === "es" ? "MOTOR DE ENTRENAMIENTO Y DOMINIO" : "VOCABULARY MASTERY ENGINE"}
              </span>
              <span className="text-[10px] font-bold bg-secondary/10 text-secondary border border-secondary/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]">verified</span>
                {language === "es" ? "Práctica y Retención Activa" : "Active Recall Practice"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-0.5">
              {language === "es" ? "Estudio y Fichas Interactivas" : "Interactive Study & Flashcards"}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              {language === "es"
                ? "Repase términos con tarjetas bilingües, autoevalúese con pruebas tipo test y consolide su vocabulario para asignaciones de alto impacto."
                : "Active recall flashcards, practice quizzes, and spaced retention to master certified medical, legal, and financial glossaries."}
            </p>
          </div>
        </div>

        {/* Mastered Terms & Deck Stats */}
        <div className="flex flex-wrap items-center gap-3 self-stretch md:self-auto">
          {/* Mastered Terms Badge */}
          <div className="flex-1 md:flex-initial bg-surface-container/60 border border-outline-variant/30 rounded-2xl p-3.5 flex items-center gap-3 min-w-[150px]">
            <div className="p-2.5 bg-secondary/15 text-secondary rounded-xl">
              <span className="material-symbols-outlined text-[24px]">verified</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase">
                {language === "es" ? "Términos Dominados" : "Mastered Terms"}
              </span>
              <div className="text-lg font-bold text-on-surface leading-tight">
                {masteredTermIds.length} <span className="text-xs font-normal text-on-surface-variant">({masteredPercentage}%)</span>
              </div>
            </div>
          </div>

          {/* Active Deck Terms Count */}
          <div className="flex-1 md:flex-initial bg-surface-container/60 border border-outline-variant/30 rounded-2xl p-3.5 flex items-center gap-3 min-w-[140px]">
            <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
              <span className="material-symbols-outlined text-[24px]">style</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase">
                {language === "es" ? "Fichas en Mazo" : "Deck Terms"}
              </span>
              <div className="text-lg font-bold text-on-surface leading-tight">
                {fullDeck.length} <span className="text-xs font-normal text-on-surface-variant">{language === "es" ? "fichas" : "cards"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Mode Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/20 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveTab("flashcards")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "flashcards"
                ? "bg-primary text-on-primary shadow-xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">style</span>
            {language === "es" ? "Fichas de Repaso" : "Flashcard Review"}
          </button>

          <button
            onClick={() => {
              setActiveTab("quiz");
              if (!quizStarted) {
                startQuiz(quizQuestionCount);
              }
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "quiz"
                ? "bg-secondary text-on-secondary shadow-xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">quiz</span>
            {language === "es" ? "Quiz y Evaluación" : "Practice Quiz"}
          </button>

          <button
            onClick={() => setActiveTab("mastered")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "mastered"
                ? "bg-amber-700 text-white shadow-xs"
                : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">verified</span>
            {language === "es" ? `Banco Dominado (${masteredTermIds.length})` : `Mastered Bank (${masteredTermIds.length})`}
          </button>
        </div>

        {/* Keyboard shortcut legend button/tip */}
        {activeTab === "flashcards" && (
          <div className="hidden lg:flex items-center gap-2 text-[11px] text-on-surface-variant bg-surface-container/40 px-3 py-1.5 rounded-xl border border-outline-variant/15">
            <span className="font-bold">{language === "es" ? "Atajos:" : "Shortcuts:"}</span>
            <span>[Espacio] Voltear</span>
            <span>•</span>
            <span>[← / →] Ant / Sig</span>
            <span>•</span>
            <span>[M] Dominar</span>
            <span>•</span>
            <span>[F] Favorito</span>
          </div>
        )}
      </div>

      {/* TAB 1: FLASHCARDS REVIEW */}
      {activeTab === "flashcards" && (
        <div className="flex flex-col gap-6">
          {/* Deck and Domain Selector Bar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30">
            {/* Deck Picker Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mr-1">
                {language === "es" ? "Mazo de Estudio:" : "Study Deck:"}
              </span>
              <button
                onClick={() => {
                  setSelectedDeck("all");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "all"
                    ? "bg-primary text-on-primary shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Todos los Términos" : "All Terms"} ({allTerms.length})
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("favorites");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                  selectedDeck === "favorites"
                    ? "bg-amber-600 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-amber-800 border border-outline-variant/20"
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">star</span>
                {language === "es" ? "Mis Favoritos" : "My Favorites"} ({favoriteTerms.length})
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Legal");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Legal"
                    ? "bg-amber-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-amber-900 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Legal y Tribunales" : "Court & Legal"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Medical");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Medical"
                    ? "bg-rose-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-rose-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Médico y Clínico" : "Clinical & Medical"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Financial");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Financial"
                    ? "bg-emerald-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-emerald-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Financiero y Banca" : "Banking & Financial"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Insurance");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Insurance"
                    ? "bg-amber-600 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-amber-900 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Seguros y Reclamaciones" : "Insurance & Claims"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Emergency");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Emergency"
                    ? "bg-red-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-red-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "911 y Emergencias" : "911 & Emergency"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Law Enforcement");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Law Enforcement"
                    ? "bg-indigo-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-indigo-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Policía y Cárcel" : "Police & Jail"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Social");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Social"
                    ? "bg-purple-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-purple-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Social y Comunitario" : "Social & Welfare"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("Aviation");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "Aviation"
                    ? "bg-sky-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-sky-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Vuelos y Aeropuertos" : "Aviation & Airport"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("morphemes");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "morphemes"
                    ? "bg-teal-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-teal-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Raíces y Prefijos" : "Morphemes & Roots"}
              </button>

              <button
                onClick={() => {
                  setSelectedDeck("acronyms");
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDeck === "acronyms"
                    ? "bg-indigo-700 text-white shadow-2xs"
                    : "bg-surface-container hover:bg-surface-container-high text-indigo-800 border border-outline-variant/20"
                }`}
              >
                {language === "es" ? "Siglas Oficiales" : "Acronyms"}
              </button>
            </div>

            {/* Sub-Filters: Direction & Mastery filter */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Direction Toggle */}
              <button
                onClick={() => setDirection((prev) => (prev === "en-es" ? "es-en" : "en-es"))}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/20 flex items-center gap-1.5 cursor-pointer transition-colors"
                title={language === "es" ? "Invertir dirección de las fichas" : "Swap flashcard direction"}
              >
                <span className="material-symbols-outlined text-[16px] text-secondary">sync_alt</span>
                <span>{direction === "en-es" ? "ENG ➔ ESP" : "ESP ➔ ENG"}</span>
              </button>

              {/* Status Filter */}
              <select
                value={filterMode}
                onChange={(e) => {
                  setFilterMode(e.target.value as any);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none cursor-pointer"
              >
                <option value="all">{language === "es" ? "Ver Todo el Mazo" : "All Deck Cards"}</option>
                <option value="unmastered">{language === "es" ? "Solo por Dominar" : "Unmastered Only"}</option>
                <option value="mastered">{language === "es" ? "Solo Dominadas" : "Mastered Only"}</option>
              </select>

              {/* Shuffle button */}
              <button
                onClick={handleShuffle}
                className="p-2 rounded-xl text-xs font-bold bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface border border-outline-variant/20 cursor-pointer"
                title={language === "es" ? "Barajar mazo" : "Shuffle deck"}
              >
                <span className="material-symbols-outlined text-[18px]">shuffle</span>
              </button>
            </div>
          </div>

          {/* Flashcard Area */}
          {fullDeck.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-3xl p-12 text-center border border-outline-variant/30 flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[54px] text-on-surface-variant/40">
                style
              </span>
              <h3 className="text-lg font-bold text-on-surface">
                {language === "es" ? "No hay fichas en este mazo o filtro" : "No Flashcards in this Deck Filter"}
              </h3>
              <p className="text-xs text-on-surface-variant max-w-md">
                {selectedDeck === "favorites"
                  ? (language === "es"
                      ? "Aún no ha marcado términos favoritos. Añada términos con la estrella en los glosarios para estudiarlos aquí."
                      : "You haven't bookmarked any terms yet. Click the star icon on any glossary term to study it here.")
                  : (language === "es"
                      ? "Todos los términos de este mazo ya han sido dominados o no coinciden con el filtro actual."
                      : "All terms in this deck have been mastered or don't match the current filter criteria.")}
              </p>
              <button
                onClick={() => {
                  setSelectedDeck("all");
                  setFilterMode("all");
                }}
                className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                {language === "es" ? "Ver Todos los Términos" : "View All Terms"}
              </button>
            </div>
          ) : currentCard ? (
            <div className="flex flex-col items-center gap-6">
              {/* Progress Bar & Counter */}
              <div className="w-full max-w-2xl flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs text-on-surface-variant font-semibold px-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-on-surface">
                      {language === "es" ? "Ficha" : "Card"} {currentIndex + 1} {language === "es" ? "de" : "of"} {fullDeck.length}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full uppercase bg-surface-container font-mono text-secondary font-bold">
                      {currentCard.domain}
                    </span>
                    {currentCard.isMastered && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full uppercase bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 font-bold flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[12px]">verified</span>
                        {language === "es" ? "Dominado" : "Mastered"}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px]">
                    {Math.round(((currentIndex + 1) / fullDeck.length) * 100)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300 rounded-full"
                    style={{ width: `${((currentIndex + 1) / fullDeck.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Interactive Flippable Card Container */}
              <div
                onClick={() => setIsFlipped((prev) => !prev)}
                className="w-full max-w-2xl min-h-[340px] bg-surface-container-lowest rounded-3xl border border-outline-variant/40 p-6 sm:p-8 shadow-md flex flex-col justify-between cursor-pointer select-none transition-all hover:border-outline-variant/70 hover:shadow-lg relative overflow-hidden group"
              >
                {/* Top Card Bar inside card */}
                <div className="flex items-center justify-between w-full border-b border-outline-variant/15 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-lg">
                      {isFlipped
                        ? (direction === "en-es" ? "REVERSO: ESPAÑOL" : "REVERSO: ENGLISH")
                        : (direction === "en-es" ? "ANVERSO: INGLÉS" : "ANVERSO: ESPAÑOL")}
                    </span>
                    {currentCard.pos && (
                      <span className="text-[10px] font-mono text-on-surface-variant bg-surface-container/60 px-2 py-0.5 rounded">
                        {currentCard.pos}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={handleToggleCurrentFavorite}
                      className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                        currentCard.isFavorite
                          ? "text-amber-500 bg-amber-500/10"
                          : "text-on-surface-variant hover:text-amber-500 hover:bg-surface-container"
                      }`}
                      title={currentCard.isFavorite ? "Remove favorite" : "Add to favorites"}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {currentCard.isFavorite ? "star" : "star_border"}
                      </span>
                    </button>

                    <button
                      onClick={() =>
                        handlePlayAudio(
                          isFlipped
                            ? (direction === "en-es" ? currentCard.termSpa : currentCard.termEng)
                            : (direction === "en-es" ? currentCard.termEng : currentCard.termSpa),
                          isFlipped
                            ? (direction === "en-es" ? "es-ES" : "en-US")
                            : (direction === "en-es" ? "en-US" : "es-ES")
                        )
                      }
                      className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
                      title={language === "es" ? "Escuchar pronunciación" : "Listen pronunciation"}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {isPlayingAudio ? "volume_up" : "volume_down"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Card Center Content */}
                <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-2">
                  {!isFlipped ? (
                    // FRONT OF CARD
                    <div className="flex flex-col items-center gap-3 animate-in fade-in duration-200">
                      <span className="text-[11px] font-bold text-on-surface-variant/80 uppercase tracking-wider">
                        {direction === "en-es" ? "Certified Term / Prompt" : "Término en Español / Pregunta"}
                      </span>
                      <h2 className="text-2xl sm:text-4xl font-bold font-glossary-text text-on-surface tracking-tight max-w-xl">
                        {direction === "en-es" ? currentCard.termEng : currentCard.termSpa}
                      </h2>
                      <div className="flex items-center gap-1.5 text-xs text-secondary font-semibold mt-2 opacity-80 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-[16px]">touch_app</span>
                        <span>{language === "es" ? "Haga clic para revelar equivalente y contexto" : "Click card or press Space to reveal answer"}</span>
                      </div>
                    </div>
                  ) : (
                    // BACK OF CARD (REVEALED ANSWER)
                    <div className="flex flex-col items-center gap-3 animate-in fade-in duration-200 w-full">
                      <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                        {direction === "en-es" ? "Equivalente Acreditado en Español" : "Certified English Equivalent"}
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-bold font-glossary-text text-secondary tracking-tight max-w-xl">
                        {direction === "en-es" ? currentCard.termSpa : currentCard.termEng}
                      </h2>

                      {/* Definition */}
                      <p className="text-xs sm:text-sm text-on-surface-variant max-w-lg leading-relaxed mt-1 bg-surface-container/30 p-3 rounded-2xl border border-outline-variant/10 text-left">
                        <span className="font-bold text-on-surface mr-1">{language === "es" ? "Definición:" : "Definition:"}</span>
                        {currentCard.definition}
                      </p>

                      {/* Context Sentence */}
                      {(currentCard.contextSentenceEng || currentCard.contextSentenceSpa) && (
                        <div className="text-[11px] text-on-surface-variant/90 italic max-w-lg text-left bg-surface-container/20 p-2.5 rounded-xl border border-outline-variant/10 w-full">
                          <span className="font-bold not-italic text-on-surface mr-1">Contexto:</span>
                          "{direction === "en-es"
                            ? currentCard.contextSentenceSpa || currentCard.contextSentenceEng
                            : currentCard.contextSentenceEng || currentCard.contextSentenceSpa}"
                        </div>
                      )}

                      {/* Caution / Warning if exists */}
                      {currentCard.warning && (
                        <div className="flex items-center gap-1.5 text-[11px] text-rose-800 bg-rose-500/10 px-3 py-1.5 rounded-xl border border-rose-500/30 text-left w-full">
                          <span className="material-symbols-outlined text-[16px] text-rose-600 shrink-0">warning</span>
                          <span className="font-semibold">{currentCard.warning}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom hint bar inside card */}
                <div className="flex items-center justify-between text-[11px] text-on-surface-variant/60 pt-3 border-t border-outline-variant/15">
                  <span>{currentCard.type.toUpperCase()}</span>
                  <span>{isFlipped ? "Haga clic para volver al anverso" : "Voltear con Espacio"}</span>
                </div>
              </div>

              {/* Action Controls Toolbar */}
              <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-2xl">
                <button
                  onClick={handlePrevCard}
                  className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high rounded-2xl text-on-surface font-semibold flex items-center gap-1.5 cursor-pointer text-xs transition-colors shadow-2xs"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  <span>{language === "es" ? "Anterior" : "Previous"}</span>
                </button>

                <button
                  onClick={() => setIsFlipped((prev) => !prev)}
                  className="px-5 py-2.5 bg-secondary text-on-secondary rounded-2xl font-bold cursor-pointer text-xs flex items-center gap-1.5 shadow-xs hover:bg-secondary-container transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">flip</span>
                  <span>{isFlipped ? (language === "es" ? "Ver Pregunta" : "Show Front") : (language === "es" ? "Revelar Respuesta" : "Reveal Answer")}</span>
                </button>

                {/* Mark as Mastered / Still Learning Toggle */}
                <button
                  onClick={handleToggleCurrentMastered}
                  className={`px-5 py-2.5 rounded-2xl font-bold cursor-pointer text-xs flex items-center gap-1.5 transition-all shadow-xs ${
                    currentCard.isMastered
                      ? "bg-emerald-600 text-white hover:bg-emerald-700 ring-2 ring-emerald-500/30"
                      : "bg-surface-container-high hover:bg-surface-container-highest text-on-surface border border-outline-variant/40"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {currentCard.isMastered ? "check_circle" : "check"}
                  </span>
                  <span>
                    {currentCard.isMastered
                      ? (language === "es" ? "Término Dominado ✓" : "Mastered ✓")
                      : (language === "es" ? "Marcar como Dominado" : "Mark as Mastered")}
                  </span>
                </button>

                <button
                  onClick={handleNextCard}
                  className="px-4 py-2.5 bg-primary text-on-primary hover:bg-primary-container rounded-2xl font-semibold flex items-center gap-1.5 cursor-pointer text-xs transition-colors shadow-2xs"
                >
                  <span>{language === "es" ? "Siguiente" : "Next"}</span>
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 2: PRACTICE QUIZ & EXAM */}
      {activeTab === "quiz" && (
        <div className="flex flex-col items-center gap-6 max-w-3xl mx-auto w-full">
          {!quizStarted || quizFinished ? (
            // Quiz Start or Results Screen
            <div className="w-full bg-surface-container-lowest p-8 rounded-3xl border border-outline-variant/30 shadow-xs flex flex-col items-center text-center gap-6">
              {quizFinished ? (
                // Results Screen
                <div className="flex flex-col items-center gap-4 w-full">
                  <div className="w-20 h-20 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl border-2 border-primary/30">
                    {Math.round((quizScore / quizQuestions.length) * 100)}%
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-on-surface">
                      {language === "es" ? "¡Evaluación Completada!" : "Practice Quiz Completed!"}
                    </h2>
                    <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                      {language === "es"
                        ? `Obtuvo ${quizScore} aciertos de ${quizQuestions.length} preguntas en el mazo de ${selectedDeck}.`
                        : `You scored ${quizScore} out of ${quizQuestions.length} questions in ${selectedDeck} deck.`}
                    </p>
                  </div>

                  {/* Summary of Questions */}
                  <div className="w-full flex flex-col gap-2 mt-4 text-left">
                    <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      {language === "es" ? "Revisión Detallada:" : "Detailed Question Review:"}
                    </span>
                    <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                      {quizQuestions.map((q, idx) => (
                        <div
                          key={idx}
                          className={`p-3 rounded-2xl border text-xs flex flex-col gap-1 ${
                            q.isCorrect
                              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-950"
                              : "bg-rose-500/10 border-rose-500/25 text-rose-950"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-on-surface">
                              {idx + 1}. {q.termEng}
                            </span>
                            <span className="font-bold text-[11px] flex items-center gap-1">
                              {q.isCorrect ? (
                                <span className="text-emerald-700 flex items-center gap-0.5">
                                  <span className="material-symbols-outlined text-[16px]">check</span> Correcto
                                </span>
                              ) : (
                                <span className="text-rose-700 flex items-center gap-0.5">
                                  <span className="material-symbols-outlined text-[16px]">close</span> Incorrecto
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="text-[11px] text-on-surface-variant">
                            <span className="font-bold text-on-surface">Respuesta acreditada:</span> {q.correctSpa}
                          </div>
                          {!q.isCorrect && q.answeredOption && (
                            <div className="text-[11px] text-rose-700">
                              <span className="font-bold">Marcó:</span> {q.answeredOption}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
                    <button
                      onClick={() => startQuiz(quizQuestionCount)}
                      className="px-5 py-2.5 bg-primary text-on-primary rounded-2xl font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:bg-primary-container shadow-xs"
                    >
                      <span className="material-symbols-outlined text-[18px]">replay</span>
                      {language === "es" ? "Repetir Quiz" : "Retry Quiz"}
                    </button>
                    <button
                      onClick={() => setActiveTab("flashcards")}
                      className="px-5 py-2.5 bg-surface-container hover:bg-surface-container-high rounded-2xl font-bold text-xs text-on-surface border border-outline-variant/30 cursor-pointer"
                    >
                      {language === "es" ? "Volver a Fichas" : "Back to Flashcards"}
                    </button>
                  </div>
                </div>
              ) : (
                // Quiz Setup Screen
                <div className="flex flex-col items-center gap-5 max-w-md">
                  <div className="p-4 bg-secondary/15 text-secondary rounded-2xl">
                    <span className="material-symbols-outlined text-[40px]">quiz</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-on-surface">
                      {language === "es" ? "Configurar Evaluación Rápida" : "Quick Practice Quiz"}
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                      {language === "es"
                        ? "Ponga a prueba su agilidad mental con preguntas de opción múltiple seleccionadas aleatoriamente del mazo actual."
                        : "Test your translation recall speed with multiple-choice questions dynamically generated from your active deck."}
                    </p>
                  </div>

                  {/* Question Count Selector */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-on-surface-variant">
                      {language === "es" ? "Número de Preguntas:" : "Question Count:"}
                    </span>
                    {[5, 10, 20].map((num) => (
                      <button
                        key={num}
                        onClick={() => setQuizQuestionCount(num)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          quizQuestionCount === num
                            ? "bg-secondary text-on-secondary shadow-2xs"
                            : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline-variant/20"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => startQuiz(quizQuestionCount)}
                    className="px-6 py-3 bg-secondary text-on-secondary rounded-2xl font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs hover:bg-secondary-container transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                    {language === "es" ? "Iniciar Evaluación" : "Start Practice Quiz"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            // Active Quiz Question View
            <div className="w-full bg-surface-container-lowest p-6 sm:p-8 rounded-3xl border border-outline-variant/30 shadow-xs flex flex-col gap-6">
              {/* Question Header */}
              <div className="flex items-center justify-between border-b border-outline-variant/15 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-secondary uppercase tracking-wider">
                    {language === "es" ? "Pregunta" : "Question"} {currentQuizIdx + 1} / {quizQuestions.length}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-container uppercase text-on-surface-variant">
                    {quizQuestions[currentQuizIdx]?.domain}
                  </span>
                </div>

                <div className="text-xs font-bold text-on-surface">
                  {language === "es" ? "Aciertos:" : "Score:"} {quizScore}
                </div>
              </div>

              {/* Question Prompt */}
              <div className="flex flex-col gap-1.5 py-2">
                <span className="text-xs text-on-surface-variant font-medium">
                  {language === "es"
                    ? "¿Cuál es el equivalente oficial acreditado para el término:"
                    : "Select the certified Spanish equivalent for:"}
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-on-surface font-glossary-text tracking-tight">
                  {quizQuestions[currentQuizIdx]?.termEng}
                </h3>
              </div>

              {/* 4 Options Grid */}
              <div className="grid grid-cols-1 gap-2.5">
                {quizQuestions[currentQuizIdx]?.options.map((opt, optIdx) => {
                  const answered = quizQuestions[currentQuizIdx]?.answeredOption;
                  const isCorrectAnswer = opt === quizQuestions[currentQuizIdx]?.correctSpa;
                  const isChosen = answered === opt;

                  let btnStyle = "bg-surface-container hover:bg-surface-container-high text-on-surface border-outline-variant/30";
                  if (answered !== null) {
                    if (isCorrectAnswer) {
                      btnStyle = "bg-emerald-500/20 text-emerald-950 border-emerald-500 font-bold ring-2 ring-emerald-500/30";
                    } else if (isChosen && !isCorrectAnswer) {
                      btnStyle = "bg-rose-500/20 text-rose-950 border-rose-500 font-bold";
                    } else {
                      btnStyle = "opacity-50 bg-surface-container text-on-surface-variant border-transparent";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      disabled={answered !== null}
                      onClick={() => handleAnswerQuestion(opt)}
                      className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between gap-3 ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {answered !== null && isCorrectAnswer && (
                        <span className="material-symbols-outlined text-[20px] text-emerald-700">check_circle</span>
                      )}
                      {answered !== null && isChosen && !isCorrectAnswer && (
                        <span className="material-symbols-outlined text-[20px] text-rose-700">cancel</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation card after answered */}
              {quizQuestions[currentQuizIdx]?.answeredOption !== null && (
                <div className="p-4 rounded-2xl bg-surface-container/50 border border-outline-variant/20 flex flex-col gap-2 animate-in fade-in duration-150">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-secondary">info</span>
                    {language === "es" ? "Definición y Referencia Contextual:" : "Definition & Context Reference:"}
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {quizQuestions[currentQuizIdx]?.definition}
                  </p>
                  {quizQuestions[currentQuizIdx]?.contextSentenceEng && (
                    <p className="text-[11px] text-on-surface-variant italic">
                      "{quizQuestions[currentQuizIdx]?.contextSentenceEng}"
                    </p>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handleNextQuizQuestion}
                      className="px-5 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:bg-primary-container shadow-xs"
                    >
                      <span>{currentQuizIdx + 1 < quizQuestions.length ? (language === "es" ? "Siguiente Pregunta" : "Next Question") : (language === "es" ? "Ver Resultados" : "Finish & View Score")}</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MASTERED TERMS BANK */}
      {activeTab === "mastered" && (
        <div className="flex flex-col gap-4">
          {/* Header & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
                search
              </span>
              <input
                type="text"
                value={masteredSearch}
                onChange={(e) => setMasteredSearch(e.target.value)}
                placeholder={
                  language === "es"
                    ? "Buscar entre sus términos dominados..."
                    : "Search within your mastered vocabulary bank..."
                }
                className="w-full pl-10 pr-4 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>
            <div className="text-xs font-bold text-on-surface-variant whitespace-nowrap self-center">
              {masteredTermsList.length} {language === "es" ? "términos dominados" : "mastered terms"}
            </div>
          </div>

          {/* Mastered Terms Grid */}
          {masteredTermsList.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-3xl p-12 text-center border border-outline-variant/30 flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
                verified
              </span>
              <h3 className="text-base font-bold text-on-surface">
                {masteredSearch
                  ? (language === "es" ? "No se encontraron términos dominados con esa búsqueda" : "No matching mastered terms found")
                  : (language === "es" ? "Aún no ha marcado términos como dominados" : "No terms marked as mastered yet")}
              </h3>
              <p className="text-xs text-on-surface-variant max-w-md">
                {language === "es"
                  ? "A medida que practique en las Fichas de Repaso, pulse 'Marcar como Dominado' para guardarlos en este registro personal de maestría."
                  : "As you review flashcards, click 'Mark as Mastered' to record your vocabulary proficiency."}
              </p>
              <button
                onClick={() => setActiveTab("flashcards")}
                className="mt-2 px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                {language === "es" ? "Ir a Fichas de Repaso" : "Go to Flashcards"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {masteredTermsList.map((term) => (
                <div
                  key={term.id}
                  className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/30 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase bg-surface-container text-secondary font-bold px-2 py-0.5 rounded">
                        {term.domain}
                      </span>
                      <button
                        onClick={() => onToggleMastered(term.id)}
                        className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer flex items-center gap-1"
                        title="Move back to learning queue"
                      >
                        <span className="material-symbols-outlined text-[14px]">remove_done</span>
                        {language === "es" ? "Desmarcar" : "Unmark"}
                      </button>
                    </div>

                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-on-surface">{term.termEng}</span>
                      <span className="font-semibold text-xs text-secondary">{term.termSpa}</span>
                    </div>

                    <p className="text-[11px] text-on-surface-variant line-clamp-2 mt-0.5">
                      {term.definition}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
