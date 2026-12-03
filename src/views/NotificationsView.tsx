import React, { useState } from "react";
import { NotificationItem, AppLanguage, ActivePath, UserRole } from "../types";

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onToggleRead?: (id: string) => void;
  onDeleteNotification?: (id: string) => void;
  language: AppLanguage;
  setActivePath: (path: ActivePath) => void;
  userRole?: UserRole;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkAllRead,
  onClearAll,
  onToggleRead,
  onDeleteNotification,
  language,
  setActivePath,
}) => {
  const [filterTab, setFilterTab] = useState<"all" | "unread" | "system" | "terminology" | "resource">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const unreadCount = notifications.filter((n) => !n.read).length;
  const systemCount = notifications.filter((n) => n.type === "system").length;
  const terminologyCount = notifications.filter((n) => n.type === "suggestion" || n.type === "approval").length;
  const resourceCount = notifications.filter((n) => n.type === "resource").length;

  const filteredNotifications = notifications.filter((item) => {
    // Tab filter
    if (filterTab === "unread" && item.read) return false;
    if (filterTab === "system" && item.type !== "system") return false;
    if (filterTab === "terminology" && item.type !== "suggestion" && item.type !== "approval") return false;
    if (filterTab === "resource" && item.type !== "resource") return false;

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchMessage = item.message.toLowerCase().includes(q);
      const matchType = item.type.toLowerCase().includes(q);
      return matchTitle || matchMessage || matchType;
    }

    return true;
  });

  const getCategoryMeta = (type: NotificationItem["type"]) => {
    switch (type) {
      case "approval":
        return {
          icon: "verified",
          color: "text-emerald-700 bg-emerald-500/10 border-emerald-500/20",
          label: language === "es" ? "Aprobación" : "Approval",
          targetPath: "explore" as ActivePath,
          actionLabel: language === "es" ? "Ver en glosario" : "View in glossary",
        };
      case "suggestion":
        return {
          icon: "edit_note",
          color: "text-primary bg-primary/10 border-primary/20",
          label: language === "es" ? "Término" : "Term",
          targetPath: "explore" as ActivePath,
          actionLabel: language === "es" ? "Explorar" : "Explore",
        };
      case "resource":
        return {
          icon: "menu_book",
          color: "text-purple-700 bg-purple-500/10 border-purple-500/20",
          label: language === "es" ? "Recurso" : "Resource",
          targetPath: "recursos" as ActivePath,
          actionLabel: language === "es" ? "Abrir recurso" : "Open resource",
        };
      case "system":
      default:
        return {
          icon: "campaign",
          color: "text-secondary bg-secondary/10 border-secondary/20",
          label: language === "es" ? "Boletín" : "Bulletin",
          targetPath: "support" as ActivePath,
          actionLabel: language === "es" ? "Soporte" : "Support",
        };
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full space-y-4 animate-in fade-in duration-200">
      {/* Top Navigation & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-lowest p-4 sm:p-5 rounded-2xl border border-outline-variant/30 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActivePath("dashboard")}
            className="p-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer shrink-0"
            title={language === "es" ? "Volver al panel" : "Back to dashboard"}
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-on-surface tracking-tight flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">forum</span>
              {language === "es" ? "Centro de Notificaciones y Mensajes" : "Notifications & Message Center"}
            </h1>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {language === "es"
                ? "Avisos institucionales, cambios en glosarios y respuestas de soporte."
                : "Institutional notices, glossary reviews, and support replies."}
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllRead}
              className="px-3 py-1.5 rounded-xl bg-primary text-white hover:bg-primary/95 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Mark all notifications as read"
            >
              <span className="material-symbols-outlined text-[15px]">done_all</span>
              <span>{language === "es" ? "Marcar leídas" : "Mark all read"}</span>
            </button>
          )}

          {notifications.length > 0 && (
            <button
              onClick={onClearAll}
              className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-error/10 hover:text-error text-on-surface-variant text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border border-outline-variant/30"
              title="Clear all messages"
            >
              <span className="material-symbols-outlined text-[15px]">delete_sweep</span>
              <span>{language === "es" ? "Limpiar" : "Clear"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-surface-container-lowest p-2.5 sm:p-3 rounded-2xl border border-outline-variant/30 shadow-2xs">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setFilterTab("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              filterTab === "all"
                ? "bg-primary text-white shadow-2xs"
                : "bg-surface-container/70 text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {language === "es" ? "Todos" : "All"} ({notifications.length})
          </button>

          <button
            onClick={() => setFilterTab("unread")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
              filterTab === "unread"
                ? "bg-primary text-white shadow-2xs"
                : "bg-surface-container/70 text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {language === "es" ? "Sin Leer" : "Unread"}
            {unreadCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  filterTab === "unread" ? "bg-white text-primary" : "bg-error text-white"
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setFilterTab("system")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              filterTab === "system"
                ? "bg-primary text-white shadow-2xs"
                : "bg-surface-container/70 text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {language === "es" ? "Boletines" : "Bulletins"} ({systemCount})
          </button>

          <button
            onClick={() => setFilterTab("terminology")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              filterTab === "terminology"
                ? "bg-primary text-white shadow-2xs"
                : "bg-surface-container/70 text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {language === "es" ? "Glosarios" : "Glossaries"} ({terminologyCount})
          </button>

          <button
            onClick={() => setFilterTab("resource")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              filterTab === "resource"
                ? "bg-primary text-white shadow-2xs"
                : "bg-surface-container/70 text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {language === "es" ? "Recursos" : "Resources"} ({resourceCount})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative sm:w-56 shrink-0">
          <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === "es" ? "Buscar..." : "Search..."}
            className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-surface-container text-xs text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-0.5"
            >
              <span className="material-symbols-outlined text-[14px]">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Notifications Compact Feed */}
      <div className="space-y-2.5">
        {filteredNotifications.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-2xl p-8 text-center border border-outline-variant/30 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant/40">
              <span className="material-symbols-outlined text-[28px]">
                {searchQuery ? "search_off" : filterTab === "unread" ? "mark_email_read" : "notifications_off"}
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-on-surface">
                {searchQuery
                  ? language === "es"
                    ? `Sin resultados para "${searchQuery}"`
                    : `No results for "${searchQuery}"`
                  : filterTab === "unread"
                  ? language === "es"
                    ? "¡Al día! No tiene notificaciones pendientes"
                    : "You are all caught up! No unread notifications"
                  : language === "es"
                  ? "No hay notificaciones en esta categoría"
                  : "No notifications in this category"}
              </h3>
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="mt-1 px-3 py-1 rounded-xl bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface transition-all cursor-pointer"
              >
                {language === "es" ? "Limpiar búsqueda" : "Clear search"}
              </button>
            )}
          </div>
        ) : (
          filteredNotifications.map((item) => {
            const meta = getCategoryMeta(item.type);

            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3.5 sm:p-4 transition-all border ${
                  !item.read
                    ? "bg-primary/5 border-primary/30 shadow-2xs ring-1 ring-primary/10"
                    : "bg-surface-container-lowest hover:bg-surface-container/40 border-outline-variant/30 shadow-2xs"
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Category Icon */}
                  <div className={`p-2 rounded-xl shrink-0 border self-start ${meta.color}`}>
                    <span className="material-symbols-outlined text-[18px]">{meta.icon}</span>
                  </div>

                  {/* Message Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {!item.read && (
                          <span
                            className="w-2 h-2 rounded-full bg-primary shrink-0"
                            title="Unread message"
                          />
                        )}
                        <h3 className="text-xs sm:text-sm font-bold text-on-surface truncate">
                          {item.title}
                        </h3>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase border shrink-0 ${meta.color}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <span className="text-[10px] text-on-surface-variant font-mono shrink-0">
                        {item.time}
                      </span>
                    </div>

                    <p className="text-xs text-on-surface-variant leading-relaxed font-normal">
                      {item.message}
                    </p>

                    {/* Footer Quick Actions */}
                    <div className="mt-2.5 pt-2 border-t border-outline-variant/15 flex items-center justify-between gap-2 text-xs">
                      {/* Deep Link Action */}
                      <button
                        onClick={() => setActivePath(meta.targetPath)}
                        className="font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer text-[11px]"
                      >
                        <span>{meta.actionLabel}</span>
                        <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                      </button>

                      {/* Read & Dismiss Actions */}
                      <div className="flex items-center gap-2.5">
                        {onToggleRead && (
                          <button
                            type="button"
                            onClick={() => onToggleRead(item.id)}
                            className="text-on-surface-variant hover:text-primary font-semibold cursor-pointer flex items-center gap-1 transition-colors text-[11px]"
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              {item.read ? "mark_email_unread" : "done"}
                            </span>
                            <span>
                              {item.read
                                ? language === "es"
                                  ? "No leído"
                                  : "Unread"
                                : language === "es"
                                ? "Leído"
                                : "Mark read"}
                            </span>
                          </button>
                        )}

                        {onDeleteNotification && (
                          <button
                            type="button"
                            onClick={() => onDeleteNotification(item.id)}
                            className="text-on-surface-variant hover:text-error transition-colors cursor-pointer p-0.5"
                            title="Delete message"
                          >
                            <span className="material-symbols-outlined text-[15px]">close</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
