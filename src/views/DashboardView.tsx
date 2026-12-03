import React, { useState } from "react";
import { ActivePath, CommunitySuggestion, Term, UserRole, AppLanguage, NewsArticle } from "../types";
import { t } from "../data/translations";

interface DashboardViewProps {
  setActivePath: (path: ActivePath) => void;
  suggestions?: CommunitySuggestion[];
  setSuggestions?: React.Dispatch<React.SetStateAction<CommunitySuggestion[]>>;
  allTerms: Term[];
  onToggleFavorite: (termId: string) => void;
  onSelectTerm?: (term: Term) => void;
  onOpenAiAssistant: () => void;
  userRole: UserRole;
  language: AppLanguage;
  newsArticles: NewsArticle[];
  masteredTermIds?: string[];
  studyStreak?: number;
  lastStudyDate?: string;
  searchQueryCount?: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  setActivePath,
  allTerms,
  onToggleFavorite,
  onSelectTerm,
  userRole,
  language,
  newsArticles,
  masteredTermIds = [],
  studyStreak = 0,
  lastStudyDate = "",
  searchQueryCount = 0,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Dynamic Term of the Day selection from user's full pool (allTerms)
  // Deterministic daily hash using local machine calendar date
  const termOfTheDay: Term | null = React.useMemo(() => {
    if (!allTerms || allTerms.length === 0) return null;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const day = now.getDate();

    // Day counter from fixed reference epoch (2026-01-01)
    const epoch = new Date(2026, 0, 1).getTime();
    const todayEpoch = new Date(year, month, day).getTime();
    const dayIndex = Math.max(0, Math.floor((todayEpoch - epoch) / (1000 * 60 * 60 * 24)));

    // Deterministic pseudo-random scramble (Knuth multiplicative LCG)
    // Ensures smooth dispersion across domains and letters on consecutive days
    const hash = ((dayIndex * 1664525) + 1013904223) >>> 0;
    const selectedIndex = hash % allTerms.length;

    return allTerms[selectedIndex] || allTerms[0] || null;
  }, [allTerms]);

  const handlePlayAudio = async (textToSpeak: string) => {
    setIsPlayingAudio(true);
    try {
      const synth = window.speechSynthesis;
      if (synth) {
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.rate = 0.9;
        utterance.onend = () => setIsPlayingAudio(false);
        utterance.onerror = () => setIsPlayingAudio(false);
        synth.speak(utterance);
      }
    } catch (e) {
      console.error(e);
      setIsPlayingAudio(false);
    }
  };

  const todayStr = new Date().toISOString().split("T")[0];
  const isStudiedToday = lastStudyDate === todayStr;

