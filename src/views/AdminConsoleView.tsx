import React, { useState, useRef, useEffect } from "react";
import {
  ZeroResultGap,
  EditQueueItem,
  UserRole,
  AppLanguage,
  NewsArticle,
  Term,
  SupportTicket,
  User,
  InterpreterResource,
  AdminUserSummary,
} from "../types";
import { t } from "../data/translations";
import { decodeCSVBuffer } from "../lib/sanitizer";
import { parseGlossaryCSV, generateSampleCSV } from "../lib/csvParser";
import {
  fetchAdminUsers,
  updateUserRoleByAdmin,
  deleteUserByAdmin,
} from "../lib/authClient";

export const DOMAIN_OPTIONS_ASC: { value: Term["domain"]; label: string; name: string; icon: string }[] = [
  { value: "Aviation", label: "✈️ Aviation / Aviación", name: "aviation", icon: "flight" },
  { value: "Emergency", label: "🚨 Emergency / 911", name: "emergency", icon: "emergency" },
  { value: "Financial", label: "🏦 Financial / Bancario", name: "financial", icon: "account_balance" },
  { value: "General", label: "🌐 General / Común", name: "general", icon: "language" },
  { value: "Insurance", label: "🛡️ Insurance / Seguros", name: "insurance", icon: "shield" },
  { value: "Law Enforcement", label: "🚓 Law Enforcement / Policía", name: "law enforcement", icon: "local_police" },
  { value: "Legal", label: "⚖️ Legal / Judicial", name: "legal", icon: "gavel" },
  { value: "Medical", label: "🏥 Medical / Salud", name: "medical", icon: "medical_services" },
  { value: "Social", label: "🤝 Social / Asistencia", name: "social", icon: "handshake" },
  { value: "Technical", label: "⚙️ Technical / Técnico", name: "technical", icon: "settings" },
];

export const POS_OPTIONS_ASC: { value: string; label: string; name: string }[] = [
  { value: "ADJ.", label: "ADJ.", name: "adjective" },
  { value: "ADV.", label: "ADV.", name: "adverb" },
  { value: "CONJ.", label: "CONJ.", name: "conjunction" },
  { value: "IDIOM", label: "IDIOM", name: "idiom" },
  { value: "INTERJ.", label: "INTERJ.", name: "interjection" },
  { value: "N.", label: "N.", name: "noun" },
  { value: "N. PHRASE", label: "N. PHRASE", name: "noun phrase" },
  { value: "PREP.", label: "PREP.", name: "preposition" },
  { value: "PREP. PHRASE", label: "PREP. PHRASE", name: "prepositional phrase" },
  { value: "PRON.", label: "PRON.", name: "pronoun" },
  { value: "V.", label: "V.", name: "verb" },
  { value: "V. PHRASE", label: "V. PHRASE", name: "verb phrase" },
];

