import React, { useRef, useEffect } from "react";
import { User, UserRole, AppLanguage } from "../types";

interface UserProfileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User;
  userRole: UserRole;
  language: AppLanguage;
  onOpenSettingsModal: () => void;
  onOpenQuickGlossary: () => void;
  onNavigateToSupport: () => void;
  onLogout: () => void;
}

export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({
  isOpen,
  onClose,
  currentUser,
  userRole,
  language,
  onOpenSettingsModal,
  onOpenQuickGlossary,
  onNavigateToSupport,
  onLogout,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      className="absolute top-14 right-4 sm:right-6 w-80 bg-surface-container-lowest rounded-3xl shadow-2xl border border-outline-variant/30 py-3 z-50 animate-in fade-in zoom-in-95 duration-150 select-none"
    >
      {/* Profile Header */}
      <div className="px-4 py-3 border-b border-outline-variant/20 flex items-start gap-3 bg-surface-container-low/50 rounded-t-2xl">
        <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary font-bold text-base flex items-center justify-center shrink-0 shadow-xs">
          {currentUser?.name ? currentUser.name.charAt(0) : "M"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm text-on-surface truncate">
              {currentUser?.name || "Professional Interpreter"}
            </span>
          </div>
          <span className="text-[11px] text-on-surface-variant truncate block font-mono">
            {currentUser?.email || "interpreter@domain.org"}
          </span>

          <div className="flex items-center gap-1 mt-1.5 flex-wrap">
            <span
              className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                userRole === "admin"
                  ? "bg-amber-500/20 text-amber-900 border border-amber-500/30"
                  : "bg-primary/10 text-primary border border-primary/20"
              }`}
            >
              {userRole === "admin"
                ? (language === "es" ? "Comité Administrador" : "Curator Admin")
                : (language === "es" ? "Intérprete Certificado" : "Certified Interpreter")}
            </span>
          </div>
        </div>
      </div>

      {/* Certifications and Working Pair details */}
      <div className="px-4 py-2 bg-surface-container/30 border-b border-outline-variant/15 text-[11px] flex flex-col gap-1 text-on-surface-variant">
        <div className="flex items-center gap-1.5 text-on-surface font-semibold">
          <span className="material-symbols-outlined text-[15px] text-primary">verified</span>
          <span className="truncate">{currentUser?.certTitle || "CCHI / Court Certified"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[15px] text-secondary">translate</span>
          <span>EN (US) ⇄ ES (Universal / LATAM)</span>
        </div>
      </div>

      {/* Menu Action Items */}
      <div className="p-2 flex flex-col gap-1">
        {/* Profile and Interpreter Settings */}
        <button
          onClick={() => {
            onClose();
            onOpenSettingsModal();
          }}
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer w-full text-left"
        >
          <span className="p-1.5 bg-surface-container rounded-xl text-primary">
            <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
          </span>
          <div className="flex flex-col">
            <span className="font-bold">{language === "es" ? "Ajustes de Perfil" : "Profile & Preferences"}</span>
            <span className="text-[10px] text-on-surface-variant font-normal">
              {language === "es" ? "Editar nombre, credenciales y zona horaria" : "Update credentials, name & specialties"}
            </span>
          </div>
        </button>

        {/* Quick Glossary Drawer Trigger */}
        <button
          onClick={() => {
            onClose();
            onOpenQuickGlossary();
          }}
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer w-full text-left"
        >
          <span className="p-1.5 bg-secondary/10 rounded-xl text-secondary">
            <span className="material-symbols-outlined text-[18px]">bookmarks</span>
          </span>
          <div className="flex flex-col">
            <span className="font-bold">{language === "es" ? "Glosario Rápido" : "Quick Glossary"}</span>
            <span className="text-[10px] text-on-surface-variant font-normal">
              {language === "es" ? "Abrir panel de términos para llamada en vivo" : "Live session reference panel"}
            </span>
          </div>
        </button>

        {/* Support Desk & Inquiries */}
        <button
          onClick={() => {
            onClose();
            onNavigateToSupport();
          }}
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer w-full text-left"
        >
          <span className="p-1.5 bg-surface-container rounded-xl text-secondary">
            <span className="material-symbols-outlined text-[18px]">support_agent</span>
          </span>
          <div className="flex flex-col">
            <span className="font-bold">
              {userRole === "admin"
                ? (language === "es" ? "Mesa de Ayuda y Resolución" : "Helpdesk & Resolution Desk")
                : (language === "es" ? "Consultas y Tickets" : "Support Desk & Inquiries")}
            </span>
            <span className="text-[10px] text-on-surface-variant font-normal">
              {userRole === "admin"
                ? (language === "es" ? "Gestionar y responder consultas de usuarios" : "Resolve incoming user inquiries")
                : (language === "es" ? "Ver respuestas de los administradores" : "Track responses from admin curators")}
            </span>
          </div>
        </button>

        {/* Log Out */}
        <div className="pt-2 mt-1 border-t border-outline-variant/15 flex flex-col gap-1">
          <button
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-error hover:bg-error-container/20 transition-colors cursor-pointer w-full text-left"
          >
            <span className="material-symbols-outlined text-[18px] text-error">
              logout
            </span>
            <span>{language === "es" ? "Cerrar Sesión" : "Log Out"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
