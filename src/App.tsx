import { useState, useEffect } from "react";
import {
  ActivePath,
  Term,
  GlossarySpace,
  CommunitySuggestion,
  ZeroResultGap,
  EditQueueItem,
  UserRole,
  User,
  AppLanguage,
  NotificationItem,
  SupportTicket,
  NewsArticle,
  InterpreterResource,
} from "./types";
import {
  INITIAL_GLOSSARIES,
  INITIAL_LEGAL_TERMS,
  INITIAL_MEDICAL_TERMS,
  INITIAL_FINANCIAL_TERMS,
  INITIAL_INSURANCE_TERMS,
  INITIAL_EMERGENCY_TERMS,
  INITIAL_LAW_ENFORCEMENT_TERMS,
  INITIAL_AVIATION_TERMS,
  INITIAL_SOCIAL_TERMS,
  INITIAL_GENERAL_TERMS,
  INITIAL_SUGGESTIONS,
  ZERO_RESULT_GAPS,
  EDIT_QUEUE_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_NEWS,
  INITIAL_RESOURCES,
} from "./data/mockData";
import { DatabaseService } from "./lib/database";
import { recordBetaUsage } from "./lib/firebase";
import { sanitizeTerm } from "./lib/sanitizer";
import { deduplicateAndMergeTerms } from "./lib/deduplicator";
import {
  fetchCurrentSession,
  logoutSession,
  publishSharedGlossary,
} from "./lib/authClient";

import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { AiAssistantModal } from "./components/AiAssistantModal";
import { AddTermModal } from "./components/AddTermModal";
import { ExportModal } from "./components/ExportModal";
import { QuickGlossariesDrawer } from "./components/QuickGlossariesDrawer";
import { NotificationsDrawer } from "./components/NotificationsDrawer";
import { ProfileSettingsModal } from "./components/ProfileSettingsModal";
import { SuggestEditModal } from "./components/SuggestEditModal";
import { PosLegendModal } from "./components/PosLegendModal";
import { TermDetailModal } from "./components/TermDetailModal";

import { DashboardView } from "./views/DashboardView";
import { LegalDomainView } from "./views/LegalDomainView";
import { MedicalDomainView } from "./views/MedicalDomainView";
import { AdminConsoleView } from "./views/AdminConsoleView";
import { ExploreView } from "./views/ExploreView";
import { FavoritesView } from "./views/FavoritesView";
import { TecnicoDomainView } from "./views/TecnicoDomainView";
import { FinancieroDomainView } from "./views/FinancieroDomainView";
import { InsuranceDomainView } from "./views/InsuranceDomainView";
import { EmergencyDomainView } from "./views/EmergencyDomainView";
import { LawEnforcementDomainView } from "./views/LawEnforcementDomainView";
import { AviationDomainView } from "./views/AviationDomainView";
import { SocialDomainView } from "./views/SocialDomainView";
import { RecursosView } from "./views/RecursosView";
import { MorphemesView } from "./views/MorphemesView";
import { StudyView } from "./views/StudyView";
import { SupportView } from "./views/SupportView";
import { NotificationsView } from "./views/NotificationsView";
import { AuthView } from "./views/AuthView";

