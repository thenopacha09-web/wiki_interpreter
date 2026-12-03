import React, { useState } from "react";
import { Term, UserRole, AppLanguage } from "../types";
import { MultiContextTermCard } from "../components/MultiContextTermCard";
import { t } from "../data/translations";

interface LawEnforcementDomainViewProps {
  lawEnforcementTerms: Term[];
  onToggleFavorite: (termId: string) => void;
  onToggleQuickGlossary?: (termId: string) => void;
  onSelectTerm?: (term: Term) => void;
  onOpenAddTerm: () => void;
  onOpenExport: () => void;
  onOpenAiAssistant: () => void;
  userRole: UserRole;
  language: AppLanguage;
  globalSearchQuery?: string;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onOpenPosLegend?: () => void;
}

export const LawEnforcementDomainView: React.FC<LawEnforcementDomainViewProps> = ({
  lawEnforcementTerms,
  onToggleFavorite,
  onToggleQuickGlossary,
  onSelectTerm,
  onOpenAddTerm,
  onOpenExport,
  onOpenAiAssistant,
  userRole,
  language,
  globalSearchQuery = "",
  onSuggestEdit,
  onAdminEdit,
  onOpenPosLegend,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activePosFilter, setActivePosFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const effectiveSearch = (searchTerm || globalSearchQuery).trim().toLowerCase();

  const filteredTerms = lawEnforcementTerms.filter((t) => {
    const matchesSearch =
      !effectiveSearch ||
      t.termEng.toLowerCase().includes(effectiveSearch) ||
      t.termSpa.toLowerCase().includes(effectiveSearch) ||
      (t.altEng && t.altEng.toLowerCase().includes(effectiveSearch)) ||
      (t.altSpa && t.altSpa.toLowerCase().includes(effectiveSearch)) ||
      (t.definition && t.definition.toLowerCase().includes(effectiveSearch));

    if (activePosFilter === "ALL") return matchesSearch;
    return matchesSearch && t.pos.includes(activePosFilter);
  });

  return (
    <div className="flex flex-col w-full min-h-screen pb-16">
      <div className="flex flex-col w-full max-w-7xl mx-auto relative px-6 md:px-8">
        {/* Header Area */}
        <div className="pt-6 pb-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full">
            <nav className="flex items-center gap-1.5 text-xs text-secondary font-medium">
              <span className="hover:underline cursor-pointer">{t("dashboard", language)}</span>
              <span className="text-on-surface-variant opacity-50">/</span>
              <span className="text-on-surface-variant font-semibold">{t("domainLawEnforcement", language)}</span>
            </nav>
          </div>

          <div className="flex flex-col gap-3 w-full mt-2">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-indigo-800 mb-1 tracking-widest uppercase">
                {t("domainLawEnforcement", language)}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight m-0 p-0 leading-tight flex items-center gap-2">
                <span className="material-symbols-outlined text-indigo-600 text-[30px]">local_police</span>
                {t("lawEnforcementDomainTitle", language)}
              </h1>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-[640px] leading-relaxed">
                {t("lawEnforcementDomainDesc", language)}
              </p>
            </div>

            {/* Row 1: Search, Ask AI, Suggest/Add Term */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full mt-1">
              <div className="relative flex-1 w-full">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[18px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    globalSearchQuery
                      ? (language === "es" ? `Filtrando por: "${globalSearchQuery}"...` : `Filtered by: "${globalSearchQuery}"...`)
                      : (language === "es" ? "Buscar términos policiales y carcelarios (p. ej. Booking, Miranda, Holding cell)..." : "Search police & corrections terms (e.g. Booking, Miranda, Contraband)...")
                  }
                  className="w-full pl-10 pr-3 py-2 bg-surface-container rounded-xl text-sm text-on-surface border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-2xs"
                />
              </div>

              {userRole === "admin" ? (
                <button
                  onClick={onOpenAddTerm}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  {t("addOfficialTerm", language)}
                </button>
              ) : (
                <button
                  onClick={() => onSuggestEdit && lawEnforcementTerms.length > 0 && onSuggestEdit(lawEnforcementTerms[0])}
                  className="px-3.5 py-2 bg-secondary text-on-secondary hover:bg-primary rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">rate_review</span>
                  {t("suggestTerm", language)}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="flex flex-col gap-6 w-full">
          {/* Controls Row */}
          <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-outline-variant/15">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={onOpenExport}
                className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-xl text-xs transition-colors flex items-center gap-1.5 shadow-2xs font-semibold cursor-pointer border border-outline-variant/30"
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                {t("exportGlossary", language)}
              </button>

              <div className="bg-surface-container p-1 rounded-xl flex items-center gap-1 border border-outline-variant/20">
                <button
                  onClick={() => setViewMode("cards")}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === "cards" ? "bg-surface-container-lowest text-primary shadow-2xs" : "text-on-surface-variant"
                  }`}
                  title="Cards View"
                >
                  <span className="material-symbols-outlined text-[18px]">grid_view</span>
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === "table" ? "bg-surface-container-lowest text-primary shadow-2xs" : "text-on-surface-variant"
                  }`}
                  title="Table View"
                >
                  <span className="material-symbols-outlined text-[18px]">table_rows</span>
                </button>
              </div>

              {/* POS Tag Quick Filters */}
              <div className="flex items-center gap-1 overflow-x-auto py-1">
                {["ALL", "N.", "VERB", "ADJ.", "N. PHRASE"].map((pos) => (
                  <button
                    key={pos}
                    onClick={() => setActivePosFilter(pos)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wider transition-all cursor-pointer ${
                      activePosFilter === pos
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            {onOpenPosLegend && (
              <button
                onClick={onOpenPosLegend}
                className="text-xs font-semibold text-secondary hover:text-primary flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">info</span>
                {t("posLegendBtn", language)}
              </button>
            )}
          </div>

          {/* Terms Display */}
          {filteredTerms.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-surface-container-low rounded-2xl border border-outline-variant/30 text-center">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant opacity-40 mb-2">
                local_police
              </span>
              <p className="text-sm font-semibold text-on-surface">
                {language === "es" ? "No se encontraron términos policiales o penitenciarios" : "No police or corrections terms found"}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                {language === "es"
                  ? "Intente con otra búsqueda o agregue un nuevo término al glosario."
                  : "Try another query or add a new term to the police & corrections glossary."}
              </p>
            </div>
          ) : viewMode === "cards" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTerms.map((term) => (
                <MultiContextTermCard
                  key={term.id}
                  term={term}
                  onToggleFavorite={onToggleFavorite}
                  onToggleQuickGlossary={onToggleQuickGlossary}
                  onSelectTerm={onSelectTerm}
                  onSuggestEdit={onSuggestEdit}
                  onAdminEdit={onAdminEdit}
                  userRole={userRole}
                  language={language}
                />
              ))}
            </div>
          ) : (
            <div className="bg-surface-container-low rounded-2xl border border-outline-variant/30 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container text-[11px] font-bold text-on-surface-variant tracking-wider uppercase border-b border-outline-variant/30">
                      <th className="py-3 px-4">English Term</th>
                      <th className="py-3 px-4">Spanish Translation</th>
                      <th className="py-3 px-4">POS</th>
                      <th className="py-3 px-4">Definition & Context</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20 text-xs">
                    {filteredTerms.map((term) => (
                      <tr
                        key={term.id}
                        className="hover:bg-surface-container/60 transition-colors cursor-pointer"
                        onClick={() => onSelectTerm && onSelectTerm(term)}
                      >
                        <td className="py-3 px-4 font-bold text-on-surface">
                          {term.termEng}
                        </td>
                        <td className="py-3 px-4 text-primary font-medium">
                          {term.termSpa}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-1.5 py-0.5 rounded bg-surface-container-high text-[10px] font-semibold text-on-surface-variant">
                            {term.pos}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-on-surface-variant max-w-xs truncate">
                          {term.definition || term.contextSentenceEng || "—"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => onToggleFavorite(term.id)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                term.isFavorite ? "text-amber-500 hover:text-amber-600" : "text-on-surface-variant hover:text-on-surface"
                              }`}
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                {term.isFavorite ? "star" : "star_outline"}
                              </span>
                            </button>
                            {onToggleQuickGlossary && (
                              <button
                                onClick={() => onToggleQuickGlossary(term.id)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  term.isQuickPinned ? "text-secondary hover:text-primary" : "text-on-surface-variant hover:text-on-surface"
                                }`}
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  {term.isQuickPinned ? "bookmark_added" : "bookmark_add"}
                                </span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