interface AdminConsoleViewProps {
  allTerms?: Term[];
  onDeleteTerm?: (termId: string) => Promise<void>;
  onDeleteAllImportedTerms?: () => void;
  onResetAllTerms?: () => void;
  onClearAllTerms?: () => void;
  onRepairAllAccents?: () => void;
  onUpdateTermDomain?: (termId: string, newDomain: Term["domain"]) => void;
  onUpdateTermPos?: (termId: string, newPos: string) => void;
  onClearAllFavorites?: () => void;
  onPublishSharedGlossary?: () => Promise<{ ok: boolean; count: number; updatedAt: string }>;
  onEditTerm?: (term: Term) => void;
  zeroResultGaps: ZeroResultGap[];
  editQueueItems: EditQueueItem[];
  onOpenAddTermForQuery: (query: string) => void;
  onOpenAiAssistant: () => void;
  userRole: UserRole;
  language: AppLanguage;
  onOpenLoginModal: () => void;
  onAddNewsArticle?: (article: NewsArticle) => void;
  onBulkImportTerms?: (terms: Term[]) => Promise<void>;
  supportTickets?: SupportTicket[];
  onReplyTicket?: (ticketId: string, replyMessage: string, authorName: string) => void;
  onUpdateTicketStatus?: (ticketId: string, newStatus: SupportTicket["status"]) => void;
  currentUser?: User;
  resources?: InterpreterResource[];
  onAddResource?: (resource: Omit<InterpreterResource, "id">) => void;
  onDeleteResource?: (id: string) => void;
  onEditResource?: (resource: InterpreterResource) => void;
}

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  allTerms = [],
  onDeleteTerm,
  onDeleteAllImportedTerms,
  onResetAllTerms,
  onClearAllTerms,
  onRepairAllAccents,
  onUpdateTermDomain,
  onUpdateTermPos,
  onClearAllFavorites,
  onPublishSharedGlossary,
  onEditTerm,
  zeroResultGaps,
  editQueueItems,
  onOpenAddTermForQuery,
  onOpenAiAssistant,
  userRole,
  language,
  onOpenLoginModal,
  onAddNewsArticle,
  onBulkImportTerms,
  supportTickets = [],
  onReplyTicket,
  onUpdateTicketStatus,
  currentUser,
  resources = [],
  onAddResource,
  onDeleteResource,
  onEditResource,
}) => {
  const [activeTab, setActiveTab] = useState<
    "overview" | "terms" | "users" | "resources" | "support" | "gaps" | "csv" | "broadcast"
  >("overview");

  const [queueItems, setQueueItems] = useState<EditQueueItem[]>(editQueueItems);
  const [indexOptimizing, setIndexOptimizing] = useState(false);

  // Database Management & Term state
  const [targetDomainMode, setTargetDomainMode] = useState<
    "auto" | "General" | "Medical" | "Financial" | "Social" | "Technical" | "Legal" | "Insurance" | "Emergency" | "Law Enforcement" | "Aviation"
  >("auto");
  const [termSearchQuery, setTermSearchQuery] = useState("");
  const [termDomainFilter, setTermDomainFilter] = useState<
    "All" | "Legal" | "Medical" | "Financial" | "Social" | "Technical" | "General" | "Insurance" | "Emergency" | "Law Enforcement" | "Aviation"
  >("All");
  const [termSourceFilter, setTermSourceFilter] = useState<"All" | "csv" | "core">("All");
  const [confirmAction, setConfirmAction] = useState<
    "purgeCsv" | "resetClean" | "clearAll" | "clearFavs" | null
  >(null);
  const [pendingDeleteTerm, setPendingDeleteTerm] = useState<Term | null>(null);
  const [isDeletingTerm, setIsDeletingTerm] = useState(false);
  const [pendingDeleteResource, setPendingDeleteResource] = useState<InterpreterResource | null>(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState<AdminUserSummary | null>(null);
  const [actionNotification, setActionNotification] = useState<{
    type: "success" | "info" | "warning";
    message: string;
  } | null>(null);

  // Shared Team Glossary Publish State
  const [isPublishingGlossary, setIsPublishingGlossary] = useState(false);
  const [lastPublishedInfo, setLastPublishedInfo] = useState<{ count: number; updatedAt: string } | null>(null);

  // Users & Roles Management State
  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const loadAdminUsers = async () => {
    if (userRole !== "admin") return;
    setIsLoadingUsers(true);
    setUsersError("");
    try {
      const res = await fetchAdminUsers();
      setAdminUsers(res.users || []);
    } catch (err: any) {
      setUsersError(err?.message || "No se pudo cargar la lista de usuarios.");
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (userRole === "admin" && (activeTab === "users" || activeTab === "overview")) {
      loadAdminUsers();
    }
  }, [activeTab, userRole]);

  // Support Tickets Admin State
  const [ticketFilter, setTicketFilter] = useState<"All" | "Open" | "In Progress" | "Resolved">("All");
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [activeReplyingTicketId, setActiveReplyingTicketId] = useState<string | null>(null);

  // New Article Form state
  const [newsTitle, setNewsTitle] = useState("");
  const [newsTitleSpa, setNewsTitleSpa] = useState("");
  const [newsSummary, setNewsSummary] = useState("");
  const [newsCategory, setNewsCategory] = useState<string>("COMMUNITY");
  const [newsPublishedSuccess, setNewsPublishedSuccess] = useState(false);

  // CSV Bulk Upload state
  const [csvRawText, setCsvRawText] = useState("");
  const [parsedCsvTerms, setParsedCsvTerms] = useState<Term[]>([]);
  const [csvUploadSuccess, setCsvUploadSuccess] = useState<number | null>(null);
  const [isUploadingCsv, setIsUploadingCsv] = useState(false);

  // CSV Preview & Interactive Correction state
  const [previewFilterDomain, setPreviewFilterDomain] = useState<string>("all");
  const [previewSearchQuery, setPreviewSearchQuery] = useState<string>("");
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [showAllPreviewTerms, setShowAllPreviewTerms] = useState<boolean>(false);
  const PREVIEW_PAGE_SIZE = 15;

  const handleUpdatePreviewTermDomain = (termId: string, newDomain: Term["domain"]) => {
    setParsedCsvTerms((prev) =>
      prev.map((t) => (t.id === termId ? { ...t, domain: newDomain } : t))
    );
  };

  const handleUpdatePreviewTermPos = (termId: string, newPos: string) => {
    setParsedCsvTerms((prev) =>
      prev.map((t) => (t.id === termId ? { ...t, pos: newPos } : t))
    );
  };

  const handleUpdatePreviewTermField = (
    termId: string,
    field: "termEng" | "termSpa" | "definition",
    value: string
  ) => {
    setParsedCsvTerms((prev) =>
      prev.map((t) => (t.id === termId ? { ...t, [field]: value } : t))
    );
  };

  const handleRemovePreviewTerm = (termId: string) => {
    setParsedCsvTerms((prev) => prev.filter((t) => t.id !== termId));
  };

  // Typeahead keyboard filtering for CSV preview dropdowns
  const domainKeyBufferRef = useRef<{ [termId: string]: { buffer: string; timer: any } }>({});
  const posKeyBufferRef = useRef<{ [termId: string]: { buffer: string; timer: any } }>({});

  const handleDomainSelectKeyDown = (
    e: React.KeyboardEvent<HTMLSelectElement>,
    termId: string
  ) => {
    // Only capture printable character keystrokes
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!domainKeyBufferRef.current[termId]) {
        domainKeyBufferRef.current[termId] = { buffer: "", timer: null };
      }
      const item = domainKeyBufferRef.current[termId];
      item.buffer += e.key.toLowerCase();
      clearTimeout(item.timer);
      item.timer = setTimeout(() => {
        item.buffer = "";
      }, 800);

      const buf = item.buffer;

      // If single character, allow cycling through matching options (e.g. pressing 'l' cycles Legal -> Law Enforcement)
      if (buf.length === 1) {
        const currentTerm = parsedCsvTerms.find((t) => t.id === termId);
        const charMatches = DOMAIN_OPTIONS_ASC.filter(
          (opt) =>
            opt.value.toLowerCase().startsWith(buf) ||
            opt.name.startsWith(buf) ||
            opt.label.toLowerCase().includes(buf)
        );
        if (charMatches.length > 0) {
          const currentIndex = charMatches.findIndex(
            (opt) => opt.value === currentTerm?.domain
          );
          const nextOpt =
            currentIndex >= 0 && currentIndex < charMatches.length - 1
              ? charMatches[currentIndex + 1]
              : charMatches[0];
          handleUpdatePreviewTermDomain(termId, nextOpt.value);
          return;
        }
      }

      const match = DOMAIN_OPTIONS_ASC.find(
        (opt) =>
          opt.value.toLowerCase().startsWith(buf) ||
          opt.name.startsWith(buf) ||
          opt.label.toLowerCase().includes(buf)
      );
      if (match) {
        handleUpdatePreviewTermDomain(termId, match.value);
      }
    }
  };

  const handlePosSelectKeyDown = (
    e: React.KeyboardEvent<HTMLSelectElement>,
    termId: string
  ) => {
    // Only capture printable character keystrokes
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!posKeyBufferRef.current[termId]) {
        posKeyBufferRef.current[termId] = { buffer: "", timer: null };
      }
      const item = posKeyBufferRef.current[termId];
      item.buffer += e.key.toLowerCase();
      clearTimeout(item.timer);
      item.timer = setTimeout(() => {
        item.buffer = "";
      }, 800);

      const buf = item.buffer;

      // If single character, allow cycling through matching options (e.g. pressing 'v' cycles V. -> V. PHRASE, 'n' cycles N. -> N. PHRASE, 'p' cycles PREP. -> PREP. PHRASE -> PRON.)
      if (buf.length === 1) {
        const currentTerm = parsedCsvTerms.find((t) => t.id === termId);
        const currentPos = currentTerm?.pos || "N.";
        const singleCharMatches = POS_OPTIONS_ASC.filter(
          (opt) =>
            opt.value.toLowerCase().startsWith(buf) ||
            opt.name.startsWith(buf) ||
            opt.label.toLowerCase().includes(buf)
        );
        if (singleCharMatches.length > 0) {
          const currentIndex = singleCharMatches.findIndex(
            (opt) => opt.value === currentPos
          );
          const nextOpt =
            currentIndex >= 0 && currentIndex < singleCharMatches.length - 1
              ? singleCharMatches[currentIndex + 1]
              : singleCharMatches[0];
          handleUpdatePreviewTermPos(termId, nextOpt.value);
          return;
        }
      }

      const match = POS_OPTIONS_ASC.find(
        (opt) =>
          opt.value.toLowerCase().startsWith(buf) ||
          opt.name.startsWith(buf) ||
          opt.label.toLowerCase().includes(buf)
      );
      if (match) {
        handleUpdatePreviewTermPos(termId, match.value);
      }
    }
  };

  const handleDomainModeChange = (
    newMode: "auto" | "General" | "Medical" | "Financial" | "Social" | "Technical" | "Legal" | "Insurance" | "Emergency" | "Law Enforcement" | "Aviation"
  ) => {
    setTargetDomainMode(newMode);
    if (parsedCsvTerms.length > 0) {
      if (newMode === "auto") {
        if (csvRawText) {
          parseCSVText(csvRawText);
        }
      } else {
        setParsedCsvTerms((prev) =>
          prev.map((t) => ({ ...t, domain: newMode }))
        );
      }
    }
  };

  const handleReevaluateSmartDetection = () => {
    if (csvRawText) {
      parseCSVText(csvRawText);
      showNotification(
        language === "es"
          ? "Detección inteligente recalculada sobre todos los términos."
          : "Smart auto-detection re-evaluated across all terms.",
        "info"
      );
    }
  };

  const handleDownloadSampleCSV = (domain: string) => {
    const csvContent = generateSampleCSV(domain);
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `interpreter_glossary_template_${domain.toLowerCase().replace(/[\s\/]+/g, "_")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification(
      language === "es"
        ? `Plantilla CSV para "${domain}" descargada.`
        : `Sample CSV template for "${domain}" downloaded.`,
      "success"
    );
  };

  // Resource Upload / Edit State inside Admin
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<InterpreterResource | null>(null);
  const [resFormTitle, setResFormTitle] = useState("");
  const [resFormTitleSpa, setResFormTitleSpa] = useState("");
  const [resFormCategory, setResFormCategory] = useState<InterpreterResource["category"]>("Ethics & Standards");
  const [resFormType, setResFormType] = useState("Official PDF Standard");
  const [resFormIssuingBody, setResFormIssuingBody] = useState("");
  const [resFormYear, setResFormYear] = useState("2026 Edition");
  const [resFormFormat, setResFormFormat] = useState("PDF (1.5 MB)");
  const [resFormUrl, setResFormUrl] = useState("");
  const [resFormIcon, setResFormIcon] = useState("policy");
  const [resFormDescEng, setResFormDescEng] = useState("");
  const [resFormDescSpa, setResFormDescSpa] = useState("");
  const [resourceSearchQuery, setResourceSearchQuery] = useState("");

  const showNotification = (message: string, type: "success" | "info" | "warning" = "success") => {
    setActionNotification({ type, message });
    setTimeout(() => {
      setActionNotification(null);
    }, 4000);
  };

  const handleExecutePurgeCsv = () => {
    if (onDeleteAllImportedTerms) {
      onDeleteAllImportedTerms();
      showNotification(
        language === "es"
          ? "Se han eliminado todos los términos cargados mediante archivos CSV defectuosos."
          : "All terms uploaded via CSV imports have been purged from the database.",
        "success"
      );
    }
    setConfirmAction(null);
  };

  const handleExecuteResetClean = () => {
    if (onResetAllTerms) {
      onResetAllTerms();
      showNotification(
        language === "es"
          ? "Base de datos restaurada a sus glosarios oficiales iniciales con acentos limpios y 0 favoritos."
          : "Database restored to clean default master glossaries with verified accents and 0 favorites.",
        "success"
      );
    }
    setConfirmAction(null);
  };

  const handleExecuteClearAll = () => {
    if (onClearAllTerms) {
      onClearAllTerms();
      showNotification(
        language === "es"
          ? "Base de datos vaciada por completo (0 términos). Lista para importar un archivo nuevo."
          : "Entire database cleared (0 terms). Ready for fresh imports.",
        "warning"
      );
    }
    setConfirmAction(null);
  };

  const handleExecuteRepairAccents = () => {
    if (onRepairAllAccents) {
      onRepairAllAccents();
      showNotification(
        language === "es"
          ? "Se han reparado los acentos y eliminado los espacios vacíos en todos los términos actuales."
          : "Restored accents and removed broken vowel spaces across all existing terms.",
        "success"
      );
    }
  };

  const handleExecuteClearFavs = () => {
    if (onClearAllFavorites) {
      onClearAllFavorites();
      showNotification(
        language === "es"
          ? "Todos los favoritos han sido desmarcados (0 guardados)."
          : "All favorites have been cleared (0 saved terms).",
        "info"
      );
    }
    setConfirmAction(null);
  };

  const handleDownloadJsonBackup = () => {
    const payload = JSON.stringify(allTerms, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `glosario_respaldo_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification(
      language === "es"
        ? `Respaldo JSON descargado con ${allTerms.length} términos.`
        : `JSON backup downloaded with ${allTerms.length} terms.`,
      "success"
    );
  };

  const handlePublishGlossaryToTeam = async () => {
    if (!onPublishSharedGlossary || isPublishingGlossary) return;
    setIsPublishingGlossary(true);
    try {
      const res = await onPublishSharedGlossary();
      setLastPublishedInfo({ count: res.count, updatedAt: res.updatedAt });
      showNotification(
        language === "es"
          ? `¡Glosario publicado para todo el equipo! (${res.count} términos sincronizados en el servidor).`
          : `Glossary published for the team! (${res.count} terms synced on server).`,
        "success"
      );
    } catch (err: any) {
      showNotification(
        err?.message ||
          (language === "es"
            ? "Error al publicar el glosario en el servidor."
            : "Failed to publish glossary to server."),
        "warning"
      );
    } finally {
      setIsPublishingGlossary(false);
    }
  };

  const handleChangeUserRole = async (targetUser: AdminUserSummary, newRole: UserRole) => {
    if (targetUser.role === newRole) return;
    setUpdatingUserId(targetUser.id);
    setUsersError("");
    try {
      const res = await updateUserRoleByAdmin(targetUser.id, newRole);
      setAdminUsers((prev) => prev.map((u) => (u.id === targetUser.id ? res.user : u)));
      showNotification(
        language === "es"
          ? `Rol actualizado para ${res.user.name} (${res.user.role === "admin" ? "Administrador" : "Intérprete"}).`
          : `Role updated for ${res.user.name} (${res.user.role}).`,
        "success"
      );
    } catch (err: any) {
      setUsersError(err?.message || "No se pudo actualizar el rol.");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!pendingDeleteUser) return;
    setUpdatingUserId(pendingDeleteUser.id);
    setUsersError("");
    try {
      await deleteUserByAdmin(pendingDeleteUser.id);
      setAdminUsers((prev) => prev.filter((u) => u.id !== pendingDeleteUser.id));
      showNotification(
        language === "es"
          ? `Cuenta eliminada: ${pendingDeleteUser.email}`
          : `Account deleted: ${pendingDeleteUser.email}`,
        "info"
      );
      setPendingDeleteUser(null);
    } catch (err: any) {
      setUsersError(err?.message || "No se pudo eliminar la cuenta.");
      setPendingDeleteUser(null);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleConfirmDeleteTerm = async () => {
    if (!pendingDeleteTerm || !onDeleteTerm || isDeletingTerm) return;
    setIsDeletingTerm(true);
    try {
      await onDeleteTerm(pendingDeleteTerm.id);
      showNotification(
        language === "es"
          ? `Término "${pendingDeleteTerm.termEng}" eliminado.`
          : `Term "${pendingDeleteTerm.termEng}" deleted.`,
        "info"
      );
      setPendingDeleteTerm(null);
    } catch (error) {
      showNotification(
        error instanceof Error
          ? error.message
          : language === "es"
            ? "No se pudo eliminar el término."
            : "Could not delete the term.",
        "warning"
      );
    } finally {
      setIsDeletingTerm(false);
    }
  };

  const handleQueueAction = (id: string, action: "approved" | "rejected") => {
    setQueueItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: action } : item))
    );
  };

  const handleOptimizeIndex = () => {
    setIndexOptimizing(true);
    setTimeout(() => setIndexOptimizing(false), 1500);
  };

  const handleSendTicketReply = (ticketId: string) => {
    const text = replyTextMap[ticketId];
    if (!text || !text.trim()) return;
    const authorName = currentUser?.name || "Admin Curator";
    if (onReplyTicket) {
      onReplyTicket(ticketId, text.trim(), authorName);
    }
    setReplyTextMap((prev) => ({ ...prev, [ticketId]: "" }));
    setActiveReplyingTicketId(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const buffer = event.target?.result as ArrayBuffer;
      if (buffer) {
        const text = decodeCSVBuffer(buffer);
        setCsvRawText(text);
        parseCSVText(text);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const parseCSVText = (text: string) => {
    if (!text || !text.trim()) return;
    const parsed = parseGlossaryCSV(text, targetDomainMode);
    setParsedCsvTerms(parsed);
  };

  const handleExecuteBulkImport = async () => {
    if (parsedCsvTerms.length === 0 || isUploadingCsv) return;
    if (!onBulkImportTerms) {
      showNotification(
        language === "es" ? "La importación no está disponible." : "Import is unavailable.",
        "warning"
      );
      return;
    }

    setIsUploadingCsv(true);
    try {
      await onBulkImportTerms(parsedCsvTerms);
      setCsvUploadSuccess(parsedCsvTerms.length);
      setParsedCsvTerms([]);
      setCsvRawText("");
    } catch (error) {
      showNotification(
        error instanceof Error
          ? error.message
          : language === "es"
            ? "No se pudieron guardar los términos en el servidor."
            : "Could not save terms to the server.",
        "warning"
      );
    } finally {
      setIsUploadingCsv(false);
    }
  };

  const handlePublishNews = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsSummary.trim()) return;

    const newArticle: NewsArticle = {
      id: "news-" + Date.now(),
      title: newsTitle.trim(),
      titleSpa: newsTitleSpa.trim() || newsTitle.trim(),
      summary: newsSummary.trim(),
      summarySpa: newsSummary.trim(),
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      author: currentUser?.name || (language === "es" ? "Comité de Curación" : "Editorial Board"),
      category: newsCategory,
      readTime: "2 min read",
    };

    if (onAddNewsArticle) {
      onAddNewsArticle(newArticle);
    }

    setNewsPublishedSuccess(true);
    setNewsTitle("");
    setNewsTitleSpa("");
    setNewsSummary("");
    setTimeout(() => setNewsPublishedSuccess(false), 3000);
  };

  // Resource Add / Edit handler
  const handleOpenAddResource = () => {
    setEditingResource(null);
    setResFormTitle("");
    setResFormTitleSpa("");
    setResFormCategory("Ethics & Standards");
    setResFormType("Official PDF Standard");
    setResFormIssuingBody("");
    setResFormYear("2026 Edition");
    setResFormFormat("PDF (1.5 MB)");
    setResFormUrl("https://");
    setResFormIcon("policy");
    setResFormDescEng("");
    setResFormDescSpa("");
    setIsResourceModalOpen(true);
  };

  const handleOpenEditResource = (res: InterpreterResource) => {
    setEditingResource(res);
    setResFormTitle(res.title);
    setResFormTitleSpa(res.titleSpa);
    setResFormCategory(res.category);
    setResFormType(res.type);
    setResFormIssuingBody(res.issuingBody);
    setResFormYear(res.yearOrVersion);
    setResFormFormat(res.fileSizeOrFormat || "PDF (1.5 MB)");
    setResFormUrl(res.externalUrl || "");
    setResFormIcon(res.icon || "policy");
    setResFormDescEng(res.description);
    setResFormDescSpa(res.descriptionSpa);
    setIsResourceModalOpen(true);
  };

  const handleSaveResourceForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resFormTitle || !resFormDescEng || !resFormIssuingBody) return;

    if (editingResource && onEditResource) {
      const updated: InterpreterResource = {
        ...editingResource,
        title: resFormTitle,
        titleSpa: resFormTitleSpa || resFormTitle,
        category: resFormCategory,
        type: resFormType,
        issuingBody: resFormIssuingBody,
        yearOrVersion: resFormYear,
        fileSizeOrFormat: resFormFormat,
        externalUrl: resFormUrl,
        icon: resFormIcon,
        description: resFormDescEng,
        descriptionSpa: resFormDescSpa || resFormDescEng,
      };
      onEditResource(updated);
    } else if (onAddResource) {
      onAddResource({
        title: resFormTitle,
        titleSpa: resFormTitleSpa || resFormTitle,
        category: resFormCategory,
        type: resFormType,
        issuingBody: resFormIssuingBody,
        yearOrVersion: resFormYear,
        fileSizeOrFormat: resFormFormat,
        externalUrl: resFormUrl,
        icon: resFormIcon,
        description: resFormDescEng,
        descriptionSpa: resFormDescSpa || resFormDescEng,
        uploadedBy: currentUser?.name || "Admin Curator",
        uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      });
    }

    setIsResourceModalOpen(false);
  };

  // Pending ticket counts
  const pendingTicketsCount = supportTickets.filter((t) => t.status !== "Resolved").length;

  // Filtered tickets
  const filteredTickets = supportTickets.filter((ticket) => {
    if (ticketFilter === "All") return true;
    return ticket.status === ticketFilter;
  });

  // Filtered resources
  const filteredAdminResources = resources.filter((res) => {
    const q = resourceSearchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      res.title.toLowerCase().includes(q) ||
      res.titleSpa.toLowerCase().includes(q) ||
      res.issuingBody.toLowerCase().includes(q) ||
      res.category.toLowerCase().includes(q)
    );
  });

  // Term metrics calculations
  const csvTermsCount = allTerms.filter(
    (t) =>
      t.tags?.includes("CSV IMPORT") ||
      t.tags?.some((tag) => tag.toUpperCase().includes("CSV")) ||
      t.glossaryId === "imported-csv" ||
      t.id.startsWith("csv-")
  ).length;
  const favoriteTermsCount = allTerms.filter((t) => t.isFavorite).length;

  const legalCount = allTerms.filter((t) => t.domain === "Legal").length;
  const medCount = allTerms.filter((t) => t.domain === "Medical").length;
  const finCount = allTerms.filter((t) => t.domain === "Financial").length;
  const socCount = allTerms.filter((t) => t.domain === "Social").length;
  const techCount = allTerms.filter((t) => t.domain === "Technical").length;
  const genCount = allTerms.filter((t) => t.domain === "General").length;
  const insuranceCount = allTerms.filter((t) => t.domain === "Insurance").length;
  const emergencyCount = allTerms.filter((t) => t.domain === "Emergency").length;
  const lawCount = allTerms.filter((t) => t.domain === "Law Enforcement").length;
  const aviationCount = allTerms.filter((t) => t.domain === "Aviation").length;
  const coreTermsCount = allTerms.length - csvTermsCount;

  // Filtered terms for management table
  const filteredManageTerms = allTerms.filter((term) => {
    if (termDomainFilter !== "All" && term.domain !== termDomainFilter) return false;
    if (termSourceFilter === "csv" && !(term.tags?.includes("CSV IMPORT") || term.glossaryId === "imported-csv")) return false;
    if (termSourceFilter === "core" && (term.tags?.includes("CSV IMPORT") || term.glossaryId === "imported-csv")) return false;
    if (termSearchQuery) {
      const q = termSearchQuery.toLowerCase().trim();
      return (
        term.termEng.toLowerCase().includes(q) ||
        term.termSpa.toLowerCase().includes(q) ||
        (term.altEng && term.altEng.toLowerCase().includes(q)) ||
        (term.altSpa && term.altSpa.toLowerCase().includes(q)) ||
        (term.definition && term.definition.toLowerCase().includes(q)) ||
        (term.contextSentenceEng && term.contextSentenceEng.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Guard for non-admin users
  if (userRole !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center max-w-lg mx-auto min-h-[60vh]">
        <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-800 flex items-center justify-center mb-4 border border-amber-500/30">
          <span className="material-symbols-outlined text-[36px]">admin_panel_settings</span>
        </div>
        <h2 className="text-xl font-bold text-on-surface mb-2">{t("adminOnlyGuard", language)}</h2>
        <p className="text-sm text-on-surface-variant mb-6">{t("adminOnlyDesc", language)}</p>
        <button
          onClick={onOpenLoginModal}
          className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-primary-container transition-all cursor-pointer shadow-xs"
        >
          {t("switchRole", language)}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      {/* Toast Notification Banner */}
      {actionNotification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between gap-3 border shadow-xs animate-in fade-in ${
            actionNotification.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-900"
              : actionNotification.type === "warning"
              ? "bg-amber-500/15 border-amber-500/40 text-amber-900"
              : "bg-blue-500/10 border-blue-500/30 text-blue-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[20px]">
              {actionNotification.type === "success"
                ? "check_circle"
                : actionNotification.type === "warning"
                ? "warning"
                : "info"}
            </span>
            <span className="text-xs font-bold">{actionNotification.message}</span>
          </div>
          <button
            onClick={() => setActionNotification(null)}
            className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-3xl border border-outline-variant/30 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 bg-amber-500/10 text-amber-800 rounded-2xl border border-amber-500/20">
            <span className="material-symbols-outlined text-[32px]">admin_panel_settings</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                {language === "es" ? "PANEL DE GOBERNANZA Y CURACIÓN" : "GOVERNANCE & CURATION DESK"}
              </span>
              <span className="text-[10px] font-mono bg-amber-500/20 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                {currentUser?.email || "Administrator"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-0.5">
              {t("adminConsoleTitle", language)}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              {t("adminConsoleDesc", language)}
            </p>
          </div>
        </div>

        {/* Quick Top Actions */}
        <div className="flex items-center gap-2 self-start md:self-center shrink-0">
          <button
            onClick={handleOptimizeIndex}
            disabled={indexOptimizing}
            className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-2xl text-xs font-bold flex items-center gap-2 border border-outline-variant/30 transition-all cursor-pointer"
          >
            <span
              className={`material-symbols-outlined text-[18px] text-amber-700 ${
                indexOptimizing ? "animate-spin" : ""
              }`}
            >
              refresh
            </span>
            {indexOptimizing
              ? language === "es"
                ? "Optimizando..."
                : "Optimizing..."
              : language === "es"
              ? "Reindexar Glosarios"
              : "Re-index Database"}
          </button>
        </div>
      </div>

      {/* KPI / Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div
          onClick={() => setActiveTab("terms")}
          className={`p-4 bg-surface-container-lowest rounded-2xl border transition-all cursor-pointer ${
            activeTab === "terms" ? "border-amber-600 ring-2 ring-amber-600/20" : "border-outline-variant/30 hover:border-amber-500/40"
          }`}
        >
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
            {language === "es" ? "Términos en BD" : "Database Terms"}
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold text-on-surface">{allTerms.length}</span>
            <span className="text-[10px] text-amber-700 font-semibold">{language === "es" ? "Glosarios" : "Active"}</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("csv")}
          className={`p-4 bg-surface-container-lowest rounded-2xl border transition-all cursor-pointer ${
            activeTab === "csv" ? "border-purple-600 ring-2 ring-purple-600/20" : "border-outline-variant/30 hover:border-purple-500/40"
          }`}
        >
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
            {language === "es" ? "Cargas CSV" : "CSV Imports"}
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold text-purple-700">{csvTermsCount}</span>
            <span className="text-[10px] text-purple-600 font-semibold">{language === "es" ? "Importados" : "Uploaded"}</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("resources")}
          className={`p-4 bg-surface-container-lowest rounded-2xl border transition-all cursor-pointer ${
            activeTab === "resources" ? "border-teal-600 ring-2 ring-teal-600/20" : "border-outline-variant/30 hover:border-teal-500/40"
          }`}
        >
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
            {language === "es" ? "Normas y Recursos" : "Standards & Resources"}
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold text-teal-800">{resources.length}</span>
            <span className="text-[10px] text-teal-700 font-semibold">{language === "es" ? "Publicados" : "Guides"}</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("support")}
          className={`p-4 bg-surface-container-lowest rounded-2xl border transition-all cursor-pointer ${
            activeTab === "support" ? "border-primary ring-2 ring-primary/20" : "border-outline-variant/30 hover:border-primary/40"
          }`}
        >
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
            {language === "es" ? "Tickets Soporte" : "Inquiries Desk"}
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold text-primary">{pendingTicketsCount}</span>
            <span className="text-[10px] text-primary/80 font-semibold">{language === "es" ? "Pendientes" : "Helpdesk"}</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("gaps")}
          className={`p-4 bg-surface-container-lowest rounded-2xl border transition-all cursor-pointer ${
            activeTab === "gaps" ? "border-amber-600 ring-2 ring-amber-600/20" : "border-outline-variant/30 hover:border-amber-500/40"
          }`}
        >
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
            {language === "es" ? "Brechas / Gaps" : "Search Gaps"}
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold text-amber-800">{zeroResultGaps.length}</span>
            <span className="text-[10px] text-amber-700 font-semibold">{language === "es" ? "Sin término" : "0-Hits"}</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "overview"
              ? "bg-amber-600 text-white shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">dashboard</span>
          {language === "es" ? "Resumen General" : "Governance Overview"}
        </button>

        <button
          onClick={() => setActiveTab("terms")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "terms"
              ? "bg-amber-700 text-white shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">database</span>
          {language === "es" ? "Gestión de Base de Datos y Glosarios" : "Database & Terms Desk"}
          <span className="text-[10px] px-1.5 py-0.2 bg-surface-container-lowest/20 rounded-full ml-1 font-bold">
            {allTerms.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("csv")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "csv"
              ? "bg-purple-700 text-white shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">table_chart</span>
          {language === "es" ? "Importación Masiva CSV" : "Bulk CSV Loader"}
          {csvTermsCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 bg-purple-500/20 text-purple-100 rounded-full ml-1 font-bold">
              {csvTermsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("resources")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "resources"
              ? "bg-teal-700 text-white shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">menu_book</span>
          {language === "es" ? "Normas y Recursos" : "Resources & Standards"}
        </button>

        <button
          onClick={() => setActiveTab("support")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "support"
              ? "bg-primary text-on-primary shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">support_agent</span>
          {language === "es" ? "Tickets de Soporte" : "Support Tickets Desk"}
          {pendingTicketsCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 bg-error text-white rounded-full ml-1 font-bold">
              {pendingTicketsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("gaps")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "gaps"
              ? "bg-amber-600 text-white shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">search_off</span>
          {language === "es" ? "Búsquedas sin Resultado" : "Search Gaps"}
        </button>

        <button
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "users"
              ? "bg-indigo-700 text-white shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
          {language === "es" ? "Usuarios y Roles" : "Users & Roles"}
          {adminUsers.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 bg-surface-container-lowest/20 rounded-full ml-1 font-bold">
              {adminUsers.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("broadcast")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === "broadcast"
              ? "bg-amber-600 text-white shadow-2xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">campaign</span>
          {language === "es" ? "Boletín Informativo" : "Broadcast News"}
        </button>
      </div>

      {/* ==================== TAB: DATABASE & TERMS MANAGEMENT DESK ==================== */}
      {activeTab === "terms" && (
        <section className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/20 pb-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-amber-600/10 text-amber-800 rounded-xl">
                <span className="material-symbols-outlined text-[26px]">database</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-on-surface">
                  {language === "es"
                    ? "Gestión y Depuración Integral de Glosarios"
                    : "Database Governance & Term Maintenance Desk"}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Controles directos para purgar cargas defectuosas de CSV, restaurar la base oficial limpia, corregir acentos rotos y reasignar dominios."
                    : "Direct controls to purge faulty CSV imports, restore pristine master glossaries, repair broken vowel spaces, and reassign term domains."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {onPublishSharedGlossary && (
                <button
                  onClick={handlePublishGlossaryToTeam}
                  disabled={isPublishingGlossary}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  title={
                    language === "es"
                      ? "Publicar glosario limpio en el servidor para todos los intérpretes invitados"
                      : "Publish clean glossary to server for all invited interpreters"
                  }
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {isPublishingGlossary ? "sync" : "cloud_upload"}
                  </span>
                  {isPublishingGlossary
                    ? language === "es"
                      ? "Publicando..."
                      : "Publishing..."
                    : language === "es"
                    ? "Publicar Glosario para el Equipo"
                    : "Publish Glossary for Team"}
                </button>
              )}

              <button
                onClick={handleDownloadJsonBackup}
                className="px-3.5 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/30 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                title={
                  language === "es"
                    ? "Descargar respaldo JSON completo del glosario"
                    : "Download full JSON backup"
                }
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                {language === "es" ? "Respaldo JSON" : "JSON Backup"}
              </button>

              <button
                onClick={() => setConfirmAction("purgeCsv")}
                disabled={csvTermsCount === 0}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer ${
                  csvTermsCount > 0
                    ? "bg-error/10 hover:bg-error hover:text-white text-error border border-error/30"
                    : "bg-surface-container text-on-surface-variant/50 border border-outline-variant/20 cursor-not-allowed"
                }`}
                title={
                  language === "es"
                    ? "Eliminar todos los términos importados desde archivos CSV"
                    : "Delete all terms imported from CSV uploads"
                }
              >
                <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                {language === "es"
                  ? `Eliminar Términos CSV (${csvTermsCount})`
                  : `Purge CSV Terms (${csvTermsCount})`}
              </button>

              <button
                onClick={handleExecuteRepairAccents}
                className="px-3.5 py-2 bg-emerald-600/10 hover:bg-emerald-600 hover:text-white text-emerald-800 border border-emerald-600/30 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                title={
                  language === "es"
                    ? "Corregir vocales con acentos en blanco (e.g., c digo -> código)"
                    : "Fix broken Spanish vowels and spaces"
                }
              >
                <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
                {language === "es" ? "Reparar Acentos" : "Auto-Repair Accents"}
              </button>

              <button
                onClick={() => setConfirmAction("resetClean")}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                title={
                  language === "es"
                    ? "Restaurar glosarios limpios iniciales y reiniciar favoritos"
                    : "Reset database to clean default master terms and 0 favorites"
                }
              >
                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                {language === "es" ? "Restaurar Glosario Limpio" : "Reset Clean Defaults"}
              </button>

              <button
                onClick={() => setConfirmAction("clearFavs")}
                className="px-3 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title={language === "es" ? "Desmarcar todos los favoritos" : "Reset favorites count to 0"}
              >
                <span className="material-symbols-outlined text-[16px] text-amber-600">star_outline</span>
                {language === "es"
                  ? `Limpiar Favoritos (${favoriteTermsCount})`
                  : `Clear Favorites (${favoriteTermsCount})`}
              </button>

              <button
                onClick={() => setConfirmAction("clearAll")}
                className="px-3 py-2 bg-error/10 hover:bg-error hover:text-white text-error border border-error/20 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title={language === "es" ? "Vaciar todos los términos de la base de datos" : "Wipe entire database to 0 terms"}
              >
                <span className="material-symbols-outlined text-[16px]">delete_forever</span>
                {language === "es" ? "Vaciar Todo" : "Clear All"}
              </button>
            </div>
          </div>

          {lastPublishedInfo && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-900 font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">cloud_done</span>
              <span>
                {language === "es"
                  ? `Última publicación al equipo: ${lastPublishedInfo.count} términos sincronizados (${new Date(lastPublishedInfo.updatedAt).toLocaleString()}).`
                  : `Last published to team: ${lastPublishedInfo.count} terms synced (${new Date(lastPublishedInfo.updatedAt).toLocaleString()}).`}
              </span>
            </div>
          )}

          {/* Quick Metrics & Domain Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 gap-2">
            <div className="p-2.5 bg-surface-container/50 rounded-xl border border-outline-variant/20">
              <span className="text-[10px] font-bold text-on-surface-variant block uppercase">
                {language === "es" ? "Total" : "Total"}
              </span>
              <span className="text-base font-bold text-on-surface mt-0.5 block">{allTerms.length}</span>
            </div>
            <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20">
              <span className="text-[10px] font-bold text-amber-900 block uppercase">⚖️ Legal</span>
              <span className="text-base font-bold text-amber-900 mt-0.5 block">{legalCount}</span>
            </div>
            <div className="p-2.5 bg-rose-500/10 rounded-xl border border-rose-500/20">
              <span className="text-[10px] font-bold text-rose-900 block uppercase">
                🏥 {language === "es" ? "Médico" : "Medical"}
              </span>
              <span className="text-base font-bold text-rose-900 mt-0.5 block">{medCount}</span>
            </div>
            <div className="p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] font-bold text-emerald-900 block uppercase">
                🏦 {language === "es" ? "Finanzas" : "Finance"}
              </span>
              <span className="text-base font-bold text-emerald-900 mt-0.5 block">{finCount}</span>
            </div>
            <div className="p-2.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
              <span className="text-[10px] font-bold text-indigo-900 block uppercase">
                🛡️ {language === "es" ? "Seguros" : "Insurance"}
              </span>
              <span className="text-base font-bold text-indigo-900 mt-0.5 block">{insuranceCount}</span>
            </div>
            <div className="p-2.5 bg-red-500/10 rounded-xl border border-red-500/20">
              <span className="text-[10px] font-bold text-red-900 block uppercase">
                🚨 {language === "es" ? "911 / Emer." : "Emergency"}
              </span>
              <span className="text-base font-bold text-red-900 mt-0.5 block">{emergencyCount}</span>
            </div>
            <div className="p-2.5 bg-slate-700/10 rounded-xl border border-slate-700/20">
              <span className="text-[10px] font-bold text-slate-900 block uppercase">
                🚓 {language === "es" ? "Policía / Cárcel" : "Law Enf."}
              </span>
              <span className="text-base font-bold text-slate-900 mt-0.5 block">{lawCount}</span>
            </div>
            <div className="p-2.5 bg-sky-500/10 rounded-xl border border-sky-500/20">
              <span className="text-[10px] font-bold text-sky-900 block uppercase">
                ✈️ {language === "es" ? "Aviación" : "Aviation"}
              </span>
              <span className="text-base font-bold text-sky-900 mt-0.5 block">{aviationCount}</span>
            </div>
            <div className="p-2.5 bg-blue-500/10 rounded-xl border border-blue-500/20">
              <span className="text-[10px] font-bold text-blue-900 block uppercase">
                🤝 {language === "es" ? "Social" : "Social"}
              </span>
              <span className="text-base font-bold text-blue-900 mt-0.5 block">{socCount}</span>
            </div>
            <div className="p-2.5 bg-purple-500/10 rounded-xl border border-purple-500/20">
              <span className="text-[10px] font-bold text-purple-900 block uppercase">
                ⚙️ {language === "es" ? "Técnico" : "Technical"}
              </span>
              <span className="text-base font-bold text-purple-900 mt-0.5 block">{techCount}</span>
            </div>
            <div className="p-2.5 bg-surface-container/50 rounded-xl border border-outline-variant/20">
              <span className="text-[10px] font-bold text-on-surface-variant block uppercase">🌐 General</span>
              <span className="text-base font-bold text-slate-800 mt-0.5 block">{genCount}</span>
            </div>
          </div>

          {/* Search and Filters Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
                search
              </span>
              <input
                type="text"
                value={termSearchQuery}
                onChange={(e) => setTermSearchQuery(e.target.value)}
                placeholder={
                  language === "es"
                    ? "Buscar por término en inglés, español o definición..."
                    : "Search by English term, Spanish translation, or definition..."
                }
                className="w-full pl-9 pr-4 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Domain Filter */}
              <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl flex-wrap">
                {(
                  [
                    "All",
                    "Insurance",
                    "Emergency",
                    "Law Enforcement",
                    "Aviation",
                    "Legal",
                    "Medical",
                    "Financial",
                    "Social",
                    "Technical",
                    "General",
                  ] as const
                ).map((dom) => (
                  <button
                    key={dom}
                    onClick={() => setTermDomainFilter(dom)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      termDomainFilter === dom
                        ? "bg-surface-container-lowest text-on-surface shadow-2xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {language === "es"
                      ? dom === "All"
                        ? "Todos"
                        : dom === "Insurance"
                        ? "Seguros"
                        : dom === "Emergency"
                        ? "911/Emergencias"
                        : dom === "Law Enforcement"
                        ? "Policía/Cárcel"
                        : dom === "Aviation"
                        ? "Aviación"
                        : dom === "Medical"
                        ? "Médico"
                        : dom === "Financial"
                        ? "Finanzas"
                        : dom === "Social"
                        ? "Social"
                        : dom === "Technical"
                        ? "Técnico"
                        : dom
                      : dom === "All"
                      ? "All"
                      : dom}
                  </button>
                ))}
              </div>

              {/* Source Filter */}
              <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl">
                {(["All", "csv", "core"] as const).map((src) => (
                  <button
                    key={src}
                    onClick={() => setTermSourceFilter(src)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      termSourceFilter === src
                        ? "bg-surface-container-lowest text-on-surface shadow-2xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {language === "es"
                      ? src === "All"
                        ? "Todos los orígenes"
                        : src === "csv"
                        ? `CSV (${csvTermsCount})`
                        : `Oficiales (${coreTermsCount})`
                      : src === "All"
                      ? "All Sources"
                      : src === "csv"
                      ? `CSV (${csvTermsCount})`
                      : `Master (${coreTermsCount})`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Terms Table */}
          {filteredManageTerms.length === 0 ? (
            <div className="p-10 text-center text-xs text-on-surface-variant bg-surface-container/30 rounded-2xl">
              {language === "es"
                ? "No hay términos que coincidan con la búsqueda o filtros aplicados."
                : "No terms match the current search or active filters."}
            </div>
          ) : (
            <div className="overflow-x-auto border border-outline-variant/30 rounded-2xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/30 bg-surface-container/60 text-on-surface-variant font-bold">
                    <th className="py-3 px-4">{language === "es" ? "Término (Inglés)" : "Term (English)"}</th>
                    <th className="py-3 px-4">{language === "es" ? "Traducción (Español)" : "Translation (Spanish)"}</th>
                    <th className="py-3 px-4">{language === "es" ? "Dominio Especializado" : "Domain"}</th>
                    <th className="py-3 px-4">POS</th>
                    <th className="py-3 px-4">{language === "es" ? "Definición / Contexto" : "Definition"}</th>
                    <th className="py-3 px-4">{language === "es" ? "Origen" : "Source"}</th>
                    <th className="py-3 px-4 text-right">{language === "es" ? "Acción" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {filteredManageTerms.map((term) => {
                    const isCsv = term.tags?.includes("CSV IMPORT") || term.glossaryId === "imported-csv";

                    return (
                      <tr key={term.id} className="hover:bg-surface-container/30 transition-colors">
                        <td className="py-3 px-4 font-bold text-on-surface">
                          <span>{term.termEng}</span>
                          {term.altEng && (
                            <span className="block text-[10px] font-medium text-on-surface-variant mt-0.5">
                              Alt: {term.altEng}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-bold text-primary">
                          <span>{term.termSpa}</span>
                          {term.altSpa && (
                            <span className="block text-[10px] font-medium text-on-surface-variant mt-0.5">
                              Var: {term.altSpa}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {onUpdateTermDomain ? (
                            <select
                              value={term.domain}
                              onChange={(e) => onUpdateTermDomain(term.id, e.target.value as Term["domain"])}
                              className="text-xs font-semibold bg-surface-container border border-outline-variant/30 rounded-lg px-2 py-1 text-on-surface focus:outline-none focus:ring-1 focus:ring-amber-600 cursor-pointer"
                              title={language === "es" ? "Cambiar dominio del término" : "Change term domain"}
                            >
                              {DOMAIN_OPTIONS_ASC.map((dom) => (
                                <option key={dom.value} value={dom.value}>
                                  {language === "es"
                                    ? dom.value === "Insurance"
                                      ? "🛡️ Seguros"
                                      : dom.value === "Emergency"
                                      ? "🚨 911 / Emergencias"
                                      : dom.value === "Law Enforcement"
                                      ? "🚓 Policía / Cárcel"
                                      : dom.value === "Aviation"
                                      ? "✈️ Aviación"
                                      : dom.value === "Legal"
                                      ? "⚖️ Legal / Judicial"
                                      : dom.value === "Medical"
                                      ? "🏥 Médico"
                                      : dom.value === "Financial"
                                      ? "🏦 Financiero"
                                      : dom.value === "Social"
                                      ? "🤝 Servicios Sociales"
                                      : dom.value === "Technical"
                                      ? "⚙️ Técnico"
                                      : "🌐 General"
                                    : dom.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="px-2 py-0.5 bg-surface-container rounded-md font-semibold text-[11px]">
                              {term.domain}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-on-surface-variant">
                          {onUpdateTermPos ? (
                            <select
                              value={term.pos || "N."}
                              onChange={(e) => onUpdateTermPos(term.id, e.target.value)}
                              className="text-xs font-semibold bg-surface-container border border-outline-variant/30 rounded-lg px-2 py-1 text-on-surface focus:outline-none focus:ring-1 focus:ring-amber-600 font-mono cursor-pointer"
                              title={language === "es" ? "Actualizar Parte de la Oración (POS)" : "Update Part of Speech (POS)"}
                            >
                              {POS_OPTIONS_ASC.map((p) => (
                                <option key={p.value} value={p.value}>
                                  {p.value}
                                </option>
                              ))}
                            </select>
                          ) : (
                            term.pos || "N."
                          )}
                        </td>
                        <td className="py-3 px-4 text-on-surface-variant max-w-xs truncate" title={term.definition}>
                          {term.definition || term.contextSentenceEng || "—"}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isCsv
                                ? "bg-purple-500/15 text-purple-900 border border-purple-500/30"
                                : "bg-emerald-500/15 text-emerald-900 border border-emerald-500/30"
                            }`}
                          >
                            {isCsv ? "CSV IMPORT" : "MASTER"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {onEditTerm && (
                              <button
                                onClick={() => onEditTerm(term)}
                                className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                                title={language === "es" ? "Editar Término y Variantes" : "Edit Term & Variants"}
                              >
                                <span className="material-symbols-outlined text-[16px]">edit</span>
                              </button>
                            )}
                            {onDeleteTerm && (
                              <button
                                onClick={() => setPendingDeleteTerm(term)}
                                className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-lg transition-colors cursor-pointer"
                                title={language === "es" ? "Eliminar Término" : "Delete Term"}
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 1: RESOURCES & STANDARDS MANAGER ==================== */}
      {activeTab === "resources" && (
        <section className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-teal-600/10 text-teal-800 rounded-xl">
                <span className="material-symbols-outlined text-[24px]">menu_book</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-on-surface">
                  {language === "es"
                    ? "Gestión de Recursos, Protocolos y Normas de la Industria"
                    : "Interpreter Resources & Industry Standards Manager"}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Suba y actualice cánones éticos, normas ISO/ASTM y manuales clínicos para mantener la plataforma al día con los cambios del sector."
                    : "Upload and update codes of ethics, ISO/ASTM benchmarks, and clinical manuals as industry standards evolve over time."}
                </p>
              </div>
            </div>

            <button
              onClick={handleOpenAddResource}
              className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              {language === "es" ? "+ Subir Nueva Norma / Recurso" : "+ Upload New Standard / Resource"}
            </button>
          </div>

          {/* Search bar inside admin resource manager */}
          <div className="flex items-center justify-between gap-3">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
                search
              </span>
              <input
                type="text"
                value={resourceSearchQuery}
                onChange={(e) => setResourceSearchQuery(e.target.value)}
                placeholder={
                  language === "es"
                    ? "Filtrar por título, organismo (ISO, NAJIT, AOUSC)..."
                    : "Filter by title, issuing body (ISO, NAJIT, AOUSC)..."
                }
                className="w-full pl-9 pr-4 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
            <span className="text-xs text-on-surface-variant font-medium">
              {language === "es"
                ? `${filteredAdminResources.length} normas publicadas`
                : `${filteredAdminResources.length} active standards`}
            </span>
          </div>

          {/* Resources Table / List */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container/50 text-on-surface-variant font-bold">
                  <th className="py-3 px-4">{language === "es" ? "Norma / Recurso" : "Standard / Resource"}</th>
                  <th className="py-3 px-4">{language === "es" ? "Organismo Emisor" : "Issuing Body"}</th>
                  <th className="py-3 px-4">{language === "es" ? "Categoría" : "Category"}</th>
                  <th className="py-3 px-4">{language === "es" ? "Versión / Año" : "Version / Year"}</th>
                  <th className="py-3 px-4">{language === "es" ? "Formato" : "Format"}</th>
                  <th className="py-3 px-4 text-right">{language === "es" ? "Acciones" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {filteredAdminResources.map((res) => (
                  <tr key={res.id} className="hover:bg-surface-container/30 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-on-surface">
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 bg-teal-600/10 text-teal-800 rounded-lg shrink-0">
                          <span className="material-symbols-outlined text-[18px]">{res.icon || "policy"}</span>
                        </div>
                        <div>
                          <span className="block font-bold text-on-surface">
                            {language === "es" ? res.titleSpa : res.title}
                          </span>
                          <span className="text-[10px] text-on-surface-variant block mt-0.5 line-clamp-1">
                            {language === "es" ? res.descriptionSpa : res.description}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-variant font-medium">
                      {res.issuingBody}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-teal-500/10 text-teal-800 rounded-md font-bold text-[10px]">
                        {res.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-on-surface-variant">
                      {res.yearOrVersion}
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-variant">
                      {res.fileSizeOrFormat || "PDF"}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEditResource(res)}
                          className="p-1.5 text-on-surface-variant hover:text-teal-700 hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                          title={language === "es" ? "Editar Norma" : "Edit Standard"}
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                        {onDeleteResource && (
                          <button
                            onClick={() => setPendingDeleteResource(res)}
                            className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-lg transition-colors cursor-pointer"
                            title={language === "es" ? "Eliminar Norma" : "Delete Standard"}
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== TAB 2: SUPPORT TICKETS & DESK ==================== */}
      {(activeTab === "support" || activeTab === "overview") && (
        <section className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
                <span className="material-symbols-outlined text-[24px]">support_agent</span>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-on-surface">
                  {language === "es" ? "Gestión de Tickets de Soporte y Consultas" : "Support Tickets & Inquiries Desk"}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Responda a las consultas terminológicas enviadas por los usuarios. Sus respuestas aparecerán automáticamente con su nombre de administrador."
                    : "Review and respond to interpreter support tickets and terminology inquiries. Answers publish directly with your verified administrator credentials."}
                </p>
              </div>
            </div>

            {/* Status Filter Buttons */}
            <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl self-start sm:self-auto">
              {(["All", "Open", "In Progress", "Resolved"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setTicketFilter(st)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    ticketFilter === st
                      ? "bg-surface-container-lowest text-on-surface shadow-2xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {language === "es"
                    ? st === "All"
                      ? "Todos"
                      : st === "Open"
                      ? "Abiertos"
                      : st === "In Progress"
                      ? "En Proceso"
                      : "Resueltos"
                    : st}
                </button>
              ))}
            </div>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-on-surface-variant bg-surface-container/30 rounded-2xl">
              {language === "es"
                ? "No hay tickets que coincidan con este filtro de estado."
                : "No support tickets match this status filter."}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredTickets.map((ticket) => {
                const isResolved = ticket.status === "Resolved";
                const isReplying = activeReplyingTicketId === ticket.id;

                return (
                  <div
                    key={ticket.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isResolved
                        ? "bg-surface-container/20 border-outline-variant/20 opacity-80"
                        : "bg-surface-container-lowest border-outline-variant/30 shadow-2xs"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              ticket.status === "Open"
                                ? "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                                : ticket.status === "In Progress"
                                ? "bg-blue-500/15 text-blue-900 border border-blue-500/30"
                                : "bg-emerald-500/15 text-emerald-900 border border-emerald-500/30"
                            }`}
                          >
                            {language === "es"
                              ? ticket.status === "Open"
                                ? "Abierto"
                                : ticket.status === "In Progress"
                                ? "En Proceso"
                                : "Resuelto"
                              : ticket.status}
                          </span>

                          <span className="text-[10px] font-semibold bg-surface-container px-2 py-0.5 rounded-md text-on-surface-variant">
                            {ticket.category}
                          </span>

                          <span className="text-[10px] font-mono text-on-surface-variant">
                            {ticket.createdAt}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-on-surface">{ticket.subject}</h3>
                        <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                          {ticket.description}
                        </p>

                        {ticket.userEmail && (
                          <div className="text-[11px] text-on-surface-variant/80 mt-1 font-mono">
                            {language === "es" ? "Remitente:" : "From:"} {ticket.userEmail}
                          </div>
                        )}
                      </div>

                      {/* Admin Quick Status Control */}
                      <div className="flex items-center gap-2 shrink-0">
                        {onUpdateTicketStatus && (
                          <select
                            value={ticket.status}
                            onChange={(e) =>
                              onUpdateTicketStatus(ticket.id, e.target.value as SupportTicket["status"])
                            }
                            className="text-xs font-bold bg-surface-container border border-outline-variant/30 rounded-xl px-2.5 py-1 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="Open">{language === "es" ? "Abierto" : "Open"}</option>
                            <option value="In Progress">{language === "es" ? "En Proceso" : "In Progress"}</option>
                            <option value="Resolved">{language === "es" ? "Resuelto" : "Resolved"}</option>
                          </select>
                        )}

                        <button
                          onClick={() =>
                            setActiveReplyingTicketId(isReplying ? null : ticket.id)
                          }
                          className="px-3 py-1 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                        >
                          <span className="material-symbols-outlined text-[14px]">reply</span>
                          {language === "es" ? "Responder" : "Reply"}
                        </button>
                      </div>
                    </div>

                    {/* Existing responses list */}
                    {ticket.responses && ticket.responses.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-outline-variant/20 flex flex-col gap-2">
                        <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                          {language === "es" ? "Historial de Respuestas:" : "Response Thread:"}
                        </span>
                        {ticket.responses.map((resp, rIdx) => (
                          <div
                            key={rIdx}
                            className="p-2.5 bg-surface-container rounded-xl text-xs text-on-surface"
                          >
                            <div className="flex items-center justify-between text-[10px] text-on-surface-variant font-bold mb-1">
                              <span className="text-primary">{resp.author}</span>
                              <span className="font-mono">{resp.timestamp}</span>
                            </div>
                            <p className="leading-relaxed">{resp.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* In-line Reply Form */}
                    {isReplying && (
                      <div className="mt-3 pt-3 border-t border-outline-variant/20 flex flex-col gap-2 animate-in fade-in">
                        <textarea
                          rows={2}
                          value={replyTextMap[ticket.id] || ""}
                          onChange={(e) =>
                            setReplyTextMap((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                          }
                          placeholder={
                            language === "es"
                              ? "Escriba su respuesta de administrador para el usuario..."
                              : "Write your administrative reply to the user..."
                          }
                          className="w-full bg-surface-container p-2.5 rounded-xl text-xs text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveReplyingTicketId(null)}
                            className="px-3 py-1 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-lg cursor-pointer"
                          >
                            {language === "es" ? "Cancelar" : "Cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendTicketReply(ticket.id)}
                            className="px-4 py-1 bg-primary text-on-primary rounded-lg text-xs font-bold hover:bg-primary-container cursor-pointer shadow-2xs flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[14px]">send</span>
                            {language === "es" ? "Enviar Respuesta Oficial" : "Send Official Reply"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 3: ZERO-RESULT GAPS ==================== */}
      {(activeTab === "gaps" || activeTab === "overview") && (
        <section className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 border-b border-outline-variant/20 pb-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-amber-500/10 text-amber-800 rounded-xl">
                <span className="material-symbols-outlined text-[24px]">search_off</span>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-on-surface">
                  {language === "es"
                    ? "Búsquedas sin Término (Brechas del Glosario)"
                    : "Zero-Result Search Gaps"}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Términos buscados frecuentemente por intérpretes que aún no tienen equivalentes oficiales en el sistema."
                    : "Frequent queries submitted by practicing interpreters with 0 matching glossary terms."}
                </p>
              </div>
            </div>
          </div>

          {zeroResultGaps.length === 0 ? (
            <div className="p-8 bg-surface-container-low/50 rounded-2xl border border-dashed border-outline-variant/30 flex flex-col items-center justify-center text-center gap-2">
              <span className="material-symbols-outlined text-outline-variant text-[32px]">check_circle</span>
              <p className="text-sm font-semibold text-on-surface">
                {language === "es" ? "No hay brechas de búsqueda activas" : "No active search gaps"}
              </p>
              <p className="text-xs text-on-surface-variant max-w-md">
                {language === "es"
                  ? "Todas las búsquedas realizadas por los intérpretes cuentan con términos correspondientes en el glosario."
                  : "All search queries submitted by practicing interpreters currently match glossary terms."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {zeroResultGaps.map((gap) => {
                const queryText = gap.searchQuery || gap.query || "Unregistered query";
                const searchCount = gap.volume7d ?? gap.count ?? 0;
                const domainLabel = gap.estimatedDomain || gap.suggestedDomain || "General";

                return (
                  <div
                    key={gap.id}
                    className="p-4 bg-surface-container-low rounded-2xl border border-outline-variant/20 flex items-center justify-between gap-3 shadow-2xs hover:border-outline-variant/40 transition-colors"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="font-bold text-sm text-on-surface truncate block" title={queryText}>
                        "{queryText}"
                      </span>
                      <div className="flex items-center gap-2 text-[11px] text-on-surface-variant flex-wrap">
                        <span className="font-semibold text-on-surface">
                          {searchCount} {language === "es" ? "búsquedas (7d)" : "searches (7d)"}
                        </span>
                        <span>•</span>
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                            gap.domainBadgeClass || "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                          }`}
                        >
                          {domainLabel}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenAddTermForQuery(queryText)}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
                      title={language === "es" ? `Añadir "${queryText}" al glosario` : `Add "${queryText}" to glossary`}
                    >
                      <span className="material-symbols-outlined text-[15px]">add_circle</span>
                      {language === "es" ? "Añadir Término" : "Add Term"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 4: BULK CSV LOADER ==================== */}
      {(activeTab === "csv" || activeTab === "overview") && (
        <section className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-purple-600/10 text-purple-700 rounded-xl">
                <span className="material-symbols-outlined text-[24px]">table_chart</span>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-on-surface">
                  {language === "es" ? "Importador Masivo de Glosarios CSV" : "Bulk CSV Glossary Import & Sanitizer"}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Suba archivos CSV con codificación UTF-8. Se restaurarán automáticamente vocales con acentos en blanco y se clasificarán en sus dominios correctos."
                    : "Upload CSV files. The parser restores missing Spanish accented vowels and auto-classifies terminology into accurate specialized domains."}
                </p>
              </div>
            </div>

            {csvTermsCount > 0 && (
              <button
                onClick={() => setConfirmAction("purgeCsv")}
                className="px-3.5 py-2 bg-error/10 hover:bg-error hover:text-white text-error border border-error/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                {language === "es"
                  ? `Eliminar CSV Cargados (${csvTermsCount})`
                  : `Purge Uploaded CSV (${csvTermsCount})`}
              </button>
            )}
          </div>

          {/* Domain Mode Selection and File Upload Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-surface-container/50 rounded-2xl border border-outline-variant/20">
            {/* Target Domain Mode Selection */}
            <div>
              <label className="text-xs font-bold text-on-surface block mb-1">
                {language === "es" ? "Asignación de Dominio / Especialidad:" : "Domain Assignment Mode:"}
              </label>
              <select
                value={targetDomainMode}
                onChange={(e) => handleDomainModeChange(e.target.value as any)}
                className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-3 py-2 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-purple-700 cursor-pointer"
              >
                <option value="auto">
                  {language === "es"
                    ? "✨ Detección Inteligente Automática (Keywords + Contexto)"
                    : "✨ Automatic Smart Detection (Keywords + Context)"}
                </option>
                {DOMAIN_OPTIONS_ASC.map((dom) => (
                  <option key={dom.value} value={dom.value}>
                    {language === "es" ? `Forzar Todo a ${dom.label}` : `Force All to ${dom.label}`}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-on-surface-variant mt-1">
                {targetDomainMode === "auto"
                  ? language === "es"
                    ? "Detecta automáticamente si el término es Seguros, Emergencias/911, Policía/Cárcel, Aviación, Legal, Médico, Financiero, Social o Técnico. Podrás corregir cualquier término en la tabla de vista previa antes de guardar."
                    : "Automatically tags terms based on domain keywords (Insurance, 911, Police, Aviation, Legal, Medical, Finance, etc.). You can also customize any term's domain in the preview table below before importing."
                  : language === "es"
                  ? `Todos los términos importados se registrarán bajo la categoría "${targetDomainMode}".`
                  : `All imported terms will be classified under "${targetDomainMode}".`}
              </p>
            </div>

            {/* File Upload Button & Sample CSV Download */}
            <div className="flex flex-col justify-between gap-2">
              <div>
                <label className="text-xs font-bold text-on-surface block mb-1">
                  {language === "es" ? "Archivo CSV a Importar:" : "Select CSV File:"}
                </label>
                <div className="flex items-center gap-3">
                  <label className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs transition-colors shrink-0">
                    <span className="material-symbols-outlined text-[18px]">upload_file</span>
                    {language === "es" ? "Seleccionar Archivo" : "Choose CSV"}
                    <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
                  </label>

                  <span className="text-xs text-on-surface-variant truncate">
                    {parsedCsvTerms.length > 0
                      ? language === "es"
                        ? `${parsedCsvTerms.length} términos listos para importar`
                        : `${parsedCsvTerms.length} terms parsed & ready`
                      : language === "es"
                      ? "Formato UTF-8 delimitado por comas"
                      : "Standard UTF-8 comma-separated file"}
                  </span>
                </div>
              </div>

              {/* Download CSV Template Helper */}
              <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">download</span>
                  {language === "es" ? "Plantillas CSV listas:" : "Sample CSV templates:"}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => handleDownloadSampleCSV("All")}
                    className="px-2 py-1 bg-surface-container hover:bg-surface-container-high rounded-lg text-[11px] font-bold text-on-surface cursor-pointer transition-colors"
                    title="Download template with sample terms from all 10 domains"
                  >
                    🌟 {language === "es" ? "Todos los Dominios" : "All Domains"}
                  </button>
                  {DOMAIN_OPTIONS_ASC.map((dom) => (
                    <button
                      key={dom.value}
                      onClick={() => handleDownloadSampleCSV(dom.value)}
                      className="px-2 py-1 bg-surface-container hover:bg-surface-container-high rounded-lg text-[11px] font-bold text-on-surface cursor-pointer transition-colors"
                    >
                      {dom.label.split("/")[0].trim()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Parsed Preview and Commit Section */}
          {parsedCsvTerms.length > 0 && (() => {
            const domainCounts = {
              Insurance: parsedCsvTerms.filter((t) => t.domain === "Insurance").length,
              Emergency: parsedCsvTerms.filter((t) => t.domain === "Emergency").length,
              "Law Enforcement": parsedCsvTerms.filter((t) => t.domain === "Law Enforcement").length,
              Aviation: parsedCsvTerms.filter((t) => t.domain === "Aviation").length,
              Legal: parsedCsvTerms.filter((t) => t.domain === "Legal").length,
              Medical: parsedCsvTerms.filter((t) => t.domain === "Medical").length,
              Financial: parsedCsvTerms.filter((t) => t.domain === "Financial").length,
              Social: parsedCsvTerms.filter((t) => t.domain === "Social").length,
              Technical: parsedCsvTerms.filter((t) => t.domain === "Technical").length,
              General: parsedCsvTerms.filter((t) => t.domain === "General").length,
            };

            const filteredTerms = parsedCsvTerms.filter((term) => {
              if (previewFilterDomain !== "all" && term.domain !== previewFilterDomain) {
                return false;
              }
              if (previewSearchQuery.trim()) {
                const q = previewSearchQuery.toLowerCase().trim();
                const matchEng = term.termEng.toLowerCase().includes(q);
                const matchSpa = term.termSpa.toLowerCase().includes(q);
                const matchDef = (term.definition || "").toLowerCase().includes(q);
                return matchEng || matchSpa || matchDef;
              }
              return true;
            });

            const totalPages = Math.ceil(filteredTerms.length / PREVIEW_PAGE_SIZE) || 1;
            const validPage = Math.min(Math.max(1, previewPage), totalPages);
            const displayedTerms = showAllPreviewTerms
              ? filteredTerms
              : filteredTerms.slice((validPage - 1) * PREVIEW_PAGE_SIZE, validPage * PREVIEW_PAGE_SIZE);

            return (
              <div className="flex flex-col gap-4 p-4 sm:p-5 bg-purple-500/10 border border-purple-500/30 rounded-2xl">
                {/* Header & Global Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-purple-500/20 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-purple-700 text-[24px]">preview</span>
                    <div>
                      <h3 className="text-sm font-bold text-on-surface">
                        {language === "es"
                          ? `Vista Previa Interactiva (${parsedCsvTerms.length} términos detectados)`
                          : `Interactive Import Preview (${parsedCsvTerms.length} terms detected)`}
                      </h3>
                      <p className="text-[11px] text-on-surface-variant">
                        {language === "es"
                          ? "Revisa y ajusta el dominio o POS de cualquier término individual antes de confirmar la importación."
                          : "Review and customize the assigned domain or POS for any individual term before importing."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                    <button
                      onClick={() => {
                        setParsedCsvTerms([]);
                        setCsvRawText("");
                      }}
                      className="px-3.5 py-1.5 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl cursor-pointer transition-colors"
                    >
                      {language === "es" ? "Descartar" : "Discard"}
                    </button>
                    <button
                      onClick={handleExecuteBulkImport}
                      disabled={isUploadingCsv}
                      className="px-5 py-2 bg-purple-700 hover:bg-purple-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-2 transition-all hover:scale-[1.02]"
                    >
                      <span className="material-symbols-outlined text-[18px]">save</span>
                      {language === "es"
                        ? isUploadingCsv
                          ? "Guardando..."
                          : `Confirmar e Importar (${parsedCsvTerms.length})`
                        : isUploadingCsv
                          ? "Saving..."
                          : `Execute Import (${parsedCsvTerms.length} Terms)`}
                    </button>
                  </div>
                </div>

                {/* Helpful Instruction Banner */}
                <div className="p-3 bg-purple-600/10 border border-purple-600/20 rounded-xl flex items-start gap-2.5 text-xs text-on-surface">
                  <span className="material-symbols-outlined text-purple-700 text-[20px] shrink-0 mt-0.5">info</span>
                  <div className="flex-1 leading-relaxed">
                    <span className="font-bold text-purple-900">
                      {language === "es" ? "💡 ¿Cómo corregir un término mal clasificado?" : "💡 How to fix misassigned terms?"}
                    </span>{" "}
                    {language === "es"
                      ? "Si la detección automática asignó un dominio incorrecto, haz clic en el selector de Dominio en la fila correspondiente. Al confirmar la importación, cualquier término duplicado dentro del CSV o ya existente en tu glosario se fusionará automáticamente preservando todas sus variantes."
                      : "If automatic detection misclassified a term, click the Domain dropdown in its row below. When you execute the import, any duplicates within the CSV or existing glossary will be automatically merged while preserving all variants."}
                  </div>
                </div>

                {/* Domain Distribution Filter Chips (Sorted Ascending Alphabetically) */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-on-surface-variant mr-1">
                    {language === "es" ? "Filtrar por Dominio:" : "Filter by Domain:"}
                  </span>

                  <button
                    onClick={() => {
                      setPreviewFilterDomain("all");
                      setPreviewPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      previewFilterDomain === "all"
                        ? "bg-purple-700 text-white shadow-xs"
                        : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                    }`}
                  >
                    {language === "es" ? "Todos" : "All"} ({parsedCsvTerms.length})
                  </button>

                  {DOMAIN_OPTIONS_ASC.map((dom) => {
                    const count = (domainCounts as any)[dom.value] || 0;
                    const isSelected = previewFilterDomain === dom.value;
                    return (
                      <button
                        key={dom.value}
                        onClick={() => {
                          setPreviewFilterDomain(isSelected ? "all" : dom.value);
                          setPreviewPage(1);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? "bg-purple-700 text-white shadow-xs"
                            : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                        }`}
                      >
                        <span>{dom.label.split("/")[0].trim()}</span>
                        <span className="opacity-80">({count})</span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Bar & Quick Re-evaluate Tool */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
                  <div className="relative w-full sm:w-80">
                    <span className="material-symbols-outlined absolute left-3 top-2 text-on-surface-variant text-[18px]">
                      search
                    </span>
                    <input
                      type="text"
                      value={previewSearchQuery}
                      onChange={(e) => {
                        setPreviewSearchQuery(e.target.value);
                        setPreviewPage(1);
                      }}
                      placeholder={
                        language === "es"
                          ? "Buscar en vista previa..."
                          : "Search in preview table..."
                      }
                      className="w-full pl-9 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant/30 rounded-xl text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-purple-700"
                    />
                    {previewSearchQuery && (
                      <button
                        onClick={() => setPreviewSearchQuery("")}
                        className="absolute right-2.5 top-2 text-on-surface-variant hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      onClick={handleReevaluateSmartDetection}
                      title={language === "es" ? "Recalcular detección automática" : "Re-evaluate automatic detection"}
                      className="px-3 py-1.5 bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/30 rounded-xl text-xs font-bold text-on-surface flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span className="material-symbols-outlined text-purple-700 text-[16px]">auto_awesome</span>
                      {language === "es" ? "Recalcular Detección" : "Re-evaluate Auto-Detect"}
                    </button>

                    <button
                      onClick={() => setShowAllPreviewTerms((prev) => !prev)}
                      className={`px-3 py-1.5 border border-outline-variant/30 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        showAllPreviewTerms
                          ? "bg-purple-700 text-white"
                          : "bg-surface-container-lowest hover:bg-surface-container text-on-surface"
                      }`}
                    >
                      {showAllPreviewTerms
                        ? language === "es" ? "Paginar Lista" : "Paginate"
                        : language === "es" ? `Ver Todos (${filteredTerms.length})` : `Show All (${filteredTerms.length})`}
                    </button>
                  </div>
                </div>

                {/* Interactive Editable Table */}
                <div className="overflow-x-auto border border-outline-variant/30 rounded-xl bg-surface-container-lowest">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-surface-container/70 border-b border-outline-variant/30 text-on-surface-variant font-bold">
                        <th className="py-2.5 px-3 w-12 text-center">#</th>
                        <th className="py-2.5 px-3 min-w-[160px]">English Term</th>
                        <th className="py-2.5 px-3 min-w-[180px]">Spanish (Sanitized)</th>
                        <th className="py-2.5 px-3 min-w-[180px]">
                          <span className="flex items-center gap-1">
                            Domain Assignment
                            <span className="material-symbols-outlined text-[14px] text-purple-700">edit</span>
                          </span>
                        </th>
                        <th className="py-2.5 px-3 min-w-[110px]">POS</th>
                        <th className="py-2.5 px-3 min-w-[200px]">Definition / Notes</th>
                        <th className="py-2.5 px-2 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/20">
                      {displayedTerms.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-xs text-on-surface-variant italic">
                            {language === "es"
                              ? "No se encontraron términos que coincidan con el filtro actual."
                              : "No terms match the current search or domain filter."}
                          </td>
                        </tr>
                      ) : (
                        displayedTerms.map((term, idx) => {
                          const globalIdx = (validPage - 1) * PREVIEW_PAGE_SIZE + idx + 1;
                          const rowNum = showAllPreviewTerms ? idx + 1 : globalIdx;

                          return (
                            <tr key={term.id} className="hover:bg-surface-container/20 transition-colors">
                              {/* Row Index */}
                              <td className="py-2.5 px-3 text-center font-mono text-[11px] text-on-surface-variant font-bold">
                                #{rowNum}
                              </td>

                              {/* English Term */}
                              <td className="py-2.5 px-3 font-bold text-on-surface">
                                {term.termEng}
                              </td>

                              {/* Spanish Term */}
                              <td className="py-2.5 px-3 font-bold text-primary">
                                {term.termSpa}
                              </td>

                              {/* Interactive Domain Dropdown (Sorted ASC with Keyboard Filtering) */}
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-1.5">
                                  <select
                                    value={term.domain}
                                    onChange={(e) =>
                                      handleUpdatePreviewTermDomain(term.id, e.target.value as Term["domain"])
                                    }
                                    onKeyDown={(e) => handleDomainSelectKeyDown(e, term.id)}
                                    aria-label={`Domain for ${term.termEng}`}
                                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-700 transition-colors shadow-2xs ${
                                      term.domain === "Insurance"
                                        ? "bg-indigo-500/15 text-indigo-900 border-indigo-500/40"
                                        : term.domain === "Emergency"
                                        ? "bg-red-500/15 text-red-900 border-red-500/40"
                                        : term.domain === "Law Enforcement"
                                        ? "bg-slate-700/15 text-slate-900 border-slate-700/40"
                                        : term.domain === "Aviation"
                                        ? "bg-sky-500/15 text-sky-900 border-sky-500/40"
                                        : term.domain === "Legal"
                                        ? "bg-amber-500/15 text-amber-900 border-amber-500/40"
                                        : term.domain === "Medical"
                                        ? "bg-rose-500/15 text-rose-900 border-rose-500/40"
                                        : term.domain === "Financial"
                                        ? "bg-emerald-500/15 text-emerald-900 border-emerald-500/40"
                                        : term.domain === "Social"
                                        ? "bg-blue-500/15 text-blue-900 border-blue-500/40"
                                        : term.domain === "Technical"
                                        ? "bg-purple-500/15 text-purple-900 border-purple-500/40"
                                        : "bg-slate-500/15 text-slate-900 border-slate-500/40"
                                    }`}
                                  >
                                    {DOMAIN_OPTIONS_ASC.map((dom) => (
                                      <option key={dom.value} value={dom.value}>
                                        {dom.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </td>

                              {/* POS Selector (Sorted ASC with Keyboard Filtering) */}
                              <td className="py-2.5 px-3">
                                <select
                                  value={term.pos || "N."}
                                  onChange={(e) => handleUpdatePreviewTermPos(term.id, e.target.value)}
                                  onKeyDown={(e) => handlePosSelectKeyDown(e, term.id)}
                                  className="px-2 py-1 bg-surface-container border border-outline-variant/30 rounded-lg font-mono text-[11px] text-on-surface font-semibold focus:outline-none focus:ring-1 focus:ring-purple-700 cursor-pointer"
                                >
                                  {POS_OPTIONS_ASC.map((p) => (
                                    <option key={p.value} value={p.value}>
                                      {p.value}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              {/* Definition / Context */}
                              <td className="py-2.5 px-3 text-on-surface-variant max-w-xs truncate" title={term.definition || term.contextSentenceEng || ""}>
                                {term.definition || term.contextSentenceEng || "—"}
                              </td>

                              {/* Delete Row Action */}
                              <td className="py-2.5 px-2 text-center">
                                <button
                                  onClick={() => handleRemovePreviewTerm(term.id)}
                                  title={language === "es" ? "Excluir de la importación" : "Exclude from import"}
                                  className="p-1 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg cursor-pointer transition-colors"
                                >
                                  <span className="material-symbols-outlined text-[18px]">delete</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {!showAllPreviewTerms && totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-xs text-on-surface-variant">
                    <span className="text-[11px]">
                      {language === "es"
                        ? `Mostrando ${Math.min((validPage - 1) * PREVIEW_PAGE_SIZE + 1, filteredTerms.length)} - ${Math.min(validPage * PREVIEW_PAGE_SIZE, filteredTerms.length)} de ${filteredTerms.length} términos filtrados (${parsedCsvTerms.length} total)`
                        : `Showing ${Math.min((validPage - 1) * PREVIEW_PAGE_SIZE + 1, filteredTerms.length)} - ${Math.min(validPage * PREVIEW_PAGE_SIZE, filteredTerms.length)} of ${filteredTerms.length} filtered terms (${parsedCsvTerms.length} total)`}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPreviewPage((prev) => Math.max(1, prev - 1))}
                        disabled={validPage === 1}
                        className="px-3 py-1.5 bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/30 rounded-xl font-bold text-on-surface disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                        {language === "es" ? "Anterior" : "Previous"}
                      </button>

                      <span className="px-2.5 py-1 font-bold text-on-surface">
                        {validPage} / {totalPages}
                      </span>

                      <button
                        onClick={() => setPreviewPage((prev) => Math.min(totalPages, prev + 1))}
                        disabled={validPage === totalPages}
                        className="px-3 py-1.5 bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/30 rounded-xl font-bold text-on-surface disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center gap-1"
                      >
                        {language === "es" ? "Siguiente" : "Next"}
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {csvUploadSuccess !== null && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              {language === "es"
                ? `¡Éxito! Se importaron ${csvUploadSuccess} términos correctamente a la base de datos.`
                : `Success! ${csvUploadSuccess} terms were added to the glossary database.`}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB: USERS & ROLES MANAGEMENT ==================== */}
      {activeTab === "users" && (
        <section className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-indigo-600/10 text-indigo-700 rounded-xl">
                <span className="material-symbols-outlined text-[24px]">manage_accounts</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-on-surface">
                  {language === "es"
                    ? "Gestión de Usuarios y Roles de Acceso"
                    : "User Accounts & Role Management"}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Revisa quién tiene acceso a la plataforma y administra permisos entre Administrador y Colega Intérprete. Todos los registros nuevos entran automáticamente como Intérprete."
                    : "Review registered users and manage Administrator vs Interpreter roles. New registrations default strictly to Interpreter."}
                </p>
              </div>
            </div>

            <button
              onClick={loadAdminUsers}
              disabled={isLoadingUsers}
              className="px-3.5 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <span className={`material-symbols-outlined text-[16px] ${isLoadingUsers ? "animate-spin" : ""}`}>
                refresh
              </span>
              {language === "es" ? "Actualizar Lista" : "Refresh Users"}
            </button>
          </div>

          {usersError && (
            <div className="p-3 bg-error/10 border border-error/25 text-error rounded-xl text-xs font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{usersError}</span>
            </div>
          )}

          {isLoadingUsers ? (
            <div className="p-8 text-center text-xs text-on-surface-variant">
              {language === "es" ? "Cargando cuentas registradas..." : "Loading registered accounts..."}
            </div>
          ) : adminUsers.length === 0 ? (
            <div className="p-8 text-center text-xs text-on-surface-variant bg-surface-container/30 rounded-2xl">
              {language === "es" ? "No hay usuarios registrados todavía." : "No registered users found yet."}
            </div>
          ) : (
            <div className="overflow-x-auto border border-outline-variant/30 rounded-2xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/30 bg-surface-container/60 text-on-surface-variant font-bold">
                    <th className="py-3 px-4">{language === "es" ? "Usuario" : "User"}</th>
                    <th className="py-3 px-4">{language === "es" ? "Correo" : "Email"}</th>
                    <th className="py-3 px-4">{language === "es" ? "Especialidad" : "Specialty"}</th>
                    <th className="py-3 px-4">{language === "es" ? "Rol Asignado" : "Assigned Role"}</th>
                    <th className="py-3 px-4">{language === "es" ? "Último Acceso" : "Last Login"}</th>
                    <th className="py-3 px-4 text-right">{language === "es" ? "Acción" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {adminUsers.map((usr) => {
                    const isSelf =
                      usr.id === currentUser?.id ||
                      usr.email.toLowerCase() === currentUser?.email?.toLowerCase();
                    return (
                      <tr key={usr.id} className="hover:bg-surface-container/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-on-surface">{usr.name}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 bg-primary/15 text-primary rounded text-[10px] font-bold">
                                {language === "es" ? "Tú" : "You"}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-on-surface-variant block">
                            {usr.certTitle || "Interpreter"}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-on-surface">
                          {usr.email}
                        </td>
                        <td className="py-3 px-4 text-on-surface-variant">
                          {usr.primaryDomain || "General"}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={usr.role}
                            disabled={updatingUserId === usr.id || isSelf}
                            onChange={(e) => handleChangeUserRole(usr, e.target.value as UserRole)}
                            className={`text-xs font-bold rounded-lg px-2.5 py-1 border cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                              usr.role === "admin"
                                ? "bg-amber-500/15 text-amber-900 border-amber-500/40"
                                : "bg-surface-container text-on-surface border-outline-variant/30"
                            }`}
                          >
                            <option value="community">
                              {language === "es" ? "Intérprete (Lectura / Equipo)" : "Interpreter (Standard)"}
                            </option>
                            <option value="admin">
                              {language === "es" ? "Administrador / Curador" : "Administrator / Curator"}
                            </option>
                          </select>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-on-surface-variant">
                          {usr.lastLoginAt ? new Date(usr.lastLoginAt).toLocaleDateString() : "—"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            disabled={isSelf || updatingUserId === usr.id}
                            onClick={() => setPendingDeleteUser(usr)}
                            className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title={
                              isSelf
                                ? language === "es"
                                  ? "No puedes eliminar tu propia cuenta activa"
                                  : "Cannot delete active session user"
                                : language === "es"
                                ? "Revocar y eliminar usuario"
                                : "Remove user account"
                            }
                          >
                            <span className="material-symbols-outlined text-[16px]">person_remove</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 5: BROADCAST NEWS ==================== */}
      {(activeTab === "broadcast" || activeTab === "overview") && (
        <section className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-xs flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 border-b border-outline-variant/20 pb-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-amber-600/10 text-amber-800 rounded-xl">
                <span className="material-symbols-outlined text-[24px]">campaign</span>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-on-surface">
                  {language === "es"
                    ? "Boletín Informativo para Intérpretes"
                    : "Interpreter Broadcast Announcements"}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Publique anuncios sobre cambios en estándares, nuevas resoluciones judiciales o actualizaciones del sistema."
                    : "Publish announcements regarding regulatory changes, judicial standards revisions, or platform updates."}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handlePublishNews} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Título de la Noticia (Inglés) *" : "News Title (English) *"}
                </label>
                <input
                  type="text"
                  required
                  value={newsTitle}
                  onChange={(e) => setNewsTitle(e.target.value)}
                  placeholder="e.g., 2026 Revised Judicial Interpreting Standards Released"
                  className="w-full bg-surface-container p-2.5 rounded-xl text-xs text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Título de la Noticia (Español)" : "News Title (Spanish)"}
                </label>
                <input
                  type="text"
                  value={newsTitleSpa}
                  onChange={(e) => setNewsTitleSpa(e.target.value)}
                  placeholder="e.g., Nuevos Estándares de Interpretación Judicial 2026"
                  className="w-full bg-surface-container p-2.5 rounded-xl text-xs text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Categoría" : "Category"}
              </label>
              <select
                value={newsCategory}
                onChange={(e) => setNewsCategory(e.target.value)}
                className="w-full bg-surface-container p-2.5 rounded-xl text-xs text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
              >
                <option value="LEGAL">{language === "es" ? "Dominio Legal" : "Legal Domain"}</option>
                <option value="MEDICAL">{language === "es" ? "Dominio Médico" : "Medical Domain"}</option>
                <option value="FINANCIAL">{language === "es" ? "Dominio Financiero" : "Financial Domain"}</option>
                <option value="RECURSOS">{language === "es" ? "Recursos y Normas" : "Resources & Standards"}</option>
                <option value="COMMUNITY">{language === "es" ? "Comunidad y Ética" : "Community & Ethics"}</option>
                <option value="SYSTEM">{language === "es" ? "Actualizaciones del Sistema" : "System Updates"}</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Contenido / Resumen *" : "Announcement Content / Summary *"}
              </label>
              <textarea
                required
                rows={3}
                value={newsSummary}
                onChange={(e) => setNewsSummary(e.target.value)}
                placeholder={
                  language === "es"
                    ? "Escriba el resumen o anuncio para la comunidad de intérpretes..."
                    : "Write the announcement or guidance summary for the interpreter community..."
                }
                className="w-full bg-surface-container p-2.5 rounded-xl text-xs text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {newsPublishedSuccess && (
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                {language === "es" ? "¡Noticia publicada con éxito!" : "Announcement published successfully!"}
              </div>
            )}

            <div className="flex items-center justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                {language === "es" ? "Publicar Noticia Oficial" : "Publish Announcement"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Admin Upload / Edit Resource Modal */}
      {isResourceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest w-full max-w-2xl rounded-3xl shadow-2xl border border-outline-variant/30 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 bg-surface-container-low border-b border-outline-variant/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-700 text-white flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[22px]">upload_file</span>
                </div>
                <div>
                  <h2 className="font-bold text-base text-on-surface">
                    {editingResource
                      ? language === "es"
                        ? "Editar Norma / Recurso"
                        : "Edit Standard / Resource"
                      : language === "es"
                      ? "Subir Nueva Norma / Recurso para Intérpretes"
                      : "Upload New Interpreter Standard / Resource"}
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    {language === "es"
                      ? "Actualice los estándares y pautas a medida que la industria evoluciona"
                      : "Maintain and update industry benchmarks, ethics codes, and protocols over time"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsResourceModalOpen(false)}
                className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveResourceForm} className="p-6 flex flex-col gap-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Título en Inglés" : "Standard Title (English)"} *
                  </label>
                  <input
                    type="text"
                    required
                    value={resFormTitle}
                    onChange={(e) => setResFormTitle(e.target.value)}
                    placeholder="e.g. ISO 24019:2026 Remote Simultaneous Interpreting Standard"
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Título en Español" : "Standard Title (Spanish)"}
                  </label>
                  <input
                    type="text"
                    value={resFormTitleSpa}
                    onChange={(e) => setResFormTitleSpa(e.target.value)}
                    placeholder="e.g. Norma ISO 24019:2026 de Interpretación Simultánea Remota"
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Categoría" : "Category"} *
                  </label>
                  <select
                    value={resFormCategory}
                    onChange={(e) => setResFormCategory(e.target.value as any)}
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    <option value="Ethics & Standards">Ethics &amp; Standards</option>
                    <option value="Healthcare & Medical">Healthcare &amp; Medical</option>
                    <option value="Legal & Courtroom">Legal &amp; Courtroom</option>
                    <option value="Technology & RSI">Technology &amp; RSI</option>
                    <option value="Terminology & Cheat Sheets">Terminology &amp; Cheat Sheets</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Organismo Emisor" : "Issuing Body"} *
                  </label>
                  <input
                    type="text"
                    required
                    value={resFormIssuingBody}
                    onChange={(e) => setResFormIssuingBody(e.target.value)}
                    placeholder="e.g. ISO, NAJIT, AOUSC, NCIHC, ASTM"
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Versión / Año" : "Version / Edition"}
                  </label>
                  <input
                    type="text"
                    value={resFormYear}
                    onChange={(e) => setResFormYear(e.target.value)}
                    placeholder="e.g. 2026 Revised Edition"
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Tipo de Documento" : "Document Type"}
                  </label>
                  <input
                    type="text"
                    value={resFormType}
                    onChange={(e) => setResFormType(e.target.value)}
                    placeholder="e.g. Official PDF Standard"
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Formato / Tamaño" : "Format / File Size"}
                  </label>
                  <input
                    type="text"
                    value={resFormFormat}
                    onChange={(e) => setResFormFormat(e.target.value)}
                    placeholder="e.g. PDF (2.1 MB) or Web Standard"
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Ícono" : "Icon Name"}
                  </label>
                  <select
                    value={resFormIcon}
                    onChange={(e) => setResFormIcon(e.target.value)}
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    <option value="policy">policy (Guidelines)</option>
                    <option value="verified_user">verified_user (Standards)</option>
                    <option value="gavel">gavel (Court / Legal)</option>
                    <option value="medical_services">medical_services (Healthcare)</option>
                    <option value="headset_mic">headset_mic (RSI / Audio)</option>
                    <option value="menu_book">menu_book (Cheat Sheet)</option>
                    <option value="lock">lock (HIPAA / Privacy)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Enlace Web Externo o URL del Documento" : "External Standard URL or Reference Link"}
                </label>
                <input
                  type="url"
                  value={resFormUrl}
                  onChange={(e) => setResFormUrl(e.target.value)}
                  placeholder="https://www.iso.org/... or https://www.uscourts.gov/..."
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Descripción y Alcance (Inglés)" : "Description & Scope (English)"} *
                </label>
                <textarea
                  required
                  rows={2}
                  value={resFormDescEng}
                  onChange={(e) => setResFormDescEng(e.target.value)}
                  placeholder="Key provisions, ethics rules, and requirements for practicing certified interpreters..."
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl p-3 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Descripción y Alcance (Español)" : "Description & Scope (Spanish)"}
                </label>
                <textarea
                  rows={2}
                  value={resFormDescSpa}
                  onChange={(e) => setResFormDescSpa(e.target.value)}
                  placeholder="Disposiciones clave, normas éticas y requisitos para la práctica profesional..."
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl p-3 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setIsResourceModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                >
                  {language === "es" ? "Cancelar" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">publish</span>
                  {editingResource
                    ? language === "es"
                      ? "Actualizar Norma"
                      : "Update Standard"
                    : language === "es"
                    ? "Publicar Norma Oficial"
                    : "Publish Official Standard"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRM DESTRUCTIVE DATABASE ACTIONS ==================== */}
      {confirmAction !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-3 rounded-2xl ${
                  confirmAction === "clearAll" || confirmAction === "purgeCsv"
                    ? "bg-error/10 text-error border border-error/20"
                    : "bg-amber-500/10 text-amber-800 border border-amber-500/20"
                }`}
              >
                <span className="material-symbols-outlined text-[28px]">
                  {confirmAction === "clearAll"
                    ? "delete_forever"
                    : confirmAction === "purgeCsv"
                    ? "delete_sweep"
                    : confirmAction === "clearFavs"
                    ? "star_outline"
                    : "restart_alt"}
                </span>
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  {confirmAction === "purgeCsv"
                    ? language === "es"
                      ? "¿Eliminar términos importados por CSV?"
                      : "Purge all CSV imported terms?"
                    : confirmAction === "resetClean"
                    ? language === "es"
                      ? "¿Restaurar Glosario Maestro Limpio?"
                      : "Reset to clean master dictionary?"
                    : confirmAction === "clearFavs"
                    ? language === "es"
                      ? "¿Limpiar lista de favoritos?"
                      : "Reset all favorites to 0?"
                    : language === "es"
                    ? "¿Vaciar toda la base de datos?"
                    : "Wipe all terms from database?"}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {confirmAction === "purgeCsv"
                    ? language === "es"
                      ? `Se eliminarán permanentemente los ${csvTermsCount} términos importados por CSV. Tus términos base oficiales no serán afectados.`
                      : `This will permanently remove ${csvTermsCount} CSV-imported terms. Official core terms will remain untouched.`
                    : confirmAction === "resetClean"
                    ? language === "es"
                      ? "Se eliminarán los términos CSV defectuosos, se restaurará el glosario oficial con ortografía corregida y se reiniciará el conteo de favoritos a 0."
                      : "This will remove faulty CSV entries, restore the pristine master repository with fixed vowel accents, and reset favorites to 0."
                    : confirmAction === "clearFavs"
                    ? language === "es"
                      ? `Se desmarcarán los ${favoriteTermsCount} términos que están actualmente en favoritos.`
                      : `This will remove ${favoriteTermsCount} terms currently marked as favorite.`
                    : language === "es"
                    ? `Se borrarán todos los ${allTerms.length} términos de la base de datos local.`
                    : `This will delete all ${allTerms.length} terms in the local store.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant/20">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl cursor-pointer"
              >
                {language === "es" ? "Cancelar" : "Cancel"}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (confirmAction === "purgeCsv") handleExecutePurgeCsv();
                  else if (confirmAction === "resetClean") handleExecuteResetClean();
                  else if (confirmAction === "clearFavs") handleExecuteClearFavs();
                  else if (confirmAction === "clearAll") handleExecuteClearAll();
                }}
                className={`px-5 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer text-white flex items-center gap-1.5 ${
                  confirmAction === "clearAll" || confirmAction === "purgeCsv"
                    ? "bg-error hover:bg-error/90"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">check</span>
                {language === "es" ? "Confirmar Acción" : "Confirm Action"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRM SINGLE DELETE (TERM / RESOURCE / USER) ==================== */}
      {(pendingDeleteTerm || pendingDeleteResource || pendingDeleteUser) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-2xl bg-error/10 text-error border border-error/20">
                <span className="material-symbols-outlined text-[26px]">delete</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  {pendingDeleteTerm
                    ? language === "es"
                      ? "¿Eliminar término?"
                      : "Delete term?"
                    : pendingDeleteResource
                    ? language === "es"
                      ? "¿Eliminar norma / recurso?"
                      : "Delete standard / resource?"
                    : language === "es"
                    ? "¿Eliminar cuenta de usuario?"
                    : "Delete user account?"}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {pendingDeleteTerm
                    ? `${pendingDeleteTerm.termEng} (${pendingDeleteTerm.termSpa})`
                    : pendingDeleteResource
                    ? pendingDeleteResource.titleSpa || pendingDeleteResource.title
                    : pendingDeleteUser
                    ? `${pendingDeleteUser.name} (${pendingDeleteUser.email})`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant/20">
              <button
                type="button"
                disabled={isDeletingTerm}
                onClick={() => {
                  setPendingDeleteTerm(null);
                  setPendingDeleteResource(null);
                  setPendingDeleteUser(null);
                }}
                className="px-4 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl cursor-pointer"
              >
                {language === "es" ? "Cancelar" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={isDeletingTerm}
                onClick={() => {
                  if (pendingDeleteTerm && onDeleteTerm) {
                    void handleConfirmDeleteTerm();
                  } else if (pendingDeleteResource && onDeleteResource) {
                    onDeleteResource(pendingDeleteResource.id);
                    showNotification(
                      language === "es"
                        ? `Recurso "${pendingDeleteResource.titleSpa || pendingDeleteResource.title}" eliminado.`
                        : `Resource "${pendingDeleteResource.title}" deleted.`,
                      "info"
                    );
                    setPendingDeleteResource(null);
                  } else if (pendingDeleteUser) {
                    handleConfirmDeleteUser();
                  }
                }}
                className="px-5 py-2 bg-error hover:bg-error/90 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
                {language === "es" ? "Eliminar" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