export function App() {
  // Authentication Entry Point State (verified via server session, never trusted from localStorage)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(true);

  const [activePath, setActivePath] = useState<ActivePath>("dashboard");
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [langPair, setLangPair] = useState<"ENG ⇄ ESP" | "ESP ⇄ ENG">("ENG ⇄ ESP");

  // Global i18n Language & Role
  const [language, setLanguage] = useState<AppLanguage>("en");
  const [userRole, setUserRole] = useState<UserRole>("community");

  // Current Logged-in Interpreter Profile
  const [currentUser, setCurrentUser] = useState<User>({
    id: "u-user",
    name: "Professional Interpreter",
    email: "interpreter@domain.org",
    role: "community",
    certTitle: "Certified Professional Interpreter",
    primaryDomain: "Legal & Medical",
    avatarBg: "bg-primary",
  });

  const [glossaries] = useState<GlossarySpace[]>(INITIAL_GLOSSARIES);

  // Term database with automatic sanitization, General seed, and strict duplicate consolidation
  const [allTerms, setAllTerms] = useState<Term[]>(() => {
    const userFavKey = `maestro_favs_u-user`;
    let userFavSet = new Set<string>();
    try {
      const storedFavs = localStorage.getItem(userFavKey);
      if (storedFavs) {
        userFavSet = new Set(JSON.parse(storedFavs));
      }
    } catch {
      // fallback
    }

    let userQuickPinSet = new Set<string>();
    try {
      const storedPins = localStorage.getItem("maestro_user_quick_pins");
      if (storedPins) {
        userQuickPinSet = new Set(JSON.parse(storedPins));
      }
    } catch {
      // fallback
    }

    const saved = localStorage.getItem("maestro_all_terms");
    if (saved) {
      try {
        const parsed: Term[] = JSON.parse(saved);
        const hasInsurance = parsed.some((t) => t.domain === "Insurance");
        const hasEmergency = parsed.some((t) => t.domain === "Emergency");
        const hasLawEnforcement = parsed.some((t) => t.domain === "Law Enforcement");
        const hasAviation = parsed.some((t) => t.domain === "Aviation");
        const hasGeneral = parsed.some((t) => t.domain === "General");

        let combined = [...parsed];
        if (!hasInsurance) combined = [...combined, ...INITIAL_INSURANCE_TERMS];
        if (!hasEmergency) combined = [...combined, ...INITIAL_EMERGENCY_TERMS];
        if (!hasLawEnforcement) combined = [...combined, ...INITIAL_LAW_ENFORCEMENT_TERMS];
        if (!hasAviation) combined = [...combined, ...INITIAL_AVIATION_TERMS];
        if (!hasGeneral) combined = [...combined, ...INITIAL_GENERAL_TERMS];

        const cleaned = combined.map((t) => {
          const sanitized = sanitizeTerm(t);
          return {
            ...sanitized,
            isFavorite: userFavSet.has(sanitized.id),
            isQuickPinned: userQuickPinSet.has(sanitized.id),
          };
        });

        const deduped = deduplicateAndMergeTerms(cleaned, {
          mergeCrossDomain: true,
          mergeNearVariants: true,
        });

        if (deduped.removedCount > 0) {
          const remappedFavs = Array.from(userFavSet).map(
            (id) => deduped.idRemap[id] || id
          );
          localStorage.setItem(
            userFavKey,
            JSON.stringify(Array.from(new Set(remappedFavs)))
          );
          const remappedPins = Array.from(userQuickPinSet).map(
            (id) => deduped.idRemap[id] || id
          );
          localStorage.setItem(
            "maestro_user_quick_pins",
            JSON.stringify(Array.from(new Set(remappedPins)))
          );
        }

        localStorage.setItem("maestro_all_terms", JSON.stringify(deduped.terms));
        return deduped.terms;
      } catch {
        // fallback
      }
    }
    const initial = [
      ...INITIAL_LEGAL_TERMS,
      ...INITIAL_MEDICAL_TERMS,
      ...INITIAL_FINANCIAL_TERMS,
      ...INITIAL_INSURANCE_TERMS,
      ...INITIAL_EMERGENCY_TERMS,
      ...INITIAL_LAW_ENFORCEMENT_TERMS,
      ...INITIAL_AVIATION_TERMS,
      ...INITIAL_SOCIAL_TERMS,
      ...INITIAL_GENERAL_TERMS,
    ].map((t) =>
      sanitizeTerm({
        ...t,
        isFavorite: userFavSet.has(t.id),
        isQuickPinned: false,
      })
    );
    const dedupedInitial = deduplicateAndMergeTerms(initial, {
      mergeCrossDomain: true,
      mergeNearVariants: true,
    });
    localStorage.setItem("maestro_all_terms", JSON.stringify(dedupedInitial.terms));
    return dedupedInitial.terms;
  });

  const [suggestions, setSuggestions] = useState<CommunitySuggestion[]>(INITIAL_SUGGESTIONS);
  const [zeroResultGaps] = useState<ZeroResultGap[]>(ZERO_RESULT_GAPS);
  const [editQueueItems] = useState<EditQueueItem[]>(EDIT_QUEUE_ITEMS);

  // Helper function to get default notifications for a specific user
  const getDefaultNotificationsForUser = (userId: string, role: string): NotificationItem[] => {
    if (role === "admin" || userId.includes("admin")) {
      return [
        {
          id: `notif-admin-welcome-${userId}`,
          title: "Admin Console Active",
          message: "Welcome to the editorial oversight suite. You have full curation authority.",
          time: "Just now",
          read: false,
          type: "system",
        },
      ];
    }
    return [
      {
        id: `notif-user-welcome-${userId}`,
        title: "Welcome to Maestro de Intérpretes",
        message: "Your specialized dual-language terminology suite is ready for your sessions.",
        time: "Just now",
        read: false,
        type: "system",
      },
    ];
  };

  // Notifications state - strictly isolated per user account
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const userId = currentUser?.id || "u-user";
    const userRoleVal = currentUser?.role || userRole || "community";
    const saved = localStorage.getItem(`maestro_notifications_${userId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback
      }
    }
    const defaults = getDefaultNotificationsForUser(userId, userRoleVal);
    localStorage.setItem(`maestro_notifications_${userId}`, JSON.stringify(defaults));
    return defaults;
  });
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    const saved = localStorage.getItem("maestro_support_tickets_v4");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    localStorage.removeItem("maestro_support_tickets");
    localStorage.removeItem("maestro_support_tickets_v2");
    localStorage.removeItem("maestro_support_tickets_v3");
    localStorage.setItem("maestro_support_tickets_v4", JSON.stringify([]));
    return [];
  });
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>(INITIAL_NEWS);

  // Interpreter Resources & Industry Standards State
  const [resources, setResources] = useState<InterpreterResource[]>(() => {
    const saved = localStorage.getItem("maestro_interpreter_resources");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return INITIAL_RESOURCES;
  });

  // Study Engine & Mastered Terms State (per-user persistence)
  const [masteredTermIds, setMasteredTermIds] = useState<string[]>(() => {
    const userId = currentUser?.id || "u-user";
    const saved = localStorage.getItem(`maestro_mastered_${userId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return [];
  });

  const [studySessionsCount, setStudySessionsCount] = useState<number>(() => {
    const userId = currentUser?.id || "u-user";
    const saved = localStorage.getItem(`maestro_study_sessions_${userId}`);
    return saved ? parseInt(saved, 10) || 0 : 0;
  });

  const [initialStudyDeck, setInitialStudyDeck] = useState<
    "all" | "favorites" | "Legal" | "Medical" | "Financial" | "Social" | "Technical" | "morphemes" | "acronyms"
  >("all");

  const [searchQueryCount, setSearchQueryCount] = useState<number>(() => {
    const saved = localStorage.getItem("maestro_search_count");
    return saved ? parseInt(saved, 10) || 0 : 0;
  });

  // Verify active server session on initial mount
  useEffect(() => {
    let active = true;
    fetchCurrentSession()
      .then(({ user }) => {
        if (!active) return;
        if (user) {
          setCurrentUser(user);
          setUserRole(user.role);
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setUserRole("community");
        }
        // Clean up legacy client-trusted auth flags
        localStorage.removeItem("maestro_authenticated");
        localStorage.removeItem("maestro_user_role");
        localStorage.removeItem("maestro_current_user");
      })
      .finally(() => {
        if (active) setIsCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const reportTermPersistenceError = (message: string, error: unknown) => {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    console.error(message, error);
    setNotifications((prev) => [
      {
        id: `term-sync-${Date.now()}`,
        title: language === "es" ? "Error de sincronización" : "Synchronization error",
        message: `${message}${detail}`,
        time: "Just now",
        read: false,
        type: "system",
      },
      ...prev,
    ]);
  };

  // Load the shared glossary through the authenticated server API.
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    DatabaseService.loadAllTerms()
      .then((serverTerms) => {
        if (!active || serverTerms.length === 0) return;
        setAllTerms((prev) => {
          const persistedTermsById = new Map(
            serverTerms.map((term) => [term.id, sanitizeTerm(term)])
          );
          const sourceTerms = [
            ...persistedTermsById.values(),
            ...prev
              .filter((term) => !persistedTermsById.has(term.id))
              .map((term) => sanitizeTerm(term)),
          ];

          const userId = currentUser?.id || "u-user";
          let favSet = new Set<string>();
          try {
            const stored = localStorage.getItem(`maestro_favs_${userId}`);
            if (stored) favSet = new Set(JSON.parse(stored));
          } catch {
            // Ignore invalid local favorites and continue loading shared terms.
          }
          let pinSet = new Set<string>();
          try {
            const storedPins = localStorage.getItem("maestro_user_quick_pins");
            if (storedPins) pinSet = new Set(JSON.parse(storedPins));
          } catch {
            // Ignore invalid local pins and continue loading shared terms.
          }

          const synced = sourceTerms.map((term) => ({
            ...term,
            isFavorite: favSet.has(term.id),
            isQuickPinned: pinSet.has(term.id),
          }));
          localStorage.setItem("maestro_all_terms", JSON.stringify(synced));
          return synced;
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        reportTermPersistenceError(
          language === "es"
            ? "No se pudo cargar el glosario persistido en el servidor."
            : "Could not load the persisted server glossary.",
          error
        );
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, currentUser?.id]);

  // Sync per-user study & notification state when currentUser changes
  useEffect(() => {
    const userId = currentUser?.id || "u-user";
    const userRoleVal = currentUser?.role || userRole || "community";
    const masteredKey = `maestro_mastered_${userId}`;
    const sessionsKey = `maestro_study_sessions_${userId}`;
    const notifKey = `maestro_notifications_${userId}`;

    try {
      const storedMastered = localStorage.getItem(masteredKey);
      setMasteredTermIds(storedMastered ? JSON.parse(storedMastered) : []);
    } catch {
      setMasteredTermIds([]);
    }

    const storedSessions = localStorage.getItem(sessionsKey);
    setStudySessionsCount(storedSessions ? parseInt(storedSessions, 10) || 0 : 0);

    try {
      const storedNotifs = localStorage.getItem(notifKey);
      if (storedNotifs) {
        setNotifications(JSON.parse(storedNotifs));
      } else {
        const defaults = getDefaultNotificationsForUser(userId, userRoleVal);
        localStorage.setItem(notifKey, JSON.stringify(defaults));
        setNotifications(defaults);
      }
    } catch {
      setNotifications([]);
    }
  }, [currentUser?.id]);

  // Sync notifications to per-user storage
  useEffect(() => {
    const userId = currentUser?.id || "u-user";
    localStorage.setItem(`maestro_notifications_${userId}`, JSON.stringify(notifications));
  }, [notifications, currentUser?.id]);

  useEffect(() => {
    localStorage.setItem("maestro_all_terms", JSON.stringify(allTerms));
  }, [allTerms]);

  useEffect(() => {
    localStorage.setItem("maestro_support_tickets_v4", JSON.stringify(supportTickets));
  }, [supportTickets]);

  useEffect(() => {
    localStorage.setItem("maestro_interpreter_resources", JSON.stringify(resources));
  }, [resources]);

  // Sync per-user favorites whenever the logged-in user changes (new accounts start with 0 favorites)
  useEffect(() => {
    const userId = currentUser?.id || "u-user";
    const userFavKey = `maestro_favs_${userId}`;
    let favSet = new Set<string>();
    try {
      const stored = localStorage.getItem(userFavKey);
      if (stored) {
        favSet = new Set(JSON.parse(stored));
      }
    } catch {
      // fallback
    }

    setAllTerms((prev) => {
      let changed = false;
      const updated = prev.map((t) => {
        const shouldBeFav = favSet.has(t.id);
        if (t.isFavorite !== shouldBeFav) {
          changed = true;
          return { ...t, isFavorite: shouldBeFav };
        }
        return t;
      });
      if (changed) {
        localStorage.setItem("maestro_all_terms", JSON.stringify(updated));
        return updated;
      }
      return prev;
    });
  }, [currentUser?.id]);

  // Modals state
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isPosLegendOpen, setIsPosLegendOpen] = useState(false);
  const [isAddTermOpen, setIsAddTermOpen] = useState(false);
  const [addTermDefaultQuery, setAddTermDefaultQuery] = useState("");
  const [editingTerm, setEditingTerm] = useState<Term | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isQuickDrawerOpen, setIsQuickDrawerOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const [isSuggestEditOpen, setIsSuggestEditOpen] = useState(false);
  const [selectedTermForSuggestion, setSelectedTermForSuggestion] = useState<Term | null>(null);
  const [selectedTermForDetail, setSelectedTermForDetail] = useState<Term | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const handleSelectTerm = (term: Term) => {
    setSelectedTermForDetail(term);
    setIsDetailModalOpen(true);
  };

  // Global search submission handler
  const handleSearchSubmit = (queryText: string) => {
    setGlobalSearchQuery(queryText);
    if (queryText.trim().length > 0) {
      setSearchQueryCount((prev) => {
        const next = prev + 1;
        localStorage.setItem("maestro_search_count", next.toString());
        return next;
      });
      if (
        activePath !== "domain-legal" &&
        activePath !== "domain-medico" &&
        activePath !== "domain-financiero" &&
        activePath !== "domain-insurance" &&
        activePath !== "domain-emergency" &&
        activePath !== "domain-law-enforcement" &&
        activePath !== "domain-social" &&
        activePath !== "domain-aviation" &&
        activePath !== "domain-tecnico" &&
        activePath !== "favorites"
      ) {
        setActivePath("explore");
      }
    }
  };

  // Study Activity & Mastered Handlers
  const handleRecordStudyActivity = () => {
    const userId = currentUser?.id || "u-user";
    setStudySessionsCount((prev) => {
      const updated = prev + 1;
      localStorage.setItem(`maestro_study_sessions_${userId}`, updated.toString());
      return updated;
    });

    setCurrentUser((prev) => ({
      ...prev,
      studySessionsCount: (prev.studySessionsCount || 0) + 1,
      masteredTermsCount: masteredTermIds.length,
    }));
  };

  const handleToggleMastered = (termId: string) => {
    const userId = currentUser?.id || "u-user";
    setMasteredTermIds((prev) => {
      const exists = prev.includes(termId);
      const updated = exists ? prev.filter((id) => id !== termId) : [...prev, termId];
      localStorage.setItem(`maestro_mastered_${userId}`, JSON.stringify(updated));

      if (!exists) {
        // Just mastered a term -> record study activity
        handleRecordStudyActivity();
      }

      setCurrentUser((userPrev) => ({
        ...userPrev,
        masteredTermsCount: updated.length,
      }));

      return updated;
    });
  };

  const handleNavigateToStudy = (deck?: string) => {
    if (deck) {
      setInitialStudyDeck(deck as any);
    }
    setActivePath("study");
  };

  // Calculate unread notification count
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const handleToggleFavorite = (termId: string) => {
    const userId = currentUser?.id || "u-user";
    const userFavKey = `maestro_favs_${userId}`;
    setAllTerms((prev) => {
      const updated = prev.map((t) => (t.id === termId ? { ...t, isFavorite: !t.isFavorite } : t));
      const favoriteIds = updated.filter((t) => t.isFavorite).map((t) => t.id);
      localStorage.setItem(userFavKey, JSON.stringify(favoriteIds));
      localStorage.setItem("maestro_all_terms", JSON.stringify(updated));
      DatabaseService.saveUserFavorites(userId, favoriteIds);
      return updated;
    });
  };

  const handleTogglePin = (termId: string) => {
    setAllTerms((prev) => {
      const updated = prev.map((t) => (t.id === termId ? { ...t, isQuickPinned: !t.isQuickPinned } : t));
      const pinnedIds = updated.filter((t) => t.isQuickPinned).map((t) => t.id);
      localStorage.setItem("maestro_user_quick_pins", JSON.stringify(pinnedIds));
      localStorage.setItem("maestro_all_terms", JSON.stringify(updated));
      return updated;
    });
  };

  const handleAddQuickTerm = (termEng: string, termSpa: string, domainStr: string) => {
    const newTerm: Term = {
      id: `quick-${Date.now()}`,
      domain: (domainStr as any) || "Legal",
      glossaryId: "quick-custom",
      termEng,
      termSpa,
      pos: "N. PHRASE",
      definition: "Interpreter's custom live session field reference term.",
      isQuickPinned: true,
      tags: ["CUSTOM QUICK TERM"],
    };
    setAllTerms((prev) => {
      const updated = [newTerm, ...prev];
      const pinnedIds = updated.filter((t) => t.isQuickPinned).map((t) => t.id);
      localStorage.setItem("maestro_user_quick_pins", JSON.stringify(pinnedIds));
      localStorage.setItem("maestro_all_terms", JSON.stringify(updated));
      recordBetaUsage("term");
      return updated;
    });
  };

  const handleUpdateProfile = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    setUserRole(updatedUser.role);
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setUserRole(user.role);
    setIsAuthenticated(true);
    setActivePath("dashboard");
  };

  const handleLogout = async () => {
    await logoutSession();
    setIsAuthenticated(false);
    localStorage.removeItem("maestro_authenticated");
    localStorage.removeItem("maestro_current_user");
    localStorage.removeItem("maestro_user_role");
    setUserRole("community");
    setCurrentUser({
      id: "u-user",
      name: "Professional Interpreter",
      email: "interpreter@domain.org",
      role: "community",
      certTitle: "Certified Professional Interpreter",
      primaryDomain: "Legal & Medical",
      avatarBg: "bg-primary",
    });
  };

  const handleUpdateTerm = async (updatedTerm: Term) => {
    const clean = sanitizeTerm(updatedTerm);
    await DatabaseService.saveTerm(clean);
    setAllTerms((prev) => prev.map((term) => (term.id === clean.id ? clean : term)));
    if (selectedTermForDetail?.id === clean.id) {
      setSelectedTermForDetail(clean);
    }
    const newNotif: NotificationItem = {
      id: "notif-edit-" + Date.now(),
      title: language === "es" ? "Término Actualizado" : "Term Updated",
      message:
        language === "es"
          ? `"${clean.termEng}" ha sido actualizado en el glosario maestro.`
          : `"${clean.termEng}" has been updated in the master glossary.`,
      time: "Just now",
      read: false,
      type: "system",
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handlePublishSharedGlossary = async () => {
    const res = await publishSharedGlossary(allTerms);
    const newNotif: NotificationItem = {
      id: "notif-pub-" + Date.now(),
      title: language === "es" ? "Glosario Publicado para el Equipo" : "Shared Glossary Published",
      message:
        language === "es"
          ? `Se publicaron ${res.count} términos únicos en el servidor para todos los colegas que inicien sesión.`
          : `Published ${res.count} unique terms to the shared team glossary.`,
      time: "Just now",
      read: false,
      type: "approval",
    };
    setNotifications((prev) => [newNotif, ...prev]);
    return res;
  };

  const handleAddTerm = async (newTermData: Omit<Term, "id">) => {
    const newTerm: Term = {
      ...newTermData,
      id: `custom-${Date.now()}`,
    };

    if (userRole === "admin") {
      const mergedResult = deduplicateAndMergeTerms([newTerm, ...allTerms], {
        mergeCrossDomain: true,
        mergeNearVariants: true,
      });
      const savedTermId = mergedResult.idRemap[newTerm.id] || newTerm.id;
      const savedTerm = mergedResult.terms.find((term) => term.id === savedTermId);
      if (!savedTerm) {
        throw new Error("The new term was not present in the deduplicated glossary.");
      }
      await DatabaseService.saveTerm(savedTerm);
      setAllTerms(mergedResult.terms);
      recordBetaUsage("term");

      const newNotification: NotificationItem = {
        id: "notif-add-" + Date.now(),
        title: language === "es" ? "Término Publicado (Admin)" : "Term Published (Admin)",
        message: language === "es"
          ? `"${newTerm.termEng}" se ha incorporado directamente al glosario maestro.`
          : `"${newTerm.termEng}" has been published directly to the master glossary.`,
        time: "Just now",
        read: false,
        type: "system",
      };
      setNotifications((prev) => [newNotification, ...prev]);
    } else {
      // Community Users suggest terms: creates suggestion + editorial ticket for curation
      const newSug: CommunitySuggestion = {
        id: "sug-" + Date.now(),
        term: newTerm.termEng,
        suggestedAlt: newTerm.termSpa,
        regionalTag: newTerm.tags?.[0] || "General",
        type: "alt",
        status: "pending",
        submittedBy: currentUser?.name || "Community Interpreter",
        submittedAt: "Just now",
      };
      setSuggestions((prev) => [newSug, ...prev]);
      DatabaseService.saveSuggestion(newSug);

      const newTicket: SupportTicket = {
        id: "ticket-" + Date.now(),
        subject: `[Term Suggestion] ${newTerm.termEng} → ${newTerm.termSpa} (${newTerm.domain})`,
        category: "Terminology Issue",
        priority: "Medium",
        description: `Domain: ${newTerm.domain}\nDefinition: ${newTerm.definition || "N/A"}\nContext Usage (ENG): ${newTerm.contextSentenceEng || "N/A"}\nContext Usage (SPA): ${newTerm.contextSentenceSpa || "N/A"}\nSubmitted by: ${currentUser?.name || "Interpreter"} (${currentUser?.email || "verified"})`,
        status: "Open",
        createdAt: new Date().toLocaleDateString(),
        userEmail: currentUser?.email || "interpreter@domain.org",
        adminEmail: "editorial-admin@wiki-interpreter.org",
      };
      setSupportTickets((prev) => [newTicket, ...prev]);
      DatabaseService.saveSupportTicket(newTicket);
      recordBetaUsage("proposal");

      const newNotification: NotificationItem = {
        id: "notif-add-" + Date.now(),
        title: language === "es" ? "Propuesta de Término Enviada" : "Term Suggestion Queued",
        message: language === "es"
          ? `Su propuesta para "${newTerm.termEng}" ha sido enviada al comité editorial para validación.`
          : `Your proposal for "${newTerm.termEng}" has been submitted for editorial curation.`,
        time: "Just now",
        read: false,
        type: "suggestion",
      };
      setNotifications((prev) => [newNotification, ...prev]);
    }
  };

  const handleOpenSuggestEdit = (term: Term) => {
    setSelectedTermForSuggestion(term);
    setIsSuggestEditOpen(true);
  };

  const handleSubmitSuggestion = (
    term: Term,
    proposedAlt: string,
    note: string,
    regionalTag?: string
  ) => {
    const newTicket: SupportTicket = {
      id: "ticket-" + Date.now(),
      subject: `[Term Revision] ${term.termEng}: ${proposedAlt || term.termSpa}`,
      category: "Terminology Issue",
      priority: "Medium",
      description: `Target Term: "${term.termEng}" (${term.domain}).\nCurrent Official Translation: "${term.termSpa}".\nProposed Alternative / Revision: "${proposedAlt}".\nRegional / Jurisdictional Tag: ${regionalTag || "Universal"}.\nInterpreter Justification: ${note}\nSubmitted by: ${currentUser?.name || "Interpreter"} (${currentUser?.email || "verified"})`,
      status: "Open",
      createdAt: new Date().toLocaleDateString(),
      userEmail: currentUser?.email || "interpreter@domain.org",
      adminEmail: "editorial-admin@wiki-interpreter.org",
    };
    setSupportTickets((prev) => [newTicket, ...prev]);
    DatabaseService.saveSupportTicket(newTicket);

    const newSug: CommunitySuggestion = {
      id: "sug-" + Date.now(),
      term: term.termEng,
      suggestedAlt: proposedAlt,
      regionalTag: regionalTag,
      type: "alt",
      status: "pending",
      submittedBy: currentUser?.name || "Certified Interpreter",
      submittedAt: "Just now",
    };
    setSuggestions((prev) => [newSug, ...prev]);
    DatabaseService.saveSuggestion(newSug);
    recordBetaUsage("proposal");

    const newNotification: NotificationItem = {
      id: "notif-sug-" + Date.now(),
      title: language === "es" ? "Sugerencia Enviada al Comité" : "Term Revision Queued",
      message: language === "es"
        ? `Su revisión para "${term.termEng}" ha creado el ticket #${newTicket.id}. Recibirá respuesta de los administradores.`
        : `Your revision for "${term.termEng}" created ticket #${newTicket.id}. Curators will review and reply.`,
      time: "Just now",
      read: false,
      type: "suggestion",
    };
    setNotifications((prev) => [newNotification, ...prev]);
  };

  const handleOpenAddTermForQuery = (query: string) => {
    setAddTermDefaultQuery(query);
    setIsAddTermOpen(true);
  };

  const handleToggleLanguage = () => {
    setLanguage((prev) => (prev === "en" ? "es" : "en"));
  };

  const handleMarkAllNotificationsRead = () => {
    const userId = currentUser?.id || "u-user";
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      localStorage.setItem(`maestro_notifications_${userId}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleClearAllNotifications = () => {
    const userId = currentUser?.id || "u-user";
    setNotifications([]);
    localStorage.setItem(`maestro_notifications_${userId}`, JSON.stringify([]));
  };

  const handleToggleNotificationRead = (id: string) => {
    const userId = currentUser?.id || "u-user";
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n));
      localStorage.setItem(`maestro_notifications_${userId}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleDeleteNotification = (id: string) => {
    const userId = currentUser?.id || "u-user";
    setNotifications((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      localStorage.setItem(`maestro_notifications_${userId}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleCreateSupportTicket = (ticket: Omit<SupportTicket, "id" | "createdAt" | "status">) => {
    const newT: SupportTicket = {
      ...ticket,
      id: "ticket-" + Date.now(),
      createdAt: new Date().toLocaleDateString(),
      status: "Open",
    };
    setSupportTickets((prev) => [newT, ...prev]);
    DatabaseService.saveSupportTicket(newT);
  };

  const handleReplySupportTicket = (ticketId: string, replyMessage: string, authorName: string) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const dateStr = new Date().toLocaleDateString();
    setSupportTickets((prev) =>
      prev.map((t) => {
        if (t.id === ticketId) {
          const newResponses = [
            ...(t.responses || []),
            {
              author: authorName,
              message: replyMessage,
              timestamp: `${dateStr} ${timeStr}`,
            },
          ];
          const updated = {
            ...t,
            status: "Resolved" as const,
            responses: newResponses,
          };
          DatabaseService.saveSupportTicket(updated);
          return updated;
        }
        return t;
      })
    );

    const newNotification: NotificationItem = {
      id: "notif-reply-" + Date.now(),
      title: language === "es" ? "Respuesta a su Consulta" : "Support Ticket Update",
      message: language === "es"
        ? `El administrador ${authorName} ha respondido al ticket #${ticketId}.`
        : `Admin curator ${authorName} replied to ticket #${ticketId}.`,
      time: "Just now",
      read: false,
      type: "approval",
    };
    setNotifications((prev) => [newNotification, ...prev]);
  };

  const handleUpdateTicketStatus = (ticketId: string, newStatus: SupportTicket["status"]) => {
    setSupportTickets((prev) =>
      prev.map((t) => {
        if (t.id === ticketId) {
          const updated = { ...t, status: newStatus };
          DatabaseService.saveSupportTicket(updated);
          return updated;
        }
        return t;
      })
    );
  };

  const handleAddNewsArticle = (art: NewsArticle) => {
    setNewsArticles((prev) => [art, ...prev]);
  };

  const handleDeleteNewsArticle = (artId: string) => {
    setNewsArticles((prev) => prev.filter((a) => a.id !== artId));
  };

  const handleDeleteTerm = async (termId: string) => {
    await DatabaseService.deleteTerm(termId);
    setAllTerms((prev) => prev.filter((term) => term.id !== termId));
  };

  const handleDeleteAllImportedTerms = () => {
    setAllTerms((prev) => {
      const updated = prev.filter(
        (t) =>
          !t.tags?.includes("CSV IMPORT") &&
          !t.id.startsWith("csv-") &&
          t.glossaryId !== "imported-csv"
      );
      localStorage.setItem("maestro_all_terms", JSON.stringify(updated));
      return updated;
    });

    const newNotif: NotificationItem = {
      id: "notif-purge-" + Date.now(),
      title: language === "es" ? "Términos CSV Eliminados" : "CSV Terms Purged",
      message:
        language === "es"
          ? "Todos los términos cargados mediante CSV han sido eliminados de la base de datos."
          : "All terms uploaded via CSV have been removed from the database.",
      time: "Just now",
      read: false,
      type: "resource",
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handleResetToCleanBaseTerms = () => {
    const userId = currentUser?.id || "u-user";
    localStorage.removeItem(`maestro_favs_${userId}`);
    DatabaseService.saveUserFavorites(userId, []);

    const initial = [
      ...INITIAL_LEGAL_TERMS,
      ...INITIAL_MEDICAL_TERMS,
      ...INITIAL_FINANCIAL_TERMS,
      ...INITIAL_INSURANCE_TERMS,
      ...INITIAL_EMERGENCY_TERMS,
      ...INITIAL_LAW_ENFORCEMENT_TERMS,
      ...INITIAL_AVIATION_TERMS,
      ...INITIAL_SOCIAL_TERMS,
      ...INITIAL_GENERAL_TERMS,
    ].map((t) =>
      sanitizeTerm({
        ...t,
        isFavorite: false,
        isQuickPinned: false,
      })
    );
    const deduped = deduplicateAndMergeTerms(initial, {
      mergeCrossDomain: true,
      mergeNearVariants: true,
    });
    setAllTerms(deduped.terms);
    localStorage.setItem("maestro_all_terms", JSON.stringify(deduped.terms));

    const newNotif: NotificationItem = {
      id: "notif-reset-" + Date.now(),
      title: language === "es" ? "Glosarios Oficiales Restaurados" : "Default Glossaries Restored",
      message:
        language === "es"
          ? "La base de datos se ha restablecido a su estado limpio inicial con acentos verificados y 0 favoritos."
          : "The database has been reset to its clean initial state with verified accents and 0 favorites.",
      time: "Just now",
      read: false,
      type: "approval",
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handleClearAllTerms = () => {
    setAllTerms([]);
    localStorage.setItem("maestro_all_terms", JSON.stringify([]));

    const newNotif: NotificationItem = {
      id: "notif-clear-" + Date.now(),
      title: language === "es" ? "Base de Datos Vaciada" : "Database Cleared",
      message:
        language === "es"
          ? "Se han eliminado todos los términos. La base de datos contiene 0 registros."
          : "All terms have been cleared. Database is now at 0 records.",
      time: "Just now",
      read: false,
      type: "system",
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handleRepairAllAccents = () => {
    setAllTerms((prev) => {
      const repaired = prev.map((t) => sanitizeTerm(t));
      localStorage.setItem("maestro_all_terms", JSON.stringify(repaired));
      return repaired;
    });

    const newNotif: NotificationItem = {
      id: "notif-repair-" + Date.now(),
      title: language === "es" ? "Acentos Reparados" : "Accents Restored",
      message:
        language === "es"
          ? "Se han restaurado los acentos y eliminado los espacios erróneos en todos los términos activos."
          : "Accents have been restored and broken vowel spaces fixed across all active terms.",
      time: "Just now",
      read: false,
      type: "approval",
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handleUpdateTermDomain = async (termId: string, newDomain: Term["domain"]) => {
    const term = allTerms.find((item) => item.id === termId);
    if (!term) return;
    const updatedTerm = { ...term, domain: newDomain };
    try {
      await DatabaseService.saveTerm(updatedTerm);
      setAllTerms((prev) => prev.map((item) => item.id === termId ? updatedTerm : item));
    } catch (error) {
      reportTermPersistenceError(
        language === "es" ? "No se pudo guardar el dominio del término." : "Could not save the term domain.",
        error
      );
    }
  };

  const handleUpdateTermPos = async (termId: string, newPos: string) => {
    const term = allTerms.find((item) => item.id === termId);
    if (!term) return;
    const updatedTerm = { ...term, pos: newPos };
    try {
      await DatabaseService.saveTerm(updatedTerm);
      setAllTerms((prev) => prev.map((item) => item.id === termId ? updatedTerm : item));
    } catch (error) {
      reportTermPersistenceError(
        language === "es" ? "No se pudo guardar la parte de la oración." : "Could not save the part of speech.",
        error
      );
    }
  };

  const handleClearAllFavorites = () => {
    const userId = currentUser?.id || "u-user";
    localStorage.removeItem(`maestro_favs_${userId}`);
    DatabaseService.saveUserFavorites(userId, []);
    setAllTerms((prev) => {
      const updated = prev.map((t) => ({ ...t, isFavorite: false }));
      localStorage.setItem("maestro_all_terms", JSON.stringify(updated));
      return updated;
    });
  };

  const handleBulkImportTerms = async (newTerms: Term[]) => {
    const taggedBatch = newTerms.map((nt) =>
      sanitizeTerm({
        ...nt,
        tags: nt.tags?.includes("CSV IMPORT") ? nt.tags : [...(nt.tags || []), "CSV IMPORT"],
      })
    );

    const batchDeduped = deduplicateAndMergeTerms(taggedBatch, {
      mergeCrossDomain: true,
      mergeNearVariants: true,
    });

    const combinedResult = deduplicateAndMergeTerms([...allTerms, ...batchDeduped.terms], {
      mergeCrossDomain: true,
      mergeNearVariants: true,
    });

    await DatabaseService.saveTermsBulk(combinedResult.terms);

    const userId = currentUser?.id || "u-user";
    const remappedFavs = combinedResult.terms.filter((t) => t.isFavorite).map((t) => t.id);
    const remappedPins = combinedResult.terms.filter((t) => t.isQuickPinned).map((t) => t.id);
    localStorage.setItem(`maestro_favs_${userId}`, JSON.stringify(remappedFavs));
    localStorage.setItem("maestro_user_quick_pins", JSON.stringify(remappedPins));

    setAllTerms(combinedResult.terms);
    localStorage.setItem("maestro_all_terms", JSON.stringify(combinedResult.terms));

    const netAdded = combinedResult.uniqueCount - allTerms.length;
    const duplicatesMerged = newTerms.length - Math.max(0, netAdded);

    const newNotif: NotificationItem = {
      id: "notif-csv-" + Date.now(),
      title: language === "es" ? "Importación Masiva y Fusión de Variantes" : "Bulk Import & Variant Merge Complete",
      message:
        language === "es"
          ? `Se procesaron ${newTerms.length} filas: ${Math.max(0, netAdded)} términos únicos agregados y ${Math.max(0, duplicatesMerged)} duplicados fusionados conservando todas sus variantes (${combinedResult.uniqueCount} total).`
          : `Processed ${newTerms.length} rows: ${Math.max(0, netAdded)} unique terms added and ${Math.max(0, duplicatesMerged)} duplicates merged preserving all variants (${combinedResult.uniqueCount} total).`,
      time: "Just now",
      read: false,
      type: "suggestion",
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handleAddResource = (newRes: Omit<InterpreterResource, "id">) => {
    const resItem: InterpreterResource = {
      ...newRes,
      id: "res-" + Date.now(),
    };
    setResources((prev) => {
      const updated = [resItem, ...prev];
      localStorage.setItem("maestro_interpreter_resources", JSON.stringify(updated));
      DatabaseService.saveResource(resItem);
      return updated;
    });

    const newNotif: NotificationItem = {
      id: "notif-res-" + Date.now(),
      title: language === "es" ? "Nueva Norma Publicada" : "New Industry Standard Published",
      message: language === "es"
        ? `Se ha publicado una nueva norma oficial: "${newRes.titleSpa || newRes.title}".`
        : `New official standard published: "${newRes.title}".`,
      time: "Just now",
      read: false,
      type: "resource",
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const handleDeleteResource = (id: string) => {
    setResources((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      localStorage.setItem("maestro_interpreter_resources", JSON.stringify(updated));
      DatabaseService.deleteResource(id);
      return updated;
    });
  };

  const handleEditResource = (updatedRes: InterpreterResource) => {
    setResources((prev) => {
      const updated = prev.map((r) => (r.id === updatedRes.id ? updatedRes : r));
      localStorage.setItem("maestro_interpreter_resources", JSON.stringify(updated));
      DatabaseService.saveResource(updatedRes);
      return updated;
    });
  };

  // Checking verified server session before rendering login or app
  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-surface-container-low font-sans text-on-surface antialiased flex flex-col justify-center items-center py-10 px-4">
        <div className="flex flex-col items-center gap-3 text-on-surface-variant">
          <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary flex items-center justify-center animate-pulse">
            <span className="material-symbols-outlined text-[24px]">translate</span>
          </div>
          <span className="text-xs font-semibold">
            {language === "es" ? "Verificando sesión..." : "Verifying session..."}
          </span>
        </div>
      </div>
    );
  }

  // If user is not authenticated, display dedicated Login Screen as the 1st screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-surface-container-low font-sans text-on-surface antialiased flex flex-col justify-center items-center py-10 px-4">
        <AuthView
          onLoginSuccess={handleLoginSuccess}
          language={language}
          onToggleLanguage={handleToggleLanguage}
        />
      </div>
    );
  }

  const legalTerms = allTerms.filter((t) => t.domain === "Legal");
  const medicalTerms = allTerms.filter((t) => t.domain === "Medical");
  const financialTerms = allTerms.filter((t) => t.domain === "Financial");
  const insuranceTerms = allTerms.filter((t) => t.domain === "Insurance");
  const emergencyTerms = allTerms.filter((t) => t.domain === "Emergency");
  const lawEnforcementTerms = allTerms.filter((t) => t.domain === "Law Enforcement");
  const socialTerms = allTerms.filter((t) => t.domain === "Social");
  const aviationTerms = allTerms.filter((t) => t.domain === "Aviation");
  const tecnicoTerms = allTerms.filter((t) => t.domain === "Technical");
  const favoriteTerms = allTerms.filter((t) => t.isFavorite);

  return (
    <div className="min-h-screen bg-surface font-sans text-on-surface antialiased flex flex-col">
      {/* Fixed Sidebar */}
      <Sidebar
        activePath={activePath}
        setActivePath={setActivePath}
        language={language}
        userRole={userRole}
        currentUser={currentUser}
        onOpenSettingsModal={() => setIsProfileSettingsOpen(true)}
        onOpenQuickGlossary={() => setIsQuickDrawerOpen(true)}
      />

      {/* Fixed Top Header */}
      <Header
        searchQuery={globalSearchQuery}
        setSearchQuery={setGlobalSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
        unreadCount={unreadNotificationsCount}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        userRole={userRole}
        onOpenSettingsModal={() => setIsProfileSettingsOpen(true)}
        onOpenQuickGlossary={() => setIsQuickDrawerOpen(true)}
        onNavigateToSupport={() => setActivePath("support")}
        onLogout={handleLogout}
        currentUser={currentUser}
      />

      {/* Main Content View Container */}
      <main className="pl-[280px] pt-16 pb-12 flex-1 flex flex-col overflow-x-hidden">
        {activePath === "dashboard" && (
          <DashboardView
            setActivePath={setActivePath}
            suggestions={suggestions}
            setSuggestions={setSuggestions}
            allTerms={allTerms}
            onToggleFavorite={handleToggleFavorite}
            onSelectTerm={handleSelectTerm}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            newsArticles={newsArticles}
            masteredTermIds={masteredTermIds}
            searchQueryCount={searchQueryCount}
          />
        )}

        {activePath === "domain-legal" && (
          <LegalDomainView
            legalTerms={legalTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "domain-medico" && (
          <MedicalDomainView
            glossaries={glossaries}
            medicalTerms={medicalTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "domain-financiero" && (
          <FinancieroDomainView
            financialTerms={financialTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "domain-insurance" && (
          <InsuranceDomainView
            insuranceTerms={insuranceTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "domain-emergency" && (
          <EmergencyDomainView
            emergencyTerms={emergencyTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "domain-law-enforcement" && (
          <LawEnforcementDomainView
            lawEnforcementTerms={lawEnforcementTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "domain-social" && (
          <SocialDomainView
            socialTerms={socialTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "domain-aviation" && (
          <AviationDomainView
            aviationTerms={aviationTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "admin-console" && (
          <AdminConsoleView
            allTerms={allTerms}
            onDeleteTerm={handleDeleteTerm}
            onDeleteAllImportedTerms={handleDeleteAllImportedTerms}
            onResetAllTerms={handleResetToCleanBaseTerms}
            onClearAllTerms={handleClearAllTerms}
            onRepairAllAccents={handleRepairAllAccents}
            onUpdateTermDomain={handleUpdateTermDomain}
            onUpdateTermPos={handleUpdateTermPos}
            onClearAllFavorites={handleClearAllFavorites}
            onPublishSharedGlossary={handlePublishSharedGlossary}
            onEditTerm={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            zeroResultGaps={zeroResultGaps}
            editQueueItems={editQueueItems}
            onOpenAddTermForQuery={(query) => {
              setEditingTerm(null);
              handleOpenAddTermForQuery(query);
            }}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            onOpenLoginModal={() => setIsProfileSettingsOpen(true)}
            onAddNewsArticle={handleAddNewsArticle}
            onBulkImportTerms={handleBulkImportTerms}
            supportTickets={supportTickets}
            onReplyTicket={handleReplySupportTicket}
            onUpdateTicketStatus={handleUpdateTicketStatus}
            currentUser={currentUser}
            resources={resources}
            onAddResource={handleAddResource}
            onDeleteResource={handleDeleteResource}
            onEditResource={handleEditResource}
          />
        )}

        {activePath === "explore" && (
          <ExploreView
            allTerms={allTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            globalSearchQuery={globalSearchQuery}
            userRole={userRole}
            language={language}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "favorites" && (
          <FavoritesView
            favoriteTerms={favoriteTerms}
            onToggleFavorite={handleToggleFavorite}
            onSelectTerm={handleSelectTerm}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
            onNavigateToStudy={handleNavigateToStudy}
            masteredTermIds={masteredTermIds}
            onToggleMastered={handleToggleMastered}
          />
        )}

        {activePath === "study" && (
          <StudyView
            allTerms={allTerms}
            favoriteTerms={favoriteTerms}
            masteredTermIds={masteredTermIds}
            onToggleMastered={handleToggleMastered}
            onToggleFavorite={handleToggleFavorite}
            studySessionsCount={studySessionsCount}
            onRecordStudyActivity={handleRecordStudyActivity}
            language={language}
            userRole={userRole}
            currentUser={currentUser}
            initialDeck={initialStudyDeck}
          />
        )}

        {activePath === "domain-tecnico" && (
          <TecnicoDomainView
            tecnicoTerms={tecnicoTerms}
            onToggleFavorite={handleToggleFavorite}
            onToggleQuickGlossary={handleTogglePin}
            onSelectTerm={handleSelectTerm}
            onOpenAddTerm={() => {
              setEditingTerm(null);
              setAddTermDefaultQuery("");
              setIsAddTermOpen(true);
            }}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            userRole={userRole}
            language={language}
            globalSearchQuery={globalSearchQuery}
            onSuggestEdit={handleOpenSuggestEdit}
            onAdminEdit={(term) => {
              setEditingTerm(term);
              setIsAddTermOpen(true);
            }}
            onOpenPosLegend={() => setIsPosLegendOpen(true)}
          />
        )}

        {activePath === "recursos" && (
          <RecursosView
            resources={resources}
            userRole={userRole}
            language={language}
            onAddResource={handleAddResource}
            onDeleteResource={handleDeleteResource}
            onEditResource={handleEditResource}
          />
        )}

        {activePath === "morphemes" && (
          <MorphemesView
            language={language}
            userRole={userRole}
          />
        )}

        {activePath === "support" && (
          <SupportView
            language={language}
            tickets={supportTickets}
            onSubmitTicket={handleCreateSupportTicket}
            currentUser={currentUser}
            userRole={userRole}
            onReplyTicket={handleReplySupportTicket}
            onUpdateTicketStatus={handleUpdateTicketStatus}
          />
        )}

        {activePath === "notifications" && (
          <NotificationsView
            notifications={notifications}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onClearAll={handleClearAllNotifications}
            onToggleRead={handleToggleNotificationRead}
            onDeleteNotification={handleDeleteNotification}
            language={language}
            setActivePath={setActivePath}
            userRole={userRole}
          />
        )}
      </main>

      {/* Fixed Footer Status Bar */}
      <Footer
        onToggleQuickGlossaries={() => setIsQuickDrawerOpen(!isQuickDrawerOpen)}
        langPair={langPair}
        setLangPair={setLangPair}
      />

      {/* Interpreter Profile & Settings Modal */}
      <ProfileSettingsModal
        isOpen={isProfileSettingsOpen}
        onClose={() => setIsProfileSettingsOpen(false)}
        currentUser={currentUser}
        onUpdateProfile={handleUpdateProfile}
        language={language}
      />

      {/* Suggest Term Edit / Alternative Modal */}
      <SuggestEditModal
        isOpen={isSuggestEditOpen}
        onClose={() => {
          setIsSuggestEditOpen(false);
          setSelectedTermForSuggestion(null);
        }}
        term={selectedTermForSuggestion}
        language={language}
        currentUser={currentUser}
        onSubmitSuggestion={handleSubmitSuggestion}
      />

      {/* Term Detail Inspection Modal */}
      <TermDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedTermForDetail(null);
        }}
        term={selectedTermForDetail}
        language={language}
        userRole={userRole}
        onToggleFavorite={handleToggleFavorite}
        onToggleQuickGlossary={handleTogglePin}
        onSuggestEdit={handleOpenSuggestEdit}
        onAdminEdit={(term) => {
          setIsDetailModalOpen(false);
          setEditingTerm(term);
          setIsAddTermOpen(true);
        }}
        onOpenPosLegend={() => {
          setIsPosLegendOpen(true);
        }}
        onStudyTerm={() => {
          setIsDetailModalOpen(false);
          setActivePath("study");
        }}
      />

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onClearAll={handleClearAllNotifications}
        onToggleRead={handleToggleNotificationRead}
        onDeleteNotification={handleDeleteNotification}
        onNavigateToFullCenter={() => {
          setIsNotificationsOpen(false);
          setActivePath("notifications");
        }}
        language={language}
      />

      {/* AI Master Interpreter Assistant Modal */}
      <AiAssistantModal
        isOpen={isAiAssistantOpen}
        onClose={() => setIsAiAssistantOpen(false)}
        onAddTerm={handleAddTerm}
      />

      {/* POS & Grammar Legend Modal */}
      <PosLegendModal
        isOpen={isPosLegendOpen}
        onClose={() => setIsPosLegendOpen(false)}
        language={language}
      />

      {/* Add / Edit Term Entry Modal */}
      <AddTermModal
        isOpen={isAddTermOpen}
        onClose={() => {
          setIsAddTermOpen(false);
          setEditingTerm(null);
        }}
        onAddTerm={handleAddTerm}
        onUpdateTerm={handleUpdateTerm}
        editingTerm={editingTerm}
        defaultDomain={
          activePath === "domain-medico"
            ? "Medical"
            : activePath === "domain-tecnico"
            ? "Technical"
            : activePath === "domain-financiero"
            ? "Financial"
            : "Legal"
        }
        defaultQuery={addTermDefaultQuery}
      />

      {/* Export Glossary Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        terms={activePath === "domain-legal" ? legalTerms : allTerms}
        domainName={activePath === "domain-legal" ? "Federal Court Proceedings" : "All Domains"}
      />

      {/* Quick Glossaries Drawer */}
      <QuickGlossariesDrawer
        isOpen={isQuickDrawerOpen}
        onClose={() => setIsQuickDrawerOpen(false)}
        allTerms={allTerms}
        onTogglePin={handleTogglePin}
        onAddQuickTerm={handleAddQuickTerm}
        language={language}
        onSelectTerm={(t) => {
          handleSelectTerm(t);
        }}
      />
    </div>
  );
}

export default App;
