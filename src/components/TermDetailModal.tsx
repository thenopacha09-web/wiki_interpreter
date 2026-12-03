import React, { useState } from "react";
import { Term, AppLanguage, UserRole } from "../types";
import { t } from "../data/translations";

interface TermDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  term: Term | null;
  language: AppLanguage;
  userRole?: UserRole;
  onToggleFavorite?: (termId: string) => void;
  onToggleQuickGlossary?: (termId: string) => void;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onOpenPosLegend?: () => void;
  onStudyTerm?: (term: Term) => void;
}

export const TermDetailModal: React.FC<TermDetailModalProps> = ({
  isOpen,
  onClose,
  term,
  language,
  userRole,
  onToggleFavorite,
  onToggleQuickGlossary,
  onSuggestEdit,
  onAdminEdit,
  onOpenPosLegend,
  onStudyTerm,
}) => {
  const [selectedContextIdx, setSelectedContextIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  if (!isOpen || !term) return null;

  const hasContexts = term.contextualDefinitions && term.contextualDefinitions.length > 0;
  const activeCtx = hasContexts ? term.contextualDefinitions![selectedContextIdx] : null;

  const currentTermEng = activeCtx ? activeCtx.termEng : term.termEng;
  const currentTermSpa = activeCtx ? activeCtx.termSpa : term.termSpa;
  const currentDefinition = activeCtx ? activeCtx.definition : term.definition;
  const currentDomain = activeCtx ? activeCtx.domain : term.domain;
  const currentSentenceEng = activeCtx?.contextSentenceEng || term.contextSentenceEng;
  const currentSentenceSpa = activeCtx?.contextSentenceSpa || term.contextSentenceSpa;

  const getDomainBadge = (domainName: string) => {
    switch (domainName) {
      case "Legal":
        return "bg-amber-500/15 text-amber-800 border-amber-500/30";
      case "Medical":
        return "bg-rose-500/15 text-rose-800 border-rose-500/30";
      case "Financial":
        return "bg-emerald-500/15 text-emerald-800 border-emerald-500/30";
      case "Technical":
        return "bg-blue-500/15 text-blue-800 border-blue-500/30";
      case "Social":
        return "bg-purple-500/15 text-purple-800 border-purple-500/30";
      default:
        return "bg-surface-container-high text-on-surface-variant border-outline-variant/30";
    }
  };

  const handlePlayAudio = (text: string, langCode: "en-US" | "es-ES") => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langCode;
    utterance.rate = 0.9;
    setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = () => {
    const parts = [
      `${currentTermEng} → ${currentTermSpa}`,
      term.altEng ? `Alt (EN): ${term.altEng}` : "",
      term.altSpa ? `Variantes (ES): ${term.altSpa}` : "",
      `(${term.pos} • ${currentDomain})`,
      currentDefinition || "",
      term.culturalNotes ? `Notas: ${term.culturalNotes}` : "",
    ].filter(Boolean);
    navigator.clipboard.writeText(parts.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-surface-container-lowest w-full max-w-2xl rounded-3xl border border-outline-variant/30 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150 select-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container/40">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">dictionary</span>
            <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
              {language === "es" ? "Detalle del Término Seleccionado" : "Selected Term Inspection"}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer"
            title="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Main Term & Translation Header */}
          <div className="bg-surface-container-low/60 rounded-2xl p-5 border border-outline-variant/30 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Clickable POS badge */}
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenPosLegend) {
                      onClose();
                      onOpenPosLegend();
                    }
                  }}
                  className="px-2 py-0.5 rounded-md bg-surface-container text-xs font-mono font-bold text-on-surface-variant hover:text-primary hover:underline border border-outline-variant/30 cursor-pointer"
                  title={language === "es" ? "Ver Leyenda Gramatical" : "View Grammar & POS Legend"}
                >
                  {term.pos}
                </button>

                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${getDomainBadge(
                    currentDomain
                  )}`}
                >
                  {currentDomain}
                </span>

                {hasContexts && (
                  <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px]">alt_route</span>
                    {language === "es" ? "Multicontexto" : "Multi-Context"}
                  </span>
                )}
              </div>

              {/* English Term */}
              <div className="flex items-center gap-2 pt-1">
                <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                  {currentTermEng}
                </h2>
                <button
                  onClick={() => handlePlayAudio(currentTermEng, "en-US")}
                  className="p-1.5 text-on-surface-variant hover:text-primary rounded-lg transition-colors cursor-pointer"
                  title="Listen in English"
                >
                  <span className="material-symbols-outlined text-[20px]">volume_up</span>
                </button>
              </div>

              {term.altEng && (
                <p className="text-xs text-on-surface-variant font-medium">
                  <span className="font-bold uppercase text-[10px] tracking-wider opacity-75 mr-1.5">
                    {language === "es" ? "Variantes (EN):" : "English Variants:"}
                  </span>
                  {term.altEng}
                </p>
              )}

              {/* Spanish Translation */}
              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-xl sm:text-2xl font-bold text-secondary font-glossary-text">
                  → {currentTermSpa}
                </span>
                <button
                  onClick={() => handlePlayAudio(currentTermSpa, "es-ES")}
                  className="p-1.5 text-on-surface-variant hover:text-secondary rounded-lg transition-colors cursor-pointer"
                  title="Escuchar en español"
                >
                  <span className="material-symbols-outlined text-[20px]">volume_up</span>
                </button>
              </div>

              {term.altSpa && (
                <p className="text-xs text-secondary/90 font-semibold">
                  <span className="font-bold uppercase text-[10px] tracking-wider opacity-75 mr-1.5">
                    {language === "es" ? "Variantes / Regionalismos (ES):" : "Spanish / Regional Variants:"}
                  </span>
                  {term.altSpa}
                </p>
              )}
            </div>

            {/* Quick Bookmark and Favorite Actions */}
            <div className="flex sm:flex-col items-center gap-1.5 shrink-0 self-start">
              <button
                onClick={() => onToggleFavorite && onToggleFavorite(term.id)}
                className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1 text-xs font-semibold ${
                  term.isFavorite
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-600"
                    : "bg-surface-container hover:bg-surface-container-high border-outline-variant/30 text-on-surface-variant"
                }`}
                title="Toggle Favorite"
              >
                <span className={`material-symbols-outlined text-[18px] ${term.isFavorite ? "fill-current" : ""}`}>
                  star
                </span>
              </button>

              <button
                onClick={() => onToggleQuickGlossary && onToggleQuickGlossary(term.id)}
                className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1 text-xs font-semibold ${
                  term.isQuickPinned
                    ? "bg-secondary/10 border-secondary/30 text-secondary"
                    : "bg-surface-container hover:bg-surface-container-high border-outline-variant/30 text-on-surface-variant"
                }`}
                title="Toggle Quick Glossary"
              >
                <span className={`material-symbols-outlined text-[18px] ${term.isQuickPinned ? "fill-current" : ""}`}>
                  bookmark
                </span>
              </button>
            </div>
          </div>

          {/* Multi-Context Selector Tabs if available */}
          {hasContexts && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
                {language === "es" ? "Acepciones por Dominio Especializado" : "Specialized Domain Senses"}:
              </span>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {term.contextualDefinitions!.map((ctx, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedContextIdx(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 border ${
                      selectedContextIdx === idx
                        ? "bg-secondary text-on-secondary border-secondary shadow-2xs"
                        : "bg-surface-container text-on-surface-variant border-outline-variant/30 hover:bg-surface-container-high"
                    }`}
                  >
                    {ctx.domain}: {ctx.termSpa}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Definition */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
              {language === "es" ? "Definición y Significado Contextual" : "Definition & Contextual Meaning"}
            </span>
            <p className="text-sm text-on-surface leading-relaxed font-normal bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30">
              {currentDefinition}
            </p>
          </div>

          {/* Example Sentences */}
          {(currentSentenceEng || currentSentenceSpa) && (
            <div className="bg-surface-container/40 p-4 rounded-2xl border border-outline-variant/20 space-y-2">
              <span className="text-[10px] font-bold text-on-surface-variant/80 uppercase tracking-wider flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] text-primary">record_voice_over</span>
                {language === "es" ? "Ejemplo de Uso en Sesión Real" : "Contextual Interpreting Example"}
              </span>
              {currentSentenceEng && (
                <p className="text-xs text-on-surface italic font-serif">
                  "{currentSentenceEng}"
                </p>
              )}
              {currentSentenceSpa && (
                <p className="text-xs text-secondary italic font-serif">
                  "{currentSentenceSpa}"
                </p>
              )}
            </div>
          )}

          {/* Cultural & Regional Notes */}
          {term.culturalNotes && (
            <div className="bg-amber-500/10 border border-amber-500/25 text-amber-950 p-3.5 rounded-2xl text-xs flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-amber-700 shrink-0 mt-0.5">public</span>
              <div>
                <span className="font-bold uppercase text-[10px] tracking-wider block text-amber-900 mb-0.5">
                  {language === "es" ? "Notas Culturales y Regionales" : "Cultural & Regional Notes"}
                </span>
                <span className="leading-relaxed">{term.culturalNotes}</span>
              </div>
            </div>
          )}

          {/* Warning / False Friend Notice */}
          {term.warning && (
            <div className="bg-error-container/20 border border-error/30 text-on-error-container p-3 rounded-2xl text-xs font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-error shrink-0">warning</span>
              <span>{term.warning}</span>
            </div>
          )}

          {/* Tags */}
          {term.tags && term.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-bold text-on-surface-variant/80 uppercase mr-1">
                {language === "es" ? "Etiquetas:" : "Tags:"}
              </span>
              {term.tags.map((tag, i) => (
                <span
                  key={i}
                  className="bg-surface-container px-2 py-0.5 rounded-md text-[10px] font-mono font-medium text-on-surface-variant border border-outline-variant/20"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 border-t border-outline-variant/20 bg-surface-container/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface border border-outline-variant/30 flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <span className="material-symbols-outlined text-[15px]">
                {copied ? "check" : "content_copy"}
              </span>
              <span>{copied ? (language === "es" ? "¡Copiado!" : "Copied!") : (language === "es" ? "Copiar" : "Copy")}</span>
            </button>

            {onStudyTerm && (
              <button
                onClick={() => {
                  onClose();
                  onStudyTerm(term);
                }}
                className="px-3 py-1.5 rounded-xl bg-secondary/10 hover:bg-secondary/20 text-xs font-bold text-secondary border border-secondary/30 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">school</span>
                <span>{language === "es" ? "Estudiar en Fichas" : "Study Flashcard"}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {userRole === "admin" && onAdminEdit ? (
              <button
                onClick={() => {
                  onClose();
                  onAdminEdit(term);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <span className="material-symbols-outlined text-[15px]">edit</span>
                <span>{language === "es" ? "Editar Término" : "Edit Term"}</span>
              </button>
            ) : onSuggestEdit ? (
              <button
                onClick={() => {
                  onClose();
                  onSuggestEdit(term);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-primary text-white hover:bg-primary/95 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <span className="material-symbols-outlined text-[15px]">rate_review</span>
                <span>{language === "es" ? "Sugerir Corrección" : "Suggest Edit"}</span>
              </button>
            ) : null}

            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer border border-outline-variant/30"
            >
              {language === "es" ? "Cerrar" : "Close"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
