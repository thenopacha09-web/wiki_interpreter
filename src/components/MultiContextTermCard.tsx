import React, { useState } from "react";
import { Term, UserRole, AppLanguage } from "../types";
import { t } from "../data/translations";

interface MultiContextTermCardProps {
  term: Term;
  userRole: UserRole;
  language: AppLanguage;
  onToggleFavorite?: (id: string) => void;
  onToggleQuickGlossary?: (id: string) => void;
  onSelectTerm?: (term: Term) => void;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onOpenPosLegend?: () => void;
}

export const MultiContextTermCard: React.FC<MultiContextTermCardProps> = ({
  term,
  userRole,
  language,
  onToggleFavorite,
  onToggleQuickGlossary,
  onSelectTerm,
  onSuggestEdit,
  onAdminEdit,
  onOpenPosLegend,
}) => {
  // If multi-context is available, track active domain context index
  const [selectedContextIdx, setSelectedContextIdx] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const hasContexts = term.contextualDefinitions && term.contextualDefinitions.length > 0;
  const activeCtx = hasContexts ? term.contextualDefinitions![selectedContextIdx] : null;

  const currentTermEng = activeCtx ? activeCtx.termEng : term.termEng;
  const currentTermSpa = activeCtx ? activeCtx.termSpa : term.termSpa;
  const currentDefinition = activeCtx ? activeCtx.definition : term.definition;
  const currentDomain = activeCtx ? activeCtx.domain : term.domain;

  // Domain badge colors
  const getDomainColor = (domainName: string) => {
    switch (domainName) {
      case "Legal":
        return "bg-amber-500/10 text-amber-800 border-amber-500/30";
      case "Medical":
        return "bg-rose-500/10 text-rose-800 border-rose-500/30";
      case "Financial":
        return "bg-emerald-500/10 text-emerald-800 border-emerald-500/30";
      case "Insurance":
        return "bg-amber-600/10 text-amber-900 border-amber-600/30";
      case "Emergency":
        return "bg-red-500/10 text-red-800 border-red-500/30";
      case "Law Enforcement":
        return "bg-indigo-500/10 text-indigo-800 border-indigo-500/30";
      case "Aviation":
        return "bg-sky-500/10 text-sky-800 border-sky-500/30";
      case "Technical":
        return "bg-blue-500/10 text-blue-800 border-blue-500/30";
      case "Social":
        return "bg-purple-500/10 text-purple-800 border-purple-500/30";
      default:
        return "bg-surface-container-high text-on-surface-variant border-outline-variant/30";
    }
  };

  const handlePlayAudio = (e: React.MouseEvent, text: string, lang: "en-US" | "es-ES") => {
    e.stopPropagation();
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div
      onClick={() => onSelectTerm && onSelectTerm(term)}
      className="rounded-2xl p-5 border border-outline-variant/30 bg-surface-container-lowest shadow-2xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between gap-4 group cursor-pointer select-text relative"
    >
      <div className="flex flex-col gap-3">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Clickable POS text without box or question mark */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onOpenPosLegend) onOpenPosLegend();
                }}
                className="text-xs font-bold font-mono text-on-surface-variant hover:text-primary hover:underline transition-colors cursor-pointer"
                title={language === "es" ? "Ver Leyenda Gramatical (POS)" : "View Grammar & POS Legend"}
              >
                {term.pos}
              </button>

              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${getDomainColor(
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

            <div className="flex items-center gap-1.5 mt-1">
              <h3 className="text-lg font-bold text-on-surface group-hover:text-primary transition-colors">
                {currentTermEng}
              </h3>
              <button
                type="button"
                onClick={(e) => handlePlayAudio(e, currentTermEng, "en-US")}
                className="text-on-surface-variant/70 hover:text-primary p-0.5 rounded transition-colors"
                title="Pronounce"
              >
                <span className="material-symbols-outlined text-[16px]">volume_up</span>
              </button>
            </div>

            {term.altEng && (
              <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">
                <span className="font-bold uppercase text-[10px] tracking-wide opacity-75 mr-1">
                  {language === "es" ? "Var. (EN):" : "Alt (EN):"}
                </span>
                {term.altEng}
              </p>
            )}

            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-sm font-bold text-secondary font-glossary-text">
                → {currentTermSpa}
              </span>
              <button
                type="button"
                onClick={(e) => handlePlayAudio(e, currentTermSpa, "es-ES")}
                className="text-on-surface-variant/70 hover:text-secondary p-0.5 rounded transition-colors"
                title="Pronunciar"
              >
                <span className="material-symbols-outlined text-[15px]">volume_up</span>
              </button>
            </div>

            {term.altSpa && (
              <p className="text-[11px] text-secondary/85 font-medium mt-0.5">
                <span className="font-bold uppercase text-[10px] tracking-wide opacity-75 mr-1">
                  {language === "es" ? "Variantes (ES):" : "Alt (ES):"}
                </span>
                {term.altSpa}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => onToggleQuickGlossary && onToggleQuickGlossary(term.id)}
              className="p-1.5 text-on-surface-variant hover:text-secondary rounded-full transition-colors cursor-pointer"
              title={
                term.isQuickPinned
                  ? language === "es"
                    ? "En Glosario Rápido (click para quitar)"
                    : "In Quick Glossary (click to remove)"
                  : language === "es"
                  ? "Agregar a Mi Glosario Rápido"
                  : "Add to My Quick Glossary"
              }
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  term.isQuickPinned ? "text-secondary fill-current font-bold" : ""
                }`}
              >
                {term.isQuickPinned ? "bookmark" : "bookmark_add"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite && onToggleFavorite(term.id)}
              className="p-1.5 text-on-surface-variant hover:text-amber-500 rounded-full transition-colors cursor-pointer"
              title="Toggle Favorite"
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  term.isFavorite ? "text-amber-500 fill-current" : ""
                }`}
              >
                star
              </span>
            </button>
          </div>
        </div>

        {/* Multi-Context Domain Tabs */}
        {hasContexts && (
          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
            <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mr-1 shrink-0">
              {t("multiContextTitle", language)}:
            </span>
            {term.contextualDefinitions!.map((ctx, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedContextIdx(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 border ${
                  selectedContextIdx === idx
                    ? "bg-secondary text-on-secondary border-secondary shadow-2xs"
                    : "bg-surface-container text-on-surface-variant border-outline-variant/30 hover:bg-surface-container-high"
                }`}
              >
                {ctx.domain}
              </button>
            ))}
          </div>
        )}

        {/* Definition */}
        <p className="text-xs text-on-surface-variant leading-relaxed">
          {currentDefinition}
        </p>

        {/* Example Context Sentences */}
        {((activeCtx?.contextSentenceEng || term.contextSentenceEng) || (activeCtx?.contextSentenceSpa || term.contextSentenceSpa)) && (
          <div className="bg-surface-container/40 p-3 rounded-xl border border-outline-variant/20 flex flex-col gap-1 text-xs">
            <span className="text-[10px] font-bold text-on-surface-variant/80 uppercase">
              {language === "es" ? "Ejemplo de Contexto" : "Context Usage Example"}:
            </span>
            {(activeCtx?.contextSentenceEng || term.contextSentenceEng) && (
              <p className="text-on-surface italic font-serif">
                "{activeCtx?.contextSentenceEng || term.contextSentenceEng}"
              </p>
            )}
            {(activeCtx?.contextSentenceSpa || term.contextSentenceSpa) && (
              <p className="text-secondary italic font-serif">
                "{activeCtx?.contextSentenceSpa || term.contextSentenceSpa}"
              </p>
            )}
          </div>
        )}

        {/* Warning Badge if any */}
        {term.warning && (
          <div className="bg-error-container/20 border border-error/30 text-on-error-container p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-error">warning</span>
            {term.warning}
          </div>
        )}

        {/* Tags */}
        {term.tags && (
          <div className="flex flex-wrap gap-1 mt-1">
            {term.tags.map((tag, i) => (
              <span
                key={i}
                className="bg-surface-container px-2 py-0.5 rounded text-[10px] font-mono font-medium text-on-surface-variant"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