  const formattedDate = new Date().toLocaleDateString(
    language === "es" ? "es-ES" : "en-US",
    { weekday: "short", month: "short", day: "numeric" }
  );

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      {/* Welcome Banner */}
      <section className="relative bg-primary-container text-on-primary-container rounded-3xl p-6 md:p-8 overflow-hidden shadow-md">
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 opacity-80">
              <span className="material-symbols-outlined text-[18px]">waving_hand</span>
              <span className="text-xs tracking-widest uppercase font-bold">
                {language === "es" ? "Bienvenido, Intérprete" : "Welcome Back, Interpreter"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 leading-tight">
              {t("appTitle", language)}
            </h1>
            <p className="text-sm sm:text-base max-w-2xl opacity-90 text-on-primary-container leading-relaxed">
              {language === "es"
                ? "Plataforma multilingüe de terminología especializada para interpretación legal, médica, financiera y social."
                : "Multilingual platform for specialized terminology across legal, medical, financial, and social domains."}
            </p>
          </div>

          <div className="bg-surface/10 backdrop-blur-md rounded-2xl p-4 min-w-[240px] flex items-center gap-4 border border-white/10">
            <div className="w-12 h-12 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[24px]">badge</span>
            </div>
            <div>
              <h3 className="text-sm text-white font-bold">
                {userRole === "admin" ? t("userRoleAdmin", language) : t("userRoleCommunity", language)}
              </h3>
              <p className="text-xs text-on-primary-container opacity-90">
                {userRole === "admin"
                  ? (language === "es" ? "Facultad de curación total" : "Full curation rights")
                  : (language === "es" ? "Búsquedas y sugerencias" : "Search & term suggestions")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STATS ROW — Saved Terms and Mastered Terms only */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Saved Terms */}
        <div
          onClick={() => setActivePath("favorites")}
          className="bg-surface-container-lowest hover:bg-surface-container/50 rounded-2xl p-5 border border-outline-variant/30 shadow-2xs flex items-center gap-4 cursor-pointer transition-all hover:scale-[1.01]"
          title="Go to My Saved Terms"
        >
          <div className="p-3.5 bg-primary/10 text-primary rounded-xl shrink-0">
            <span className="material-symbols-outlined text-[26px]">bookmark</span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-on-surface-variant uppercase">
              {language === "es" ? "Palabras Guardadas" : "Saved Terms"}
            </span>
            <div className="text-2xl font-bold text-on-surface mt-0.5">
              {allTerms.filter((t) => t.isFavorite).length}{" "}
              <span className="text-xs text-on-surface-variant font-medium">
                ({language === "es" ? "en favoritos" : "in favorites"})
              </span>
            </div>
          </div>
        </div>

        {/* Mastered Terms */}
        <div
          onClick={() => setActivePath("study")}
          className="bg-surface-container-lowest hover:bg-surface-container/50 rounded-2xl p-5 border border-outline-variant/30 shadow-2xs flex items-center gap-4 cursor-pointer transition-all hover:scale-[1.01]"
          title="Go to Mastered Terms in Study Studio"
        >
          <div className="p-3.5 bg-secondary/10 text-secondary rounded-xl shrink-0">
            <span className="material-symbols-outlined text-[26px]">school</span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-on-surface-variant uppercase">
              {language === "es" ? "Términos Dominados" : "Mastered Terms"}
            </span>
            <div className="text-2xl font-bold text-on-surface mt-0.5">
              {masteredTermIds.length}{" "}
              <span className="text-xs text-on-surface-variant font-medium">
                ({language === "es" ? "estudiados" : "mastered"})
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Study & Flashcards Action Promo Box */}
      <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-outline-variant/30 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3.5 bg-secondary/15 text-secondary rounded-2xl border border-secondary/30 shrink-0">
            <span className="material-symbols-outlined text-[28px]">school</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                {language === "es" ? "MODO ESTUDIO ACTIVO" : "ACTIVE RETENTION ENGINE"}
              </span>
              <span className="text-[10px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full font-mono">
                {allTerms.length} {language === "es" ? "términos disponibles" : "terms loaded"}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-on-surface mt-0.5">
              {language === "es" ? "Estudie Fichas y Evalúe su Dominio" : "Interactive Flashcards & Practice Quizzes"}
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl mt-0.5">
              {language === "es"
                ? "Repase tarjetas por dominio jurídico, médico, financiero o social, marque términos dominados y realice evaluaciones de opción múltiple."
                : "Active recall flashcards by domain, instant multiple-choice quizzes, and terminology mastery bank for certified interpreters."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-stretch md:self-auto">
          <button
            onClick={() => setActivePath("study")}
            className="px-4 py-2.5 bg-primary text-on-primary hover:bg-primary-container rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">style</span>
            {language === "es" ? "Iniciar Fichas" : "Start Flashcards"}
          </button>
          <button
            onClick={() => setActivePath("study")}
            className="px-4 py-2.5 bg-secondary text-on-secondary hover:bg-secondary-container rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">quiz</span>
            {language === "es" ? "Quiz Rápido" : "Practice Quiz"}
          </button>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Official News & Announcements */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Official News & Announcements Section */}
          <section className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-700 text-[22px]">newspaper</span>
                {language === "es" ? "Noticias y Anuncios Oficiales" : "Official News & Announcements"}
              </h2>
              {userRole === "admin" && (
                <button
                  onClick={() => setActivePath("admin-console")}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  {t("publishNews", language)}
                </button>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {newsArticles.length === 0 ? (
                <div className="p-6 rounded-2xl bg-surface-container/30 border border-dashed border-outline-variant/40 flex flex-col items-center justify-center text-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[22px]">campaign</span>
                  </div>
                  <h3 className="text-sm font-bold text-on-surface">
                    {language === "es" ? "No hay anuncios oficiales publicados aún" : "No official announcements published yet"}
                  </h3>
                  <p className="text-xs text-on-surface-variant max-w-sm leading-relaxed">
                    {language === "es"
                      ? "Las publicaciones oficiales, actualizaciones de normas y avisos del comité de curación se mostrarán aquí en cuanto sean emitidos."
                      : "Official editorial notices, regulatory standards bulletins, and system announcements will appear here once published."}
                  </p>
                  {userRole === "admin" && (
                    <button
                      onClick={() => setActivePath("admin-console")}
                      className="mt-1 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-[16px]">add_circle</span>
                      {language === "es" ? "Publicar Primer Anuncio" : "Publish First Announcement"}
                    </button>
                  )}
                </div>
              ) : (
                newsArticles.map((article) => (
                  <div
                    key={article.id}
                    className="p-4 rounded-xl bg-surface-container/50 border border-outline-variant/20 flex flex-col gap-2 hover:border-outline-variant/60 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-900 border border-amber-500/30">
                        {article.category}
                      </span>
                      <span className="text-xs text-on-surface-variant font-mono">{article.date}</span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-on-surface">
                      {language === "es" ? article.titleSpa : article.title}
                    </h3>

                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {language === "es" ? article.summarySpa : article.summary}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-outline-variant/10 text-[11px] text-on-surface-variant">
                      <span>By {article.author}</span>
                      <span>{article.readTime}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Term of the Day & Most Looked Terms */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* TERM OF THE DAY */}
          <section className="bg-inverse-surface text-inverse-on-surface rounded-3xl p-6 shadow-lg relative overflow-hidden flex flex-col justify-between">
            {termOfTheDay ? (
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 opacity-90">
                    <span className="material-symbols-outlined text-[20px] text-amber-300">stars</span>
                    <span className="text-xs uppercase tracking-wider font-bold text-amber-300">
                      {language === "es" ? "Término del Día" : "Term of the Day"}
                    </span>
                    <span className="text-[10px] text-amber-200/70 font-medium">
                      • {formattedDate}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded font-mono font-bold text-white uppercase">
                      {termOfTheDay.pos || "N."}
                    </span>
                  </div>
                </div>

                <div
                  className="mb-4 cursor-pointer group"
                  onClick={() => onSelectTerm && onSelectTerm(termOfTheDay)}
                  title={language === "es" ? "Click para ver detalles completos del término" : "Click to view full term details"}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-glossary-text text-2xl font-bold leading-tight text-white mb-1 group-hover:text-amber-300 transition-colors">
                      {termOfTheDay.termEng}
                    </h3>
                  </div>

                  <div className="text-xs text-amber-200 font-mono mb-2 flex items-center gap-1.5">
                    <span>
                      {termOfTheDay.domain === "Insurance"
                        ? "🛡️ Insurance / Seguros"
                        : termOfTheDay.domain === "Emergency"
                        ? "🚨 Emergency / 911"
                        : termOfTheDay.domain === "Law Enforcement"
                        ? "🚓 Law Enforcement / Policía"
                        : termOfTheDay.domain === "Aviation"
                        ? "✈️ Aviation / Aviación"
                        : termOfTheDay.domain === "Legal"
                        ? "⚖️ Legal / Judicial"
                        : termOfTheDay.domain === "Medical"
                        ? "🏥 Medical / Salud"
                        : termOfTheDay.domain === "Financial"
                        ? "🏦 Financial / Bancario"
                        : termOfTheDay.domain === "Social"
                        ? "🤝 Social / Asistencia"
                        : termOfTheDay.domain === "Technical"
                        ? "⚙️ Technical / Técnico"
                        : "🌐 General"}
                    </span>
                  </div>

                  <div className="bg-black/40 p-3.5 rounded-2xl border border-white/10 flex flex-col gap-2 text-xs group-hover:border-amber-400/40 transition-colors">
                    <div className="flex items-start justify-between gap-2 text-amber-300 font-bold">
                      <span className="shrink-0">{language === "es" ? "Traducción:" : "Spanish:"}</span>
                      <span className="text-right text-white font-semibold">{termOfTheDay.termSpa}</span>
                    </div>

                    {termOfTheDay.definition && (
                      <p className="opacity-90 leading-relaxed text-[11px] text-amber-50/90 line-clamp-3">
                        {termOfTheDay.definition}
                      </p>
                    )}

                    {(termOfTheDay.contextSentenceEng || termOfTheDay.contextSentenceSpa) && (
                      <p className="text-[11px] italic text-amber-100/80 border-t border-white/10 pt-1.5 mt-0.5 line-clamp-2">
                        "{termOfTheDay.contextSentenceEng || termOfTheDay.contextSentenceSpa}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex justify-between items-center pt-2">
                  <button
                    onClick={() =>
                      handlePlayAudio(
                        `${termOfTheDay.termEng}. ${termOfTheDay.termSpa}`
                      )
                    }
                    disabled={isPlayingAudio}
                    className="p-2 rounded-full hover:bg-white/10 transition-colors text-amber-300 cursor-pointer flex items-center gap-1 text-xs font-semibold"
                    title={language === "es" ? "Escuchar pronunciación" : "Listen audio"}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {isPlayingAudio ? "graphic_eq" : "volume_up"}
                    </span>
                    {language === "es" ? "Escuchar" : "Listen"}
                  </button>
                  <button
                    onClick={() => onToggleFavorite(termOfTheDay.id)}
                    className={`px-4 py-2 rounded-xl transition-colors text-xs flex items-center gap-1 cursor-pointer font-medium ${
                      termOfTheDay.isFavorite
                        ? "bg-amber-400 text-black font-bold shadow-xs"
                        : "bg-white/10 hover:bg-white/20 text-white"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {termOfTheDay.isFavorite ? "bookmark" : "bookmark_add"}
                    </span>
                    {termOfTheDay.isFavorite
                      ? language === "es" ? "Guardado" : "Saved"
                      : language === "es" ? "Guardar" : "Save"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs opacity-70">
                {language === "es" ? "No hay términos disponibles" : "No terms available"}
              </div>
            )}
          </section>

          {/* MOST LOOKED TERMS BELOW TERM OF THE DAY */}
          <section className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">trending_up</span>
                {language === "es" ? "Términos Más Buscados" : "Most Looked Terms"}
              </h2>
              <button
                onClick={() => setActivePath("explore")}
                className="text-xs text-secondary hover:underline cursor-pointer font-semibold"
              >
                {language === "es" ? "Explorar glosario" : "Explore glossaries"}
              </button>
            </div>

            <div className="py-6 px-4 text-center rounded-xl bg-surface-container/30 border border-outline-variant/20 flex flex-col items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[26px] text-on-surface-variant/40">query_stats</span>
              <span className="text-xs font-semibold text-on-surface-variant">
                {searchQueryCount > 0
                  ? (language === "es" ? `${searchQueryCount} consultas registradas` : `${searchQueryCount} queries recorded`)
                  : (language === "es" ? "0 consultas registradas aún" : "0 search queries logged yet")}
              </span>
              <p className="text-[11px] text-on-surface-variant/70 max-w-xs leading-tight">
                {language === "es"
                  ? "Los términos más consultados por los intérpretes se clasificarán aquí automáticamente."
                  : "Frequent search queries will automatically be ranked here as the platform is used."}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
