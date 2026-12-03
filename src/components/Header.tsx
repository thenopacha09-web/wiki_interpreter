import React, { useState } from "react";
import { UserRole, AppLanguage, User } from "../types";
import { t } from "../data/translations";
import { UserProfileMenu } from "./UserProfileMenu";

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSearchSubmit?: (query: string) => void;
  onOpenAiAssistant: () => void;
  unreadCount?: number;
  onOpenNotifications: () => void;
  language: AppLanguage;
  onToggleLanguage: () => void;
  userRole: UserRole;
  onOpenSettingsModal: () => void;
  onOpenQuickGlossary: () => void;
  onNavigateToSupport: () => void;
  onLogout: () => void;
  currentUser?: User;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  onSearchSubmit,
  onOpenAiAssistant,
  unreadCount = 0,
  onOpenNotifications,
  language,
  onToggleLanguage,
  userRole,
  onOpenSettingsModal,
  onOpenQuickGlossary,
  onNavigateToSupport,
  onLogout,
  currentUser,
}) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-[280px] right-0 h-16 bg-surface/80 backdrop-blur-xl border-b border-outline-variant/20 z-40 flex items-center px-6 md:px-8 gap-4 shadow-2xs">
      {/* Search Input with Form Submit */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (onSearchSubmit) {
            onSearchSubmit(searchQuery);
          }
        }}
        className="flex-1 flex items-center bg-surface-container px-4 py-2 rounded-xl border border-outline-variant/30 transition-all focus-within:ring-2 focus-within:ring-secondary-container focus-within:bg-surface-container-lowest"
      >
        <button
          type="submit"
          className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors mr-3 cursor-pointer"
          title={language === "es" ? "Buscar (Enter)" : "Search (Enter)"}
        >
          search
        </button>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("searchPlaceholder", language)}
          className="bg-transparent border-none outline-none w-full text-sm text-on-surface placeholder:text-on-surface-variant/60"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              if (onSearchSubmit) onSearchSubmit("");
            }}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded-full cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </form>

      {/* Action Controls */}
      <div className="flex items-center gap-2 sm:gap-3 relative">
        {/* Language Switcher Toggle */}
        <button
          onClick={onToggleLanguage}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-outline-variant/40 bg-surface-container/60 hover:bg-surface-container text-xs font-bold text-on-surface transition-all cursor-pointer shadow-2xs"
          title={language === "es" ? "Cambiar idioma (Español / English)" : "Switch Language (English / Spanish)"}
        >
          <span className="material-symbols-outlined text-[18px] text-primary">translate</span>
          <span className="uppercase font-mono tracking-wider">{language === "en" ? "EN" : "ES"}</span>
          <span className="text-[10px] text-on-surface-variant/70">| {language === "en" ? "ES" : "EN"}</span>
        </button>

        {/* AI Assistant button */}
        <button
          onClick={onOpenAiAssistant}
          className="flex items-center gap-1.5 bg-gradient-to-r from-primary-container to-secondary px-3 py-1.5 rounded-xl text-white text-xs font-semibold hover:opacity-95 transition-all shadow-2xs active:scale-95 cursor-pointer"
          title={language === "es" ? "Consultar Asistente de IA" : "Ask AI Master Interpreter"}
        >
          <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
          <span className="hidden md:inline">{t("askAiAssistant", language)}</span>
        </button>

        {/* Notifications Bell */}
        <button
          onClick={onOpenNotifications}
          className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant transition-colors relative cursor-pointer"
          title={t("notifications", language)}
        >
          <span className="material-symbols-outlined text-[22px]">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-error text-white text-[9px] font-bold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Interpreter Name / Profile Dropdown Trigger */}
        <div className="relative">
          <button
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
              userRole === "admin"
                ? "bg-amber-500/10 border-amber-500/40 text-amber-900 hover:bg-amber-500/20"
                : "bg-surface-container border-outline-variant/30 text-on-surface hover:bg-surface-container-high"
            }`}
            title={language === "es" ? "Menú de Perfil y Ajustes" : "Interpreter Profile & Settings Menu"}
          >
            <div className="w-6 h-6 rounded-full bg-primary text-on-primary font-bold text-[11px] flex items-center justify-center shrink-0">
              {currentUser?.name ? currentUser.name.charAt(0) : "P"}
            </div>
            <div className="flex flex-col text-left hidden sm:flex">
              <span className="text-[11px] font-bold leading-tight truncate max-w-[130px]">
                {currentUser?.name || (language === "es" ? "Intérprete Profesional" : "Professional Interpreter")}
              </span>
              <span className="text-[9px] opacity-75 font-mono">
                {userRole === "admin"
                  ? (language === "es" ? "Curador Administrador" : "Admin Curator")
                  : (language === "es" ? "Perfil y Ajustes" : "Profile & Settings")}
              </span>
            </div>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              {isProfileMenuOpen ? "arrow_drop_up" : "arrow_drop_down"}
            </span>
          </button>

          {/* Profile & Settings Dropdown Menu */}
          <UserProfileMenu
            isOpen={isProfileMenuOpen}
            onClose={() => setIsProfileMenuOpen(false)}
            currentUser={currentUser}
            userRole={userRole}
            language={language}
            onOpenSettingsModal={onOpenSettingsModal}
            onOpenQuickGlossary={onOpenQuickGlossary}
            onNavigateToSupport={onNavigateToSupport}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  );
};
