import React, { useState } from "react";
import { GlossarySpace, Term, UserRole, AppLanguage } from "../types";
import { MultiContextTermCard } from "../components/MultiContextTermCard";
import { t } from "../data/translations";

interface MedicalDomainViewProps {
  glossaries: GlossarySpace[];
  medicalTerms: Term[];
  onOpenAddTerm: () => void;
  onOpenExport?: () => void;
  onOpenAiAssistant: () => void;
  userRole: UserRole;
  language: AppLanguage;
  globalSearchQuery?: string;
  onToggleFavorite?: (termId: string) => void;
  onToggleQuickGlossary?: (termId: string) => void;
  onSelectTerm?: (term: Term) => void;
  onSuggestEdit?: (term: Term) => void;
  onAdminEdit?: (term: Term) => void;
  onOpenPosLegend?: () => void;
}

export const MedicalDomainView: React.FC<MedicalDomainViewProps> = ({
  glossaries,
  medicalTerms,
  onOpenAddTerm,
  onOpenExport,
  onOpenAiAssistant,
  userRole,
  language,
  globalSearchQuery = "",
  onToggleFavorite,
  onToggleQuickGlossary,
  onSelectTerm,
  onSuggestEdit,
  onAdminEdit,
  onOpenPosLegend,
}) => {
  const [spaceFilter, setSpaceFilter] = useState("");
  const [viewDisplayMode, setViewDisplayMode] = useState<"cards" | "table" | "spaces">("cards");

  const effectiveSearch = (spaceFilter || globalSearchQuery).trim().toLowerCase();

  const medicalSpaces = glossaries.filter((g) => g.domain === "Medical");
  const filteredSpaces = medicalSpaces.filter(
    (g) =>
      !effectiveSearch ||
      g.title.toLowerCase().includes(effectiveSearch) ||
      g.titleSpa.toLowerCase().includes(effectiveSearch)
  );

  const filteredTerms = medicalTerms.filter(
    (t) =>
      !effectiveSearch ||
      t.termEng.toLowerCase().includes(effectiveSearch) ||
      t.termSpa.toLowerCase().includes(effectiveSearch) ||
      (t.altEng && t.altEng.toLowerCase().includes(effectiveSearch)) ||
      (t.altSpa && t.altSpa.toLowerCase().includes(effectiveSearch)) ||
      t.definition.toLowerCase().includes(effectiveSearch)
  );

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      {/* Header & Row 1: Search + Ask AI + Suggest/Add Term */}
      <div className="flex flex-col gap-3">
        <div>
          <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
            {t("domainMedical", language)}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-1 flex items-center gap-2">
            <span className="material-symbols-outlined text-rose-600 text-[30px]">medical_services</span>
            {t("medicalDomainTitle", language)}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-xl">
            {t("medicalDomainDesc", language)}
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
              value={spaceFilter}
              onChange={(e) => setSpaceFilter(e.target.value)}
              placeholder={
                globalSearchQuery
                  ? (language === "es" ? `Filtrando por: "${globalSearchQuery}"...` : `Filtered by: "${globalSearchQuery}"...`)
                  : (language === "es" ? "Buscar términos médicos, fármacos o protocolos..." : "Search medical terms, drugs, or protocols...")
              }
              className="w-full pl-10 pr-3 py-2 bg-surface-container rounded-xl text-sm text-on-surface border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all shadow-2xs"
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
              onClick={() => onSuggestEdit && onSuggestEdit(medicalTerms[0])}
              className="px-3.5 py-2 bg-secondary text-on-secondary hover:bg-primary rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">rate_review</span>
              {t("suggestTerm", language)}
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Secondary Controls Row (Export + View Modes) */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-outline-variant/15">
        <div className="flex items-center gap-2 flex-wrap">
          {onOpenExport && (
            <button
              onClick={onOpenExport}
              className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs border border-outline-variant/30 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              {t("exportGlossary", language)}
            </button>
          )}

          <div className="bg-surface-container p-1 rounded-xl flex items-center gap-1 border border-outline-variant/20">
            <button
              onClick={() => setViewDisplayMode("cards")}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewDisplayMode === "cards" ? "bg-surface-container-lowest text-primary shadow-2xs" : "text-on-surface-variant"
              }`}
              title="Cards View"
            >
              <span className="material-symbols-outlined text-[18px]">grid_view</span>
            </button>
            <button
              onClick={() => setViewDisplayMode("table")}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewDisplayMode === "table" ? "bg-surface-container-lowest text-primary shadow-2xs" : "text-on-surface-variant"
              }`}
              title="Table View"
            >
              <span className="material-symbols-outlined text-[18px]">table_rows</span>
            </button>
            <button
              onClick={() => setViewDisplayMode("spaces")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewDisplayMode === "spaces" ? "bg-surface-container-lowest text-rose-700 shadow-2xs" : "text-on-surface-variant"
              }`}
            >
              {language === "es" ? "Espacios" : "Spaces"} ({filteredSpaces.length})
            </button>
          </div>

          {/* POS Legend Button */}
          {onOpenPosLegend && (
            <button
              onClick={onOpenPosLegend}
              className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-900 border border-rose-500/30 transition-colors flex items-center gap-1 cursor-pointer"
              title={language === "es" ? "Abrir Leyenda Gramatical y Abreviaturas" : "Open Grammar & POS Legend"}
            >
              <span className="material-symbols-outlined text-[15px]">menu_book</span>
              <span>{t("posLegendBtn", language)}</span>
            </button>
          )}
        </div>

        <div className="text-xs font-mono bg-surface-container px-2.5 py-1 rounded-lg text-on-surface-variant font-bold">
          {filteredTerms.length} {language === "es" ? "términos" : "terms"}
        </div>
      </div>

      {/* Render Mode */}
      {viewDisplayMode === "cards" ? (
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
      ) : viewDisplayMode === "table" ? (
        <div className="w-full bg-surface-container-lowest rounded-2xl shadow-xs overflow-hidden flex flex-col border border-outline-variant/30">
          <div className="grid grid-cols-[1.5fr_1.5fr_0.8fr_2fr] gap-3 px-4 py-2.5 bg-rose-800 text-white text-[11px] font-bold tracking-wider uppercase">
            <div>MEDICAL TERM (ENG)</div>
            <div>TÉRMINO (SPA)</div>
            <div>POS</div>
            <div>DEFINITION &amp; CLINICAL CONTEXT</div>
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredSpaces.map((space) => (
            <div
              key={space.id}
              className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/30 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group hover:-translate-y-0.5"
            >
              <div>
                {space.imageUrl ? (
                  <div className="w-full h-36 rounded-xl overflow-hidden mb-3 bg-surface-container relative">
                    <img
                      src={space.imageUrl}
                      alt={space.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ) : (
                  <div className="w-full h-24 rounded-xl mb-3 bg-rose-500/10 flex items-center justify-center text-rose-700">
                    <span className="material-symbols-outlined text-[40px]">medical_services</span>
                  </div>
                )}

                <h3 className="text-base font-semibold text-on-surface group-hover:text-primary transition-colors">
                  {space.title}
                </h3>
                <p className="font-glossary-text text-sm text-secondary font-medium mb-2">
                  {space.titleSpa}
                </p>
                <p className="text-xs text-on-surface-variant line-clamp-2 mb-3">
                  {space.description}
                </p>
              </div>

              <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant font-medium">
                <span>{space.termCount} {language === "es" ? "términos" : "terms"}</span>
                <span>{space.owner}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
