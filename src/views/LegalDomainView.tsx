import React, { useState } from "react";
import { Term, UserRole, AppLanguage } from "../types";
import { COURTROOM_HOTSPOTS } from "../data/mockData";
import { MultiContextTermCard } from "../components/MultiContextTermCard";
import { t } from "../data/translations";

interface LegalDomainViewProps {
  legalTerms: Term[];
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

export const LegalDomainView: React.FC<LegalDomainViewProps> = ({
  legalTerms,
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
  const [selectedHotspot, setSelectedHotspot] = useState<number | null>(null);
  const [isCourtroomOpen, setIsCourtroomOpen] = useState(false);
  const [isFullscreenDiagram, setIsFullscreenDiagram] = useState(false);
  const [activePosFilter, setActivePosFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const effectiveSearch = (searchTerm || globalSearchQuery).trim().toLowerCase();

  const filteredTerms = legalTerms.filter((t) => {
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
        <div className="pt-6 pb-4 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full">
            <nav className="flex items-center gap-1.5 text-xs text-secondary font-medium">
              <span className="hover:underline cursor-pointer">{t("dashboard", language)}</span>
              <span className="text-on-surface-variant opacity-50">/</span>
              <span className="text-on-surface-variant font-semibold">{t("domainLegal", language)}</span>
            </nav>
          </div>

          <div className="flex flex-col gap-3 w-full mt-1">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-amber-800 mb-1 tracking-widest uppercase">
                  {t("domainLegal", language)}
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight m-0 p-0 leading-tight">
                  {t("legalDomainTitle", language)}
                </h1>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-[680px] leading-relaxed">
                  {t("legalDomainDesc", language)}
                </p>
              </div>

              {/* Courtroom Guide Toggle Button */}
              <button
                onClick={() => setIsCourtroomOpen(!isCourtroomOpen)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shrink-0 border ${
                  isCourtroomOpen
                    ? "bg-amber-800 text-white border-amber-900 shadow-sm"
                    : "bg-surface-container hover:bg-surface-container-high text-on-surface border-outline-variant/30 shadow-2xs"
                }`}
                title={language === "es" ? "Mostrar u ocultar plano de sala" : "Toggle courtroom diagram"}
              >
                <span className="material-symbols-outlined text-[18px]">architecture</span>
                <span>
                  {isCourtroomOpen
                    ? (language === "es" ? "Ocultar Plano de Sala" : "Hide Courtroom Layout")
                    : (language === "es" ? "Ver Plano de Sala Judicial" : "View Courtroom Layout")}
                </span>
                <span className="material-symbols-outlined text-[16px]">
                  {isCourtroomOpen ? "expand_less" : "expand_more"}
                </span>
              </button>
            </div>

            {/* Row: Search, Ask AI, Suggest/Add Term */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full mt-2">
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
                      : (language === "es" ? "Buscar términos legales en inglés o español..." : "Search legal terms in English or Spanish...")
                  }
                  className="w-full pl-10 pr-3 py-2 bg-surface-container rounded-xl text-sm text-on-surface border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-secondary transition-all shadow-2xs"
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
                  onClick={() => onSuggestEdit && onSuggestEdit(legalTerms[0])}
                  className="px-3.5 py-2 bg-secondary text-on-secondary hover:bg-primary rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">rate_review</span>
                  {t("suggestTerm", language)}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Expandable Courtroom Visual Guide Banner */}
        {isCourtroomOpen && (
          <div className="mb-6 bg-surface-container-lowest rounded-3xl p-5 border border-outline-variant/30 shadow-xs flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-700 text-[22px]">architecture</span>
                <h2 className="text-base font-bold text-on-surface">
                  {language === "es" ? "Plano de Sala Judicial y Puestos de Partes" : "Federal Courtroom Layout & Station Guide"}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsFullscreenDiagram(true)}
                  className="px-2.5 py-1 text-xs font-semibold bg-surface-container hover:bg-surface-container-high rounded-lg text-on-surface-variant flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">fullscreen</span>
                  {language === "es" ? "Pantalla Completa" : "Fullscreen"}
                </button>
                <button
                  onClick={() => setIsCourtroomOpen(false)}
                  className="p-1 text-on-surface-variant hover:text-on-surface rounded-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Interactive Diagram Image */}
              <div className="md:col-span-6 lg:col-span-5 relative aspect-square sm:aspect-[4/3] rounded-2xl overflow-hidden bg-surface-container border border-outline-variant/30 shadow-inner">
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-500 hover:scale-105"
                  style={{
                    backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuDrirnmV-nHqf_NNvGPtUV1Uc9xEJCdBrPVEY2aB3E2xsH_3bYeNCO4oi1mPODIezJoOk0b41ona52Ng8Qay0xDhxImWcJJw0x18WpmtoDeQSjGMCaamzyyrNVnmRyNmGNUhl0njzIMSrEerHbb-Fgo0Y1nVJkGJU0GUDjVSeKEwsS6GiMwETBanUv4jnoat1qnrMU-lbekRMiam6MqWFdJdYzqu1PfCAd28QrTGJG8c21NCaG8o57J')`,
                  }}
                />
                {COURTROOM_HOTSPOTS.map((hs) => (
                  <button
                    key={hs.id}
                    onClick={() => setSelectedHotspot(selectedHotspot === hs.id ? null : hs.id)}
                    style={{ top: hs.topPct, left: hs.leftPct }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 text-on-primary rounded-full text-xs font-bold flex items-center justify-center shadow-lg border-2 border-surface-container-lowest transition-all cursor-pointer ${
                      selectedHotspot === hs.id ? "bg-secondary scale-125 ring-2 ring-white z-10" : "bg-amber-800 hover:scale-110"
                    }`}
                  >
                    {hs.id}
                  </button>
                ))}
              </div>

              {/* Station Hotspot List */}
              <div className="md:col-span-6 lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
                {COURTROOM_HOTSPOTS.map((hs) => (
                  <div
                    key={hs.id}
                    onClick={() => setSelectedHotspot(selectedHotspot === hs.id ? null : hs.id)}
                    className={`flex flex-col p-2.5 rounded-xl border transition-all cursor-pointer ${
                      selectedHotspot === hs.id
                        ? "bg-amber-500/10 border-amber-600 shadow-xs"
                        : "bg-surface-container/50 border-outline-variant/20 hover:bg-surface-container"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-amber-800 text-white rounded-full flex items-center justify-center font-bold text-[11px] shrink-0">
                        {hs.id}
                      </span>
                      <span className="text-on-surface font-bold text-xs">
                        {language === "es" ? hs.titleSpa : hs.title}
                      </span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant mt-1 pl-7">
                      {hs.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Controls Bar: Export, View Modes, POS Filters, Grammar Legend */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 mb-4 border-b border-outline-variant/15">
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

            {/* POS Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {["ALL", "N.", "N. PHRASE", "N. (LATIN)"].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActivePosFilter(filter)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    activePosFilter === filter
                      ? "bg-primary text-on-primary font-bold shadow-2xs"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {filter === "ALL" ? (language === "es" ? "Todos" : "All Types") : filter}
                </button>
              ))}
            </div>

            {/* POS Legend Button */}
            {onOpenPosLegend && (
              <button
                onClick={onOpenPosLegend}
                className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 border border-amber-500/30 transition-colors flex items-center gap-1 cursor-pointer"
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

        {/* Full-width Responsive Terms Grid */}
        {viewMode === "cards" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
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
          /* Table Mode */
          <div className="w-full bg-surface-container-lowest rounded-2xl shadow-xs overflow-hidden flex flex-col border border-outline-variant/30">
            <div className="grid grid-cols-[1.5fr_1.5fr_0.8fr_2fr] gap-3 px-4 py-2.5 bg-primary text-on-primary text-[11px] font-bold tracking-wider sticky top-16 z-20 uppercase">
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
                  <div className="font-glossary-text text-sm sm:text-base text-on-surface font-semibold flex items-start gap-1.5 hover:text-primary">
                    <span>{t.termEng}</span>
                  </div>
                  <div className="font-glossary-text text-sm sm:text-base text-secondary font-medium">
                    {t.termSpa}
                  </div>
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase mt-0.5">
                    {t.pos}
                  </div>
                  <div className="text-xs text-on-surface-variant leading-relaxed">
                    <p>{t.definition}</p>
                    {t.contextualDefinitions && (
                      <span className="inline-block mt-1 bg-primary/10 text-primary text-[10px] font-bold px-1.5 py-0.5 rounded">
                        {t.contextualDefinitions.length} {language === "es" ? "usos contextuales" : "context usages"}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {isFullscreenDiagram && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
          <div className="bg-surface-container-lowest max-w-4xl w-full rounded-2xl p-6 flex flex-col relative max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Federal Courtroom Layout</h2>
              <button onClick={() => setIsFullscreenDiagram(false)} className="p-1 rounded-full cursor-pointer">
                <span className="material-symbols-outlined text-[24px]">close</span>
              </button>
            </div>
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDrirnmV-nHqf_NNvGPtUV1Uc9xEJCdBrPVEY2aB3E2xsH_3bYeNCO4oi1mPODIezJoOk0b41ona52Ng8Qay0xDhxImWcJJw0x18WpmtoDeQSjGMCaamzyyrNVnmRyNmGNUhl0njzIMSrEerHbb-Fgo0Y1nVJkGJU0GUDjVSeKEwsS6GiMwETBanUv4jnoat1qnrMU-lbekRMiam6MqWFdJdYzqu1PfCAd28QrTGJG8c21NCaG8o57J"
              alt="Courtroom Diagram"
              className="w-full h-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
