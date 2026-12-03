import React, { useState } from "react";
import { Term, UserRole, AppLanguage } from "../types";
import { MultiContextTermCard } from "../components/MultiContextTermCard";
import { t } from "../data/translations";

interface ExploreViewProps {
  allTerms: Term[];
  onToggleFavorite: (termId: string) => void;
  onToggleQuickGlossary?: (termId: string) => void;
  onSelectTerm?: (term: Term) => void;
  onOpenAddTerm: () => void;
  onOpenAiAssistant: () => void;
  globalSearchQuery: string;
  userRole: UserRole;
  language: AppLanguage;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onOpenPosLegend?: () => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  allTerms,
  onToggleFavorite,
  onToggleQuickGlossary,
  onSelectTerm,
  onOpenAddTerm,
  onOpenAiAssistant,
  globalSearchQuery,
  userRole,
  language,
  onSuggestEdit,
  onAdminEdit,
  onOpenPosLegend,
}) => {
  const [activeDomain, setActiveDomain] = useState<string>("ALL");
  const [localSearch, setLocalSearch] = useState(globalSearchQuery);

  const query = (localSearch || globalSearchQuery).trim().toLowerCase();

  const filtered = allTerms.filter((t) => {
    const matchesDomain = activeDomain === "ALL" || t.domain.toUpperCase() === activeDomain.toUpperCase();
    const matchesQuery =
      !query ||
      t.termEng.toLowerCase().includes(query) ||
      t.termSpa.toLowerCase().includes(query) ||
      (t.altEng && t.altEng.toLowerCase().includes(query)) ||
      (t.altSpa && t.altSpa.toLowerCase().includes(query)) ||
      (t.definition && t.definition.toLowerCase().includes(query));
    return matchesDomain && matchesQuery;
  });

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
            {t("explore", language)}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-1">
            {t("exploreTitle", language)}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-xl">
            {t("exploreDesc", language)}
          </p>
        </div>

        <div className="flex gap-2">
          {userRole === "admin" ? (
            <button
              onClick={onOpenAddTerm}
              className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shadow-xs hover:bg-amber-700 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add</span> {t("addOfficialTerm", language)}
            </button>
          ) : (
            <button
              onClick={onOpenAddTerm}
              className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-semibold flex items-center gap-1 shadow-xs hover:bg-primary-container cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">rate_review</span> {t("suggestTerm", language)}
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Header */}
      <div className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xs">
        <div className="relative w-full md:w-96">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={
              globalSearchQuery
                ? (language === "es" ? `Filtrando por: "${globalSearchQuery}"...` : `Filtered by: "${globalSearchQuery}"...`)
                : t("searchPlaceholder", language)
            }
            className="w-full bg-surface-container pl-10 pr-3 py-2 rounded-xl text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { id: "ALL", labelEn: "All", labelEs: "Todos" },
            { id: "LEGAL", labelEn: "Legal", labelEs: "Legal" },
            { id: "MEDICAL", labelEn: "Medical", labelEs: "Médico" },
            { id: "FINANCIAL", labelEn: "Financial", labelEs: "Financiero" },
            { id: "INSURANCE", labelEn: "Insurance", labelEs: "Seguros" },
            { id: "EMERGENCY", labelEn: "Emergency 911", labelEs: "911 / Emergencias" },
            { id: "LAW ENFORCEMENT", labelEn: "Police & Jail", labelEs: "Policía y Cárcel" },
            { id: "AVIATION", labelEn: "Aviation", labelEs: "Aviación" },
            { id: "SOCIAL", labelEn: "Social", labelEs: "Social" },
            { id: "TECHNICAL", labelEn: "Technical", labelEs: "Técnico" },
            { id: "GENERAL", labelEn: "General", labelEs: "General" },
          ].map((dom) => (
            <button
              key={dom.id}
              onClick={() => setActiveDomain(dom.id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeDomain === dom.id
                  ? "bg-primary text-on-primary shadow-2xs"
                  : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {language === "es" ? dom.labelEs : dom.labelEn}
            </button>
          ))}

          {onOpenPosLegend && (
            <button
              onClick={onOpenPosLegend}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-secondary/10 hover:bg-secondary/20 text-secondary border border-secondary/30 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
              title={language === "es" ? "Abrir Leyenda Gramatical y Abreviaturas" : "Open Grammar & POS Legend"}
            >
              <span className="material-symbols-outlined text-[15px]">menu_book</span>
              <span>{t("posLegendBtn", language)}</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Context Terms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((term) => (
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
    </div>
  );
};
