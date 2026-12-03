import React, { useState } from "react";
import { Term, UserRole, AppLanguage } from "../types";
import { MultiContextTermCard } from "../components/MultiContextTermCard";
import { t } from "../data/translations";

interface SocialDomainViewProps {
  socialTerms: Term[];
  onToggleFavorite: (termId: string) => void;
  onToggleQuickGlossary?: (termId: string) => void;
  onSelectTerm?: (term: Term) => void;
  onOpenAddTerm: () => void;
  onOpenExport: () => void;
  onOpenAiAssistant?: () => void;
  userRole: UserRole;
  language: AppLanguage;
  globalSearchQuery?: string;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onOpenPosLegend?: () => void;
}

export const SocialDomainView: React.FC<SocialDomainViewProps> = ({
  socialTerms,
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

  const filteredTerms = socialTerms.filter((t) => {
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
              <span className="text-on-surface-variant font-semibold">{t("domainSocial", language)}</span>
            </nav>
          </div>

          <div className="flex flex-col gap-3 w-full mt-2">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-purple-800 mb-1 tracking-widest uppercase">
                {t("domainSocial", language)}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight m-0 p-0 leading-tight">
                {t("socialDomainTitle", language)}
              </h1>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-[620px] leading-relaxed">
                {t("socialDomainDesc", language)}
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
                      : (language === "es" ? "Buscar términos de trabajo social y beneficios..." : "Search social work & welfare terms...")
                  }
                  className="w-full pl-10 pr-3 py-2 bg-surface-container rounded-xl text-sm text-on-surface border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all shadow-2xs"
                />
              </div>

              {userRole === "admin" ? (
                <button
                  onClick={onOpenAddTerm}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  {t("addOfficialTerm", language)}
                </button>
              ) : (
                <button
                  onClick={() => onSuggestEdit && onSuggestEdit(socialTerms[0])}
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
          {/* Secondary Controls Row */}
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
                    viewMode === "cards"
                      ? "bg-surface-container-lowest text-primary shadow-2xs"
                      : "text-on-surface-variant"
                  }`}
                  title="Cards View"
                >
                  <span className="material-symbols-outlined text-[18px]">grid_view</span>
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === "table"
                      ? "bg-surface-container-lowest text-primary shadow-2xs"
                      : "text-on-surface-variant"
                  }`}
                  title="Table View"
                >
                  <span className="material-symbols-outlined text-[18px]">table_rows</span>
                </button>
              </div>

              {/* POS Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {["ALL", "N.", "N. PHRASE", "VERB"].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActivePosFilter(filter)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      activePosFilter === filter
                        ? "bg-purple-700 text-white font-bold"
                        : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    {filter === "ALL" ? (language === "es" ? "Todos los tipos" : "All Types") : filter}
                  </button>
                ))}
              </div>

              {/* POS Legend Button */}
              {onOpenPosLegend && (
                <button
                  onClick={onOpenPosLegend}
                  className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-purple-500/10 hover:bg-purple-500/20 text-purple-900 border border-purple-500/30 transition-colors flex items-center gap-1 cursor-pointer"
                  title={language === "es" ? "Abrir Leyenda Gramatical y Abreviaturas" : "Open Grammar & POS Legend"}
                >
                  <span className="material-symbols-outlined text-[15px]">menu_book</span>
                  <span>{t("posLegendBtn", language)}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono bg-purple-500/10 text-purple-900 px-2.5 py-1 rounded-lg font-bold">
                {filteredTerms.length} {language === "es" ? "términos" : "terms"}
              </span>
            </div>
          </div>

          {/* Cards or Table */}
          {viewMode === "cards" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTerms.map((term) => (
                <MultiContextTermCard
                  key={term.id}
                  term={term}
                  userRole={userRole}
                  language={language}
                  onToggleFavorite={onToggleFavorite}
                  onToggleQuickGlossary={onToggleQuickGlossary || onToggleFavorite}
                  onSelectTerm={onSelectTerm}
                  onSuggestEdit={onSuggestEdit}
                  onAdminEdit={onAdminEdit}
                  onOpenPosLegend={onOpenPosLegend}
                />
              ))}
            </div>
          ) : (
            <div className="w-full bg-surface-container-lowest rounded-2xl shadow-xs overflow-hidden flex flex-col border border-outline-variant/30">
              <div className="grid grid-cols-[1.5fr_1.5fr_0.8fr_2fr] gap-3 px-4 py-2.5 bg-purple-900 text-white text-[11px] font-bold tracking-wider sticky top-16 z-20 uppercase">
                <div>TERM (ENG)</div>
                <div>TERM (SPA)</div>
                <div>POS</div>
                <div>DEFINITIONS &amp; CONTEXT</div>
              </div>

              <div className="flex flex-col bg-surface-container-lowest divide-y divide-outline-variant/20">
                {filteredTerms.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => onSelectTerm && onSelectTerm(t)}
                    className="grid grid-cols-[1.5fr_1.5fr_0.8fr_2fr] gap-3 px-4 py-3 hover:bg-surface-container-low transition-colors group relative cursor-pointer"
                    title={language === "es" ? "Click para ver detalles del término" : "Click to view term details"}
                  >
                    <div className="font-glossary-text text-sm sm:text-base text-on-surface font-semibold hover:text-primary">
                      {t.termEng}
                    </div>
                    <div className="font-glossary-text text-sm sm:text-base text-purple-800 font-medium">
                      {t.termSpa}
                    </div>
                    <div className="text-[10px] font-bold text-on-surface-variant uppercase mt-0.5">
                      {t.pos}
                    </div>
                    <div className="text-xs text-on-surface-variant leading-relaxed">
                      <p>{t.definition}</p>
                      {t.contextSentenceEng && (
                        <p className="text-[11px] italic text-on-surface-variant/80 mt-1">
                          "{t.contextSentenceEng}"
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
