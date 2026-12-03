import React, { useState } from "react";
import { Term, UserRole, AppLanguage } from "../types";
import { MultiContextTermCard } from "../components/MultiContextTermCard";
import { t } from "../data/translations";

interface TecnicoDomainViewProps {
  tecnicoTerms?: Term[];
  onOpenAddTerm: () => void;
  onOpenAiAssistant: () => void;
  onOpenExport?: () => void;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onToggleFavorite?: (termId: string) => void;
  onToggleQuickGlossary?: (termId: string) => void;
  onSelectTerm?: (term: Term) => void;
  userRole?: UserRole;
  language?: AppLanguage;
  globalSearchQuery?: string;
  onOpenPosLegend?: () => void;
}

export const TecnicoDomainView: React.FC<TecnicoDomainViewProps> = ({
  tecnicoTerms = [],
  onOpenAddTerm,
  onOpenAiAssistant,
  onOpenExport,
  onSuggestEdit,
  onAdminEdit,
  onToggleFavorite,
  onToggleQuickGlossary,
  onSelectTerm,
  userRole = "community",
  language = "en" as AppLanguage,
  globalSearchQuery = "",
  onOpenPosLegend,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const defaultTerms: Term[] = [
    {
      id: "tech-1",
      domain: "Technical",
      glossaryId: "tech-1",
      termEng: "SCADA (Supervisory Control and Data Acquisition)",
      termSpa: "SCADA (Control Supervisorio y Adquisición de Datos)",
      pos: "N. ACCRONYM",
      definition: "A system of software and hardware elements that allows industrial organizations to control industrial processes locally or at remote locations.",
      tags: ["INDUSTRIAL", "ENGINEERING"],
    },
    {
      id: "tech-2",
      domain: "Technical",
      glossaryId: "tech-2",
      termEng: "Substation Transformer",
      termSpa: "Transformador de subestación",
      pos: "N. PHRASE",
      definition: "An electrical device that transfers electrical energy between two or more circuits through electromagnetic induction.",
      tags: ["ENERGY", "ELECTRICAL"],
    },
    {
      id: "tech-3",
      domain: "Technical",
      glossaryId: "tech-3",
      termEng: "Actuator Valve",
      termSpa: "Válvula actuadora",
      pos: "N. PHRASE",
      definition: "A mechanism that controls the flow of fluids in industrial automation.",
      tags: ["AUTOMATION", "MECHANICAL"],
    },
  ];

  const termsList = tecnicoTerms.length > 0 ? tecnicoTerms : defaultTerms;
  const effectiveSearch = (searchTerm || globalSearchQuery).trim().toLowerCase();

  const filteredTerms = termsList.filter(
    (item) =>
      !effectiveSearch ||
      item.termEng.toLowerCase().includes(effectiveSearch) ||
      item.termSpa.toLowerCase().includes(effectiveSearch) ||
      ("altEng" in item && item.altEng && item.altEng.toLowerCase().includes(effectiveSearch)) ||
      ("altSpa" in item && item.altSpa && item.altSpa.toLowerCase().includes(effectiveSearch)) ||
      item.definition.toLowerCase().includes(effectiveSearch)
  );

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      {/* Header Area */}
      <div className="flex flex-col gap-3 w-full">
        <div className="flex flex-col">
          <span className="font-label-caps text-[11px] font-bold text-secondary uppercase tracking-wider">
            {t("domainTechnical", language)}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-1 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[30px]">precision_manufacturing</span>
            {t("technicalDomainTitle", language)}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-xl">
            {t("technicalDomainDesc", language)}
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
                  : (language === "es" ? "Buscar términos técnicos..." : "Search technical terms...")
              }
              className="w-full pl-10 pr-3 py-2 bg-surface-container rounded-xl text-sm text-on-surface border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary transition-all shadow-2xs"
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
              onClick={() => onSuggestEdit && onSuggestEdit(termsList[0])}
              className="px-3.5 py-2 bg-secondary text-on-secondary hover:bg-primary rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">rate_review</span>
              {t("suggestTerm", language)}
            </button>
          )}
        </div>
      </div>

      {/* Secondary Controls Row */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-outline-variant/15">
        <div className="flex items-center gap-2 flex-wrap">
          {onOpenExport && (
            <button
              onClick={onOpenExport}
              className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-xl text-xs transition-colors flex items-center gap-1.5 shadow-2xs font-semibold cursor-pointer border border-outline-variant/30"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              {t("exportGlossary", language)}
            </button>
          )}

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

          {/* POS Legend Button */}
          {onOpenPosLegend && (
            <button
              onClick={onOpenPosLegend}
              className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 transition-colors flex items-center gap-1 cursor-pointer"
              title={language === "es" ? "Abrir Leyenda Gramatical y Abreviaturas" : "Open Grammar & POS Legend"}
            >
              <span className="material-symbols-outlined text-[15px]">menu_book</span>
              <span>{t("posLegendBtn", language)}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono bg-surface-container-high px-2.5 py-1 rounded-lg text-on-surface-variant font-bold">
            {filteredTerms.length} {language === "es" ? "términos" : "terms"}
          </span>
        </div>
      </div>

      {/* Terms Display */}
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
          <div className="grid grid-cols-[1.5fr_1.5fr_0.8fr_2fr] gap-3 px-4 py-2.5 bg-primary text-on-primary text-[11px] font-bold tracking-wider uppercase">
            <div>TECHNICAL TERM (ENG)</div>
            <div>TÉRMINO TÉCNICO (SPA)</div>
            <div>POS</div>
            <div>DEFINITION</div>
          </div>
          <div className="flex flex-col divide-y divide-outline-variant/20">
            {filteredTerms.map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTerm && onSelectTerm(t)}
                className="grid grid-cols-[1.5fr_1.5fr_0.8fr_2fr] gap-3 px-4 py-3 hover:bg-surface-container-low transition-colors cursor-pointer"
                title={language === "es" ? "Click para ver detalles del término" : "Click to view term details"}
              >
                <div className="font-glossary-text text-sm font-semibold text-on-surface hover:text-primary">{t.termEng}</div>
                <div className="font-glossary-text text-sm text-secondary font-medium">{t.termSpa}</div>
                <div className="text-[10px] font-bold text-on-surface-variant uppercase">{t.pos}</div>
                <div className="text-xs text-on-surface-variant leading-relaxed">{t.definition}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
