import React from "react";
import { ActivePath, AppLanguage, UserRole, User } from "../types";
import { t } from "../data/translations";

interface SidebarProps {
  activePath: ActivePath;
  setActivePath: (path: ActivePath) => void;
  language: AppLanguage;
  userRole: UserRole;
  currentUser?: User;
  onOpenSettingsModal?: () => void;
  onOpenQuickGlossary?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePath,
  setActivePath,
  language,
  userRole,
  currentUser,
  onOpenSettingsModal,
  onOpenQuickGlossary,
}) => {
  const getNavClass = (path: ActivePath) => {
    const isSelected = activePath === path;
    if (isSelected) {
      return "flex items-center w-full px-3 py-2 rounded-xl transition-all gap-3 bg-secondary-container text-on-secondary-container font-semibold shadow-xs text-left cursor-pointer";
    }
    return "flex items-center w-full px-3 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-all gap-3 text-left cursor-pointer";
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-[280px] bg-surface-container-low border-r border-outline-variant/30 z-50 flex flex-col pt-6 pb-4 select-none">
      {/* Brand Header */}
      <div
        className="px-6 mb-6 flex items-center gap-2 cursor-pointer"
        onClick={() => setActivePath("dashboard")}
      >
        <span className="material-symbols-outlined text-primary text-[28px]">translate</span>
        <div className="flex flex-col">
          <span className="font-bold text-lg text-primary tracking-tight leading-none">
            {t("appTitle", language)}
          </span>
          <span className="text-[10px] text-on-surface-variant font-medium mt-0.5">
            {t("appSubtitle", language)}
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {/* CORE SECTION */}
        <div className="text-[11px] font-bold tracking-widest text-on-surface-variant px-3 mb-1.5 opacity-60 uppercase">
          {t("coreSection", language)}
        </div>

        <button
          className={getNavClass("dashboard")}
          onClick={() => setActivePath("dashboard")}
          title={t("dashboard", language)}
        >
          <span className="material-symbols-outlined text-[20px]">dashboard</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("dashboard", language)}</span>
        </button>

        <button
          className={getNavClass("explore")}
          onClick={() => setActivePath("explore")}
          title={t("explore", language)}
        >
          <span className="material-symbols-outlined text-[20px]">explore</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("explore", language)}</span>
        </button>

        <button
          className={getNavClass("favorites")}
          onClick={() => setActivePath("favorites")}
          title={t("favorites", language)}
        >
          <span className="material-symbols-outlined text-[20px]">bookmark</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("favorites", language)}</span>
        </button>

        <button
          className={getNavClass("study")}
          onClick={() => setActivePath("study")}
          title={t("study", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-amber-700">school</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("study", language)}</span>
        </button>

        <button
          className="flex items-center w-full px-3 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-all gap-3 text-left cursor-pointer"
          onClick={onOpenQuickGlossary}
          title={language === "es" ? "Glosario Rápido" : "Quick Glossary"}
        >
          <span className="material-symbols-outlined text-[20px] text-secondary">bookmarks</span>
          <span className="text-[13.5px] font-medium leading-snug">{language === "es" ? "Glosario Rápido" : "Quick Glossary"}</span>
        </button>

        {/* DOMAINS SECTION */}
        <div className="pt-5 text-[11px] font-bold tracking-widest text-on-surface-variant px-3 mb-1.5 opacity-60 uppercase">
          {t("domainsSection", language)}
        </div>

        <button
          className={getNavClass("domain-legal")}
          onClick={() => setActivePath("domain-legal")}
          title={t("domainLegal", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-amber-700">gavel</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainLegal", language)}</span>
        </button>

        <button
          className={getNavClass("domain-medico")}
          onClick={() => setActivePath("domain-medico")}
          title={t("domainMedical", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-rose-600">medical_services</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainMedical", language)}</span>
        </button>

        <button
          className={getNavClass("domain-financiero")}
          onClick={() => setActivePath("domain-financiero")}
          title={t("domainFinancial", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-emerald-600">account_balance</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainFinancial", language)}</span>
        </button>

        <button
          className={getNavClass("domain-insurance")}
          onClick={() => setActivePath("domain-insurance")}
          title={t("domainInsurance", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-amber-600">policy</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainInsurance", language)}</span>
        </button>

        <button
          className={getNavClass("domain-emergency")}
          onClick={() => setActivePath("domain-emergency")}
          title={t("domainEmergency", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-red-600">emergency</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainEmergency", language)}</span>
        </button>

        <button
          className={getNavClass("domain-law-enforcement")}
          onClick={() => setActivePath("domain-law-enforcement")}
          title={t("domainLawEnforcement", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-indigo-600">local_police</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainLawEnforcement", language)}</span>
        </button>

        <button
          className={getNavClass("domain-social")}
          onClick={() => setActivePath("domain-social")}
          title={t("domainSocial", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-purple-600">diversity_3</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainSocial", language)}</span>
        </button>

        <button
          className={getNavClass("domain-aviation")}
          onClick={() => setActivePath("domain-aviation")}
          title={t("domainAviation", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-sky-600">flight_takeoff</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainAviation", language)}</span>
        </button>

        <button
          className={getNavClass("domain-tecnico")}
          onClick={() => setActivePath("domain-tecnico")}
          title={t("domainTechnical", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-blue-600">engineering</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("domainTechnical", language)}</span>
        </button>

        <button
          className={getNavClass("recursos")}
          onClick={() => setActivePath("recursos")}
          title={t("recursos", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-teal-600">menu_book</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("recursos", language)}</span>
        </button>

        <button
          className={getNavClass("morphemes")}
          onClick={() => setActivePath("morphemes")}
          title={t("morphemes", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-secondary">spellcheck</span>
          <span className="text-[13.5px] font-medium leading-snug">{t("morphemes", language)}</span>
        </button>

        {/* SYSTEM & SUPPORT SECTION */}
        <div className="pt-5 text-[11px] font-bold tracking-widest text-on-surface-variant px-3 mb-1.5 opacity-60 uppercase">
          {userRole === "admin" ? t("systemSection", language) : (language === "es" ? "SOPORTE" : "SUPPORT")}
        </div>

        {userRole === "admin" && (
          <button
            className={getNavClass("admin-console")}
            onClick={() => setActivePath("admin-console")}
            title={t("adminConsole", language)}
          >
            <span className="material-symbols-outlined text-[20px] text-primary shrink-0">admin_panel_settings</span>
            <span className="text-[13.5px] font-medium leading-snug text-left flex-1">
              {t("adminConsole", language)}
            </span>
          </button>
        )}

        <button
          className={getNavClass("support")}
          onClick={() => setActivePath("support")}
          title={userRole === "admin" ? t("adminSupport", language) : t("support", language)}
        >
          <span className="material-symbols-outlined text-[20px] text-secondary shrink-0">
            {userRole === "admin" ? "support_agent" : "help_center"}
          </span>
          <span className="text-[13.5px] font-medium leading-snug text-left flex-1">
            {userRole === "admin" ? t("adminSupport", language) : t("support", language)}
          </span>
        </button>

        <button
          className={getNavClass("notifications")}
          onClick={() => setActivePath("notifications")}
          title={language === "es" ? "Centro de Notificaciones y Mensajes" : "Notifications & Message Center"}
        >
          <span className="material-symbols-outlined text-[20px] text-primary shrink-0">
            forum
          </span>
          <span className="text-[13.5px] font-medium leading-snug text-left flex-1">
            {language === "es" ? "Centro de Mensajes" : "Message Center"}
          </span>
        </button>
      </nav>

      {/* Interpreter User Profile Badge at bottom of Sidebar */}
      <div className="px-4 pt-3 border-t border-outline-variant/20">
        <div className="p-2.5 bg-surface-container rounded-2xl flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            onClick={onOpenSettingsModal}
            title={language === "es" ? "Haga clic para abrir ajustes de perfil" : "Click to open profile settings"}
          >
            <div className="w-8 h-8 rounded-xl bg-primary text-on-primary font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
              {currentUser?.name ? currentUser.name.charAt(0) : "P"}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-on-surface truncate leading-tight">
                {currentUser?.name || (language === "es" ? "Intérprete Profesional" : "Professional Interpreter")}
              </span>
              <span className="text-[10px] text-on-surface-variant truncate font-mono">
                {userRole === "admin"
                  ? (language === "es" ? "Curador Administrador" : "Admin Curator")
                  : (language === "es" ? "Intérprete Certificado" : "Certified Interpreter")}
              </span>
            </div>
          </div>

          <button
            onClick={onOpenSettingsModal}
            className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded-lg transition-colors cursor-pointer"
            title={language === "es" ? "Ajustes de Perfil" : "Profile Settings"}
          >
            <span className="material-symbols-outlined text-[18px]">settings</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
