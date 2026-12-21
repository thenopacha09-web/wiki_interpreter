import React, { useState } from "react";
import { Term, UserRole, AppLanguage } from "../types";
import { MultiContextTermCard } from "../components/MultiContextTermCard";
import { t } from "../data/translations";

interface FavoritesViewProps {
  favoriteTerms: Term[];
  onToggleFavorite: (termId: string) => void;
  onClearFavorites: () => void;
  onSelectTerm?: (term: Term) => void;
  onOpenAiAssistant: () => void;
  userRole: UserRole;
  language: AppLanguage;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onOpenPosLegend?: () => void;
  onNavigateToStudy?: (deck?: string) => void;
  masteredTermIds?: string[];
  onToggleMastered?: (termId: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favoriteTerms,
  onToggleFavorite,
  onClearFavorites,
  onSelectTerm,
  onOpenAiAssistant,
  userRole,
  language,
  onSuggestEdit,
  onAdminEdit,
  onOpenPosLegend,
  onNavigateToStudy,
  masteredTermIds = [],
  onToggleMastered,
}) => {
  const [isFlashcardMode, setIsFlashcardMode] = useState(false);
  const [flashcardIdx, setFlashcardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const masteredSet = new Set(masteredTermIds);
  const currentFlashcard = favoriteTerms[flashcardIdx];

  const handleNextFlashcard = () => {
    setIsFlipped(false);
    setFlashcardIdx((prev) => (prev + 1) % favoriteTerms.length);
  };

  const handlePrevFlashcard = () => {
    setIsFlipped(false);
    setFlashcardIdx((prev) => (prev - 1 + favoriteTerms.length) % favoriteTerms.length);
  };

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

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">
            {t("favorites", language)}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-1 flex items-center gap-2">
            {t("favoritesTitle", language)} ({favoriteTerms.length})
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-xl">
            {language === "es"
              ? "Términos guardados para preparación rápida antes de audiencias, deposiciones o asignaciones clínicas."
              : "Bookmarked terms for quick study before depositions, court hearings, or clinical assignments."}
          </p>
        </div>

        {favoriteTerms.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onClearFavorites}
              className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/30 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              title={language === "es" ? "Limpiar mis favoritos de esta sesión" : "Clear my favorites in this session"}
            >
              <span className="material-symbols-outlined text-[18px]">remove_circle</span>
              {language === "es" ? "Limpiar mis favoritos" : "Clear my favorites"}
            </button>

            {onNavigateToStudy && (
              <button
                onClick={() => onNavigateToStudy("favorites")}
                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                title={language === "es" ? "Abrir mazo de favoritos en el Estudio" : "Open favorite deck in Study Studio"}
              >
                <span className="material-symbols-outlined text-[18px]">school</span>
                {language === "es" ? "Estudiar en Modo Studio" : "Open in Study Studio"}
              </button>
            )}

            <button
              onClick={() => setIsFlashcardMode(!isFlashcardMode)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-all cursor-pointer ${
                isFlashcardMode
                  ? "bg-secondary text-on-secondary"
                  : "bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/30"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {isFlashcardMode ? "list" : "style"}
              </span>
              {isFlashcardMode
                ? (language === "es" ? "Ver como Lista" : "Switch to List View")
                : (language === "es" ? "Fichas Rápidas" : "Quick Flashcards")}
            </button>
          </div>
        )}
      </div>

      {favoriteTerms.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl p-8 border border-outline-variant/30 text-center flex flex-col items-center justify-center gap-4 my-6">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">bookmark_border</span>
          <h3 className="text-xl font-semibold text-on-surface">
            {language === "es" ? "No tienes términos marcados aún" : "No Bookmarked Terms Yet"}
          </h3>
          <p className="text-sm text-on-surface-variant max-w-md">
            {language === "es"
              ? "Haz clic en la estrella de cualquier término en las vistas de Legal, Médico o Explorar para guardarlo en tu colección personal."
              : "Click the star icon on any term in Legal, Medical, or Explore views to save it to your personal collection."}
          </p>
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={onOpenAiAssistant}
              className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">auto_awesome</span> {t("askAi", language)}
            </button>
            {onNavigateToStudy && (
              <button
                onClick={() => onNavigateToStudy("all")}
                className="px-4 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer border border-outline-variant/30"
              >
                <span className="material-symbols-outlined text-[16px]">school</span>
                {language === "es" ? "Ir al Estudio de Fichas" : "Go to Study Studio"}
              </button>
            )}
          </div>
        </div>
      ) : isFlashcardMode && currentFlashcard ? (
        <div className="flex flex-col items-center justify-center gap-6 my-4">
          <div className="flex items-center gap-3 text-xs text-on-surface-variant font-semibold">
            <span>
              {language === "es" ? "Ficha" : "Card"} {flashcardIdx + 1} {language === "es" ? "de" : "of"} {favoriteTerms.length}
            </span>
            <span className="px-2 py-0.5 rounded bg-surface-container-high uppercase font-mono text-[10px]">
              {currentFlashcard.domain}
            </span>
            {masteredSet.has(currentFlashcard.id) && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 text-[10px] font-bold">
                {language === "es" ? "Dominado ✓" : "Mastered ✓"}
              </span>
            )}
          </div>

          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="w-full max-w-xl min-h-[300px] bg-surface-container-lowest rounded-3xl border border-outline-variant/30 p-8 shadow-md flex flex-col justify-between text-center cursor-pointer select-none transition-all hover:scale-[1.01] relative"
          >
            <div className="flex justify-between items-center w-full" onClick={(e) => e.stopPropagation()}>
              <span className="text-[10px] uppercase font-bold tracking-widest text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                {isFlipped ? "ESPAÑOL" : "ENGLISH"}
              </span>
              <button
                onClick={() =>
                  handlePlayAudio(
                    isFlipped ? currentFlashcard.termSpa : currentFlashcard.termEng,
                    isFlipped ? "es-ES" : "en-US"
                  )
                }
                className="p-1.5 text-on-surface-variant hover:text-primary rounded-lg transition-colors cursor-pointer"
                title="Pronounce audio"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {isPlayingAudio ? "volume_up" : "volume_down"}
                </span>
              </button>
            </div>

            {!isFlipped ? (
              <div className="flex flex-col items-center gap-3 my-auto">
                <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">
                  {language === "es" ? "TÉRMINO EN INGLÉS (Click para voltear)" : "ENGLISH TERM (Click to Flip)"}
                </span>
                <h2 className="font-glossary-text text-[28px] sm:text-[36px] font-bold text-on-surface">
                  {currentFlashcard.termEng}
                </h2>
                <span className="text-xs font-mono text-on-surface-variant bg-surface-container px-2 py-1 rounded">
                  {currentFlashcard.pos}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 my-auto">
                <span className="text-xs font-bold text-secondary uppercase tracking-widest">
                  {language === "es" ? "TRADUCCIÓN ACREDITADA" : "SPANISH TRANSLATION"}
                </span>
                <h2 className="font-glossary-text text-[26px] sm:text-[32px] font-bold text-secondary">
                  {currentFlashcard.termSpa}
                </h2>
                <p className="text-xs text-on-surface-variant max-w-md mt-1">
                  {currentFlashcard.definition}
                </p>
                {currentFlashcard.contextSentenceEng && (
                  <p className="text-[11px] text-on-surface-variant/80 italic mt-1 bg-surface-container/30 p-2 rounded-xl">
                    "{currentFlashcard.contextSentenceEng}"
                  </p>
                )}
              </div>
            )}

            <div className="text-[10px] text-on-surface-variant/60">
              {language === "es" ? "Haga clic en la tarjeta para voltear" : "Click anywhere on the card to flip"}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            <button
              onClick={handlePrevFlashcard}
              className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high rounded-2xl text-on-surface font-semibold flex items-center gap-1 cursor-pointer text-xs"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              {language === "es" ? "Anterior" : "Previous"}
            </button>

            <button
              onClick={() => setIsFlipped(!isFlipped)}
              className="px-6 py-2.5 bg-secondary text-on-secondary rounded-2xl font-semibold cursor-pointer text-xs"
            >
              {isFlipped
                ? (language === "es" ? "Ver Anverso" : "Show Front")
                : (language === "es" ? "Revelar Respuesta" : "Reveal Answer")}
            </button>

            {onToggleMastered && (
              <button
                onClick={() => onToggleMastered(currentFlashcard.id)}
                className={`px-4 py-2.5 rounded-2xl font-bold cursor-pointer text-xs flex items-center gap-1 transition-all ${
                  masteredSet.has(currentFlashcard.id)
                    ? "bg-emerald-600 text-white"
                    : "bg-surface-container text-on-surface hover:bg-surface-container-high border border-outline-variant/30"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">
                  {masteredSet.has(currentFlashcard.id) ? "check_circle" : "check"}
                </span>
                {masteredSet.has(currentFlashcard.id)
                  ? (language === "es" ? "Dominado ✓" : "Mastered ✓")
                  : (language === "es" ? "Marcar Dominado" : "Mark Mastered")}
              </button>
            )}

            <button
              onClick={handleNextFlashcard}
              className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high rounded-2xl text-on-surface font-semibold flex items-center gap-1 cursor-pointer text-xs"
            >
              {language === "es" ? "Siguiente" : "Next"}
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {favoriteTerms.map((t) => (
            <MultiContextTermCard
              key={t.id}
              term={t}
              userRole={userRole}
              language={language}
              onToggleFavorite={onToggleFavorite}
              onSelectTerm={onSelectTerm}
              onSuggestEdit={onSuggestEdit}
              onAdminEdit={onAdminEdit}
              onOpenPosLegend={onOpenPosLegend}
            />
          ))}
        </div>
      )}
    </div>
  );
};
