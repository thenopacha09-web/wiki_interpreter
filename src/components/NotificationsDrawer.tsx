import React from "react";
import { NotificationItem, AppLanguage } from "../types";

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onToggleRead?: (id: string) => void;
  onDeleteNotification?: (id: string) => void;
  onNavigateToFullCenter: () => void;
  language: AppLanguage;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onToggleRead,
  onDeleteNotification,
  onNavigateToFullCenter,
  language,
}) => {
  if (!isOpen) return null;

  // STRICT REQUIREMENT: Only show unread notifications in this quick panel
  const unreadNotifications = notifications.filter((n) => !n.read);

  const getCategoryIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "approval":
        return { icon: "verified", color: "text-emerald-600 bg-emerald-500/10" };
      case "suggestion":
        return { icon: "edit_note", color: "text-primary bg-primary/10" };
      case "resource":
        return { icon: "menu_book", color: "text-purple-600 bg-purple-500/10" };
      case "system":
      default:
        return { icon: "campaign", color: "text-secondary bg-secondary/10" };
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-2xs cursor-pointer"
        onClick={onClose}
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-surface-container-lowest border-l border-outline-variant/30 shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-primary/10 text-primary rounded-xl">
                <span className="material-symbols-outlined text-[22px]">notifications</span>
              </div>
              <div>
                <h3 className="font-bold text-on-surface text-base flex items-center gap-2">
                  {language === "es" ? "Notificaciones Sin Leer" : "Unread Notifications"}
                  {unreadNotifications.length > 0 && (
                    <span className="bg-error text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
                      {unreadNotifications.length}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-on-surface-variant">
                  {language === "es" ? "Avisos y mensajes pendientes" : "Pending alerts & messages"}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer"
              title="Close panel"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Quick Header Actions */}
          <div className="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant/20 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface-variant">
              {unreadNotifications.length}{" "}
              {unreadNotifications.length === 1
                ? language === "es" ? "mensaje sin leer" : "unread message"
                : language === "es" ? "mensajes sin leer" : "unread messages"}
            </span>

            {unreadNotifications.length > 0 && (
              <button
                onClick={onMarkAllRead}
                className="px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                title="Mark all as read"
              >
                <span className="material-symbols-outlined text-[15px]">done_all</span>
                <span>{language === "es" ? "Marcar todas como leídas" : "Mark all as read"}</span>
              </button>
            )}
          </div>

          {/* Unread Notifications List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {unreadNotifications.length === 0 ? (
              <div className="py-16 text-center text-on-surface-variant text-xs flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-emerald-600 bg-emerald-500/10">
                  <span className="material-symbols-outlined text-[32px]">mark_email_read</span>
                </div>
                <div>
                  <p className="font-bold text-sm text-on-surface">
                    {language === "es"
                      ? "¡Al día! No hay notificaciones sin leer"
                      : "You're all caught up! No unread notifications"}
                  </p>
                  <p className="text-xs text-on-surface-variant/80 mt-1 max-w-xs mx-auto">
                    {language === "es"
                      ? "Consulte todo el historial de avisos y boletines en la pantalla completa."
                      : "View your full message archive and bulletin history in the Notifications Center."}
                  </p>
                </div>
              </div>
            ) : (
              unreadNotifications.map((item) => {
                const { icon, color } = getCategoryIcon(item.type);

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl p-3.5 transition-all border bg-primary/5 border-primary/25 shadow-2xs"
                  >
                    <div className="flex items-start gap-3">
                      {/* Category Icon */}
                      <div className={`p-2 rounded-xl shrink-0 ${color}`}>
                        <span className="material-symbols-outlined text-[18px]">{icon}</span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <h4 className="text-xs font-bold text-on-surface flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                            <span className="truncate">{item.title}</span>
                          </h4>
                          <span className="text-[10px] text-on-surface-variant/70 shrink-0 font-medium">
                            {item.time}
                          </span>
                        </div>

                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {item.message}
                        </p>

                        {/* Actions */}
                        <div className="mt-2.5 pt-2 border-t border-outline-variant/15 flex items-center justify-between text-[11px]">
                          <span className="text-[10px] font-bold text-on-surface-variant/70 uppercase">
                            {item.type}
                          </span>

                          <div className="flex items-center gap-2">
                            {onToggleRead && (
                              <button
                                type="button"
                                onClick={() => onToggleRead(item.id)}
                                className="text-primary hover:underline font-bold cursor-pointer flex items-center gap-1"
                              >
                                <span className="material-symbols-outlined text-[14px]">check</span>
                                {language === "es" ? "Marcar leído" : "Mark as read"}
                              </button>
                            )}

                            {onDeleteNotification && (
                              <button
                                type="button"
                                onClick={() => onDeleteNotification(item.id)}
                                className="text-on-surface-variant hover:text-error transition-colors cursor-pointer p-0.5"
                                title="Dismiss notification"
                              >
                                <span className="material-symbols-outlined text-[16px]">close</span>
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

          {/* Dedicated Full Screen Button at bottom of drawer */}
          <div className="p-4 border-t border-outline-variant/20 bg-surface-container/60">
            <button
              onClick={() => {
                onClose();
                onNavigateToFullCenter();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-primary text-white hover:bg-primary/95 transition-all text-xs font-bold flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">forum</span>
              <span>
                {language === "es"
                  ? "Ir al Centro de Notificaciones y Mensajes →"
                  : "Go to Notifications & Message Center →"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

