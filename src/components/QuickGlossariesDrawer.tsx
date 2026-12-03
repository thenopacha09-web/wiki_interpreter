import React, { useState } from "react";
import { Term, AppLanguage } from "../types";

interface QuickGlossariesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  allTerms: Term[];
  onTogglePin?: (termId: string) => void;
  onAddQuickTerm?: (termEng: string, termSpa: string, domainStr: string) => void;
  onSelectTerm?: (term: Term) => void;
  language?: AppLanguage;
}

export const QuickGlossariesDrawer: React.FC<QuickGlossariesDrawerProps> = ({
  isOpen,
  onClose,
  allTerms,
  onTogglePin,
  onSelectTerm,
  language = "en",
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDomain, setSelectedDomain] = useState<string>("All");
  const [expandedTermId, setExpandedTermId] = useState<string | null>(null);

  if (!isOpen) return null;

  // Filter only terms that are saved/pinned in Quick Glossary
  const quickTerms = allTerms.filter((t) => t.isQuickPinned);

  const filtered = quickTerms.filter((t) => {
    const matchesDomain = selectedDomain === "All" || t.domain === selectedDomain;
    const matchesSearch =
      t.termEng.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.termSpa.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.definition && t.definition.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.altSpa && t.altSpa.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesDomain && matchesSearch;
  });

  const toggleExpand = (id: string) => {
    setExpandedTermId((prev) => (prev === id ? null : id));
  };

  const getDomainBadgeColor = (dom: string) => {
    switch (dom) {
      case "Legal":
        return "bg-amber-500/15 text-amber-900 border-amber-500/30";
      case "Medical":
        return "bg-rose-500/15 text-rose-900 border-rose-500/30";
      case "Financial":
        return "bg-emerald-500/15 text-emerald-900 border-emerald-500/30";
      case "Social":
        return "bg-purple-500/15 text-purple-900 border-purple-500/30";
      case "Technical":
        return "bg-blue-500/15 text-blue-900 border-blue-500/30";
      default:
        return "bg-surface-container-high text-on-surface-variant border-outline-variant/30";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-surface-container-lowest w-full max-w-4xl rounded-t-3xl shadow-2xl border-t border-outline-variant/30 flex flex-col max-h-[88vh] animate-in slide-in-from-bottom duration-300 overflow-hidden">
        
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-outline-variant/20 flex items-center justify-between gap-3 bg-surface-container-low/90 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-secondary/15 text-secondary rounded-2xl">
              <span className="material-symbols-outlined text-[22px]">bookmarks</span>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg text-on-surface">
                  {language === "es" ? "Glosario Rápido" : "Quick Glossary"}
                </h3>
                <span className="text-xs font-bold bg-secondary/15 text-secondary px-2.5 py-0.5 rounded-full font-mono">
                  {quickTerms.length} {language === "es" ? "términos fijados" : "pinned terms"}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {language === "es"
                  ? "Consulta de terminología fijada para llamadas e interpretaciones en vivo."
                  : "Instant reference panel for pinned terms during live interpreting calls."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer shrink-0"
              title="Close"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Live Filter Bar & Domain Chips */}
        <div className="p-4 border-b border-outline-variant/20 bg-surface-container-lowest flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === "es"
                  ? "Filtrado rápido en vivo por término, traducción o significado..."
                  : "Quick live filter by term, translation, or keyword..."
              }
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 pl-10 text-xs sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary font-medium"
              autoFocus
            />
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 top-2.5 pointer-events-none">
              search
            </span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">cancel</span>
              </button>
            )}
          </div>

          {/* Domain Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {["All", "General", "Legal", "Medical", "Financial", "Social", "Technical"].map((dom) => (
              <button
                key={dom}
                onClick={() => setSelectedDomain(dom)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                  selectedDomain === dom
                    ? "bg-secondary text-on-secondary border-secondary shadow-2xs"
                    : "bg-surface-container text-on-surface-variant border-outline-variant/30 hover:bg-surface-container-high"
                }`}
              >
                {dom === "All" ? (language === "es" ? "Todos" : "All") : dom}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Terms Single List */}
        <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-2.5 min-h-[340px]">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-on-surface-variant/70">
              <span className="material-symbols-outlined text-[48px] mb-2 text-secondary opacity-60">bookmark_add</span>
              <p className="text-base font-bold text-on-surface">
                {quickTerms.length === 0
                  ? (language === "es" ? "Su Glosario Rápido está listo" : "Your Quick Glossary is ready")
                  : (language === "es" ? "Sin coincidencias con el filtro" : "No terms match your filter")}
              </p>
              <p className="text-xs max-w-md mt-1 leading-relaxed text-on-surface-variant">
                {language === "es"
                  ? "Guarde cualquier término en cualquier dominio o vista usando el icono de marcador (bookmark), o agregue términos personalizados con el botón superior."
                  : "Bookmark any term across domains or search results to keep it pinned for instant reference during live sessions, or add custom terms above."}
              </p>
            </div>
          ) : (
            filtered.map((t) => {
              const isExpanded = expandedTermId === t.id;
              return (
                <div
                  key={t.id}
                  className={`rounded-2xl border transition-all ${
                    isExpanded
                      ? "bg-surface-container-lowest border-secondary ring-2 ring-secondary/20 shadow-md"
                      : "bg-surface-container-low/70 border-outline-variant/25 hover:border-outline-variant/60"
                  }`}
                >
                  {/* Clickable Header Row */}
                  <div
                    onClick={() => toggleExpand(t.id)}
                    className="p-3.5 flex items-center justify-between gap-3 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border shrink-0 ${getDomainBadgeColor(t.domain)}`}>
                        {t.domain}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="font-glossary-text font-bold text-on-surface text-sm sm:text-base">
                          {t.termEng}
                        </span>
                        <span className="text-secondary font-bold text-xs sm:text-sm font-glossary-text">
                          → {t.termSpa}
                        </span>
                        {t.altSpa && (
                          <span className="text-[11px] text-on-surface-variant font-medium hidden md:inline">
                            ({t.altSpa})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onTogglePin) onTogglePin(t.id);
                        }}
                        className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-lg transition-colors cursor-pointer"
                        title={language === "es" ? "Quitar del Glosario Rápido" : "Remove from Quick Glossary"}
                      >
                        <span className="material-symbols-outlined text-[20px] text-secondary hover:text-error">
                          bookmark_remove
                        </span>
                      </button>

                      <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
                        {isExpanded ? "expand_less" : "expand_more"}
                      </span>
                    </div>
                  </div>

                  {/* Deployed Meaning / Details */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-outline-variant/15 flex flex-col gap-2.5 text-xs animate-in fade-in duration-150">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-on-surface-variant">
                          POS: {t.pos}
                        </span>
                        {t.warning && (
                          <span className="bg-error-container/20 text-on-error-container border border-error/30 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px] text-error">warning</span>
                            {t.warning}
                          </span>
                        )}
                      </div>

                      <p className="text-on-surface leading-relaxed font-medium">
                        {t.definition}
                      </p>

                      {t.contextSentenceEng && (
                        <div className="bg-surface-container/40 p-3 rounded-xl border border-outline-variant/20 flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-on-surface-variant uppercase">
                            {language === "es" ? "Ejemplo de Contexto:" : "Context Example:"}
                          </span>
                          <p className="text-on-surface italic">"{t.contextSentenceEng}"</p>
                          <p className="text-secondary italic">"{t.contextSentenceSpa}"</p>
                        </div>
                      )}

                      {t.contextualDefinitions && t.contextualDefinitions.length > 0 && (
                        <div className="mt-1 flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-on-surface-variant uppercase">
                            {language === "es" ? "Variaciones por Dominio:" : "Domain Context Variations:"}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {t.contextualDefinitions.map((ctx, i) => (
                              <div
                                key={i}
                                className="p-2.5 bg-surface-container rounded-xl border border-outline-variant/20 flex flex-col gap-0.5"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-primary text-[10px] uppercase">
                                    {ctx.domain}
                                  </span>
                                  <span className="font-semibold text-secondary text-xs">
                                    {ctx.termSpa}
                                  </span>
                                </div>
                                <p className="text-[11px] text-on-surface-variant leading-snug">
                                  {ctx.definition}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {onSelectTerm && (
                        <div className="pt-2 flex justify-end">
                          <button
                            onClick={() => {
                              onSelectTerm(t);
                              onClose();
                            }}
                            className="text-secondary hover:text-primary font-bold text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <span>{language === "es" ? "Ir al dominio principal" : "Open in domain view"}</span>
                            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
