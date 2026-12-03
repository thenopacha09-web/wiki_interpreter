import React, { useState, useEffect } from "react";
import { SupportTicket, AppLanguage, User, UserRole } from "../types";
import { t } from "../data/translations";

interface SupportViewProps {
  tickets: SupportTicket[];
  onSubmitTicket: (ticket: Omit<SupportTicket, "id" | "createdAt" | "status">) => void;
  language: AppLanguage;
  currentUser?: User;
  userRole?: UserRole;
  onReplyTicket?: (ticketId: string, reply: string, author: string, status?: SupportTicket["status"]) => void;
  onUpdateTicketStatus?: (ticketId: string, status: SupportTicket["status"]) => void;
}

export const SupportView: React.FC<SupportViewProps> = ({
  tickets,
  onSubmitTicket,
  language,
  currentUser,
  userRole = "community",
  onReplyTicket,
  onUpdateTicketStatus,
}) => {
  const [activeTab, setActiveTab] = useState<"tickets" | "faq" | "ai-chat">("tickets");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "Open" | "In Progress" | "Resolved">("all");

  // Admin reply states
  const [replyingTicketId, setReplyingTicketId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyStatus, setReplyStatus] = useState<SupportTicket["status"]>("Resolved");

  const myTickets =
    userRole === "admin"
      ? tickets
      : tickets.filter(
          (t) =>
            Boolean(currentUser?.email) &&
            t.userEmail?.toLowerCase() === currentUser!.email.toLowerCase()
        );

  const pendingTickets = myTickets.filter((t) => t.status !== "Resolved" && t.status !== "Closed");
  const openTickets = myTickets.filter((t) => t.status === "Open");
  const inProgressTickets = myTickets.filter((t) => t.status === "In Progress");
  const resolvedTickets = myTickets.filter((t) => t.status === "Resolved");

  const displayedTickets = myTickets.filter((t) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "pending") return t.status !== "Resolved" && t.status !== "Closed";
    return t.status === statusFilter;
  });
  
  // Ticket form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [userEmail, setUserEmail] = useState(currentUser?.email || "");
  useEffect(() => {
    if (currentUser?.email) {
      setUserEmail(currentUser.email);
    }
  }, [currentUser?.email]);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportTicket["category"]>("Terminology Issue");
  const [priority, setPriority] = useState<SupportTicket["priority"]>("Medium");
  const [description, setDescription] = useState("");
  const [lastSubmittedTicket, setLastSubmittedTicket] = useState<{
    id: string;
    email: string;
    subject: string;
  } | null>(null);

  // FAQ Expanded State
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  // AI Support Chat State
  const [chatMessages, setChatMessages] = useState<{ sender: "user" | "bot"; text: string }[]>([
    {
      sender: "bot",
      text: language === "es"
        ? "¡Hola! Soy el Asistente de Soporte de Maestro Intérprete. ¿En qué puedo ayudarte hoy sobre glosarios, terminología o cómo gestionar tickets?"
        : "Hello! I am the Master Interpreter Support Bot. How can I assist you with glossaries, terminology, or managing tickets today?",
    },
  ]);
  const [chatInput, setChatInput] = useState("");

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;

    const emailToUse = userEmail.trim() || currentUser?.email || "interpreter@certified-interpreters.org";
    const ticketId = `TICK-${Math.floor(100 + Math.random() * 900)}`;

    onSubmitTicket({
      subject: subject.trim(),
      category,
      priority,
      description: description.trim(),
      userEmail: emailToUse,
      adminEmail: "kc13-0154@unphu.edu.do",
      copySentToUser: true,
    });

    setLastSubmittedTicket({
      id: ticketId,
      email: emailToUse,
      subject: subject.trim(),
    });

    setSubject("");
    setDescription("");
    setIsFormOpen(false);
  };

  const handleAdminSubmitReply = (ticketId: string) => {
    if (!replyMessage.trim() || !onReplyTicket) return;

    onReplyTicket(
      ticketId,
      replyMessage.trim(),
      currentUser?.name || "Admin Curator",
      replyStatus
    );

    setReplyingTicketId(null);
    setReplyMessage("");
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput;
    setChatMessages((prev) => [...prev, { sender: "user", text: userText }]);
    setChatInput("");

    setTimeout(() => {
      let botResponse = language === "es"
        ? "He registrado tu consulta. Tu ticket ha sido enlazado al panel de administración y recibirás una notificación de respuesta."
        : "I've noted your inquiry. Your ticket is routed to the administrative curation queue, and you will receive a response notification.";

      if (userText.toLowerCase().includes("arraignment") || userText.toLowerCase().includes("context")) {
        botResponse = language === "es"
          ? "Términos como 'Arraignment / Payment Arrangement' incluyen múltiples definiciones según el contexto (Legal: Lectura de cargos; Financiero: Acuerdo de pago). Puedes alternar las pestañas contextuales en la tarjeta del término."
          : "Terms such as 'Arraignment / Payment Arrangement' include multi-context definitions (Legal: Lectura de cargos; Financial: Payment arrangement). You can toggle between context tabs on the term card.";
      } else if (userText.toLowerCase().includes("admin") || userText.toLowerCase().includes("role") || userText.toLowerCase().includes("ticket")) {
        botResponse = language === "es"
          ? "Los curadores y administradores revisan los tickets de lunes a viernes en horario laboral (9:00 AM – 6:00 PM EST)."
          : "The admin curation committee reviews and resolves tickets Monday through Friday during business hours (9:00 AM – 6:00 PM EST).";
      }

      setChatMessages((prev) => [...prev, { sender: "bot", text: botResponse }]);
    }, 800);
  };

  const faqs = [
    {
      qEn: "How does the Support Ticket system work?",
      qEs: "¿Cómo funciona el sistema de Tickets de Soporte?",
      aEn: "When an interpreter submits a support ticket, it is routed directly to the administration curation console. The administrator reviews it, drafts a resolution, and updates the status with an automatic confirmation email sent to the requester.",
      aEs: "Al enviar un ticket de soporte, se canaliza directamente a la consola de administración y curación. El administrador lo revisa, redacta la resolución y actualiza el estado, enviando una copia de confirmación por correo electrónico.",
    },
    {
      qEn: "How do multi-context terms work (e.g. Arraignment vs Payment Arrangement)?",
      qEs: "¿Cómo funcionan los términos multicontexto (ej. Arraignment vs Acuerdo de Pago)?",
      aEn: "Terms like 'Arraignment' hold different meanings depending on the field. In Legal proceedings, it refers to the formal reading of criminal charges. In Financial/Banking settings, 'Arrangement' refers to an installment payment plan. In Social services, it refers to an accommodation agreement. Toggle the context badges on any term card to view domain-specific definitions.",
      aEs: "Términos como 'Arraignment' tienen significados distintos según la rama. En el ámbito Legal, es la lectura de cargos. En Banca y Finanzas, 'Arrangement' es un acuerdo de pago en cuotas. En Servicios Sociales, es un convenio asistencial. Alterne las pestañas de contexto en la tarjeta del término para ver las definiciones específicas.",
    },
    {
      qEn: "Are my pinned glossaries, favorited terms, and edits preserved?",
      qEs: "¿Se guardan mis glosarios rápidos, términos favoritos y ediciones?",
      aEn: "Yes! All favorited terms, quick-pinned glossary selections for live interpretation, custom definitions, and tickets are stored securely across sessions.",
      aEs: "¡Sí! Todos los términos favoritos, glosarios rápidos fijados para interpretación en vivo, definiciones personalizadas y tickets se almacenan de manera segura entre sesiones.",
    },
    {
      qEn: "How can I request new specialized terminology or report a translation discrepancy?",
      qEs: "¿Cómo puedo solicitar nueva terminología especializada o reportar una discrepancia?",
      aEn: "Simply open the 'Create Ticket' form, select 'Terminology Issue' or 'Glossary Request', and submit your note. The administrator will review and update the master glossaries.",
      aEs: "Simplemente abra el formulario 'Crear Ticket', seleccione 'Problema de Terminología' o 'Solicitud de Glosario' y envíe su nota. El administrador revisará y actualizará los glosarios oficiales.",
    },
    {
      qEn: "Can I switch the entire application interface between Spanish and English?",
      qEs: "¿Puedo cambiar toda la interfaz de la aplicación entre Español e Inglés?",
      aEn: "Yes! Use the language toggle button (EN | ES) in the top header bar to switch all navigation, tabs, labels, and system texts instantly.",
      aEs: "¡Sí! Use el botón selector de idioma (EN | ES) en la barra superior para cambiar instantáneamente toda la navegación, pestañas, etiquetas y textos del sistema.",
    },
  ];

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface-container-lowest p-6 rounded-3xl border border-outline-variant/30 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 bg-primary/10 text-primary rounded-2xl border border-primary/20">
            <span className="material-symbols-outlined text-[32px]">support_agent</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                {userRole === "admin"
                  ? (language === "es" ? "CENTRO DE RESOLUCIÓN Y MESA DE AYUDA" : "ADMIN RESOLUTION & INQUIRIES DESK")
                  : (language === "es" ? "CENTRO DE SOPORTE Y CONSULTAS" : "SUPPORT & INQUIRIES CENTER")}
              </span>
              {userRole === "admin" && (
                <span className="text-[10px] font-bold bg-amber-500/20 text-amber-900 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  {language === "es" ? "Modo Curador / Resolutor" : "Curator / Resolver Mode"}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-0.5">
              {userRole === "admin"
                ? (language === "es" ? "Mesa de Ayuda y Atención a Intérpretes" : "Helpdesk & Inquiries Resolution Desk")
                : t("supportTitle", language)}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              {userRole === "admin"
                ? (language === "es"
                    ? "Supervise, responda y resuelva los tickets de soporte, dudas terminológicas y solicitudes de nuevos glosarios enviadas por los intérpretes."
                    : "Review, reply to, and resolve support tickets, terminology discrepancies, and custom glossary requests submitted by the interpreter community.")
                : t("supportDesc", language)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Toolbar */}
      <div className="flex items-center gap-2 border-b border-outline-variant/20 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab("tickets")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "tickets"
              ? "bg-primary text-on-primary shadow-2xs"
              : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">confirmation_number</span>
          <span>{language === "es" ? "Tickets y Consultas" : "Tickets & Inquiries"}</span>
          {pendingTickets.length > 0 && (
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-1 min-w-[18px] text-center ${
                activeTab === "tickets"
                  ? "bg-white/25 text-white"
                  : "bg-amber-100 text-amber-900 border border-amber-300/60"
              }`}
            >
              {pendingTickets.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("faq")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "faq"
              ? "bg-primary text-on-primary shadow-2xs"
              : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">help</span>
          <span>{language === "es" ? "Preguntas Frecuentes (FAQ)" : "FAQ & Guidance"}</span>
        </button>

        <button
          onClick={() => setActiveTab("ai-chat")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "ai-chat"
              ? "bg-secondary text-on-secondary shadow-2xs"
              : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">smart_toy</span>
          <span>{language === "es" ? "Asistente IA de Soporte" : "AI Support Assistant"}</span>
        </button>
      </div>

      {/* Tab Content 1: Unified Tickets */}
      {activeTab === "tickets" && (
        <div className="flex flex-col gap-6">
          {/* Availability & Support Schedule Notice Card */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 text-on-surface p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">schedule</span>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-secondary">
                  {language === "es" ? "Horario de Atención y Curación" : "Support & Curation Schedule"}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {language === "es"
                    ? "Lunes a Viernes, 9:00 AM – 6:00 PM EST • Tiempo de respuesta estimado: 1–4 horas laborales."
                    : "Monday – Friday, 9:00 AM – 6:00 PM EST • Average response window: 1–4 business hours."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-on-surface-variant bg-surface-container px-3 py-1.5 rounded-xl border border-outline-variant/20 self-start sm:self-auto">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
              <span className="font-medium">{language === "es" ? "Atención Activa" : "Active Service"}</span>
            </div>
          </div>

          {/* Submission Success Confirmation Banner */}
          {lastSubmittedTicket && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs animate-in fade-in duration-200">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-emerald-600 text-[24px] mt-0.5">
                  check_circle
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs sm:text-sm">
                      {language === "es" ? "¡Ticket Creado con Éxito!" : "Ticket Successfully Created!"}
                    </span>
                    <span className="font-mono text-[10px] font-bold bg-emerald-500/20 text-emerald-900 px-2 py-0.5 rounded-full">
                      {lastSubmittedTicket.id}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800/90 mt-0.5">
                    {language === "es" ? (
                      <>
                        Su ticket ha sido enviado al equipo de administración y se envió una copia de confirmación a <span className="font-semibold font-mono">{lastSubmittedTicket.email}</span>.
                      </>
                    ) : (
                      <>
                        Your ticket has been queued for administrator review, and a confirmation copy was dispatched to <span className="font-semibold font-mono">{lastSubmittedTicket.email}</span>.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setLastSubmittedTicket(null)}
                className="text-emerald-800 hover:text-emerald-950 text-xs font-bold px-2 py-1 rounded-lg hover:bg-emerald-500/15 transition-colors cursor-pointer shrink-0"
              >
                {language === "es" ? "Entendido" : "Dismiss"}
              </button>
            </div>
          )}

          {/* Top Actions & Create Ticket Toggle Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 shadow-2xs">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-on-surface">
                {userRole === "admin"
                  ? (language === "es" ? "Bandeja de Consultas y Tickets Entrantes" : "Incoming Support & Inquiries Queue")
                  : (language === "es" ? "Tickets de Soporte y Consultas" : "Support Tickets & Inquiries")}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {userRole === "admin"
                  ? (language === "es"
                      ? "Seleccione cualquier ticket para responder y actualizar su estado a Resuelto."
                      : "Click any ticket below to respond directly and update its resolution status.")
                  : (language === "es"
                      ? "Cree un ticket para reportar discrepancias en traducciones, solicitar nuevos glosarios o resolver dudas técnicas."
                      : "Submit a ticket to report terminology errors, request custom glossaries, or get technical assistance.")}
              </p>
            </div>

            {userRole === "community" ? (
              <button
                onClick={() => setIsFormOpen(!isFormOpen)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs shrink-0 ${
                  isFormOpen
                    ? "bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/30"
                    : "bg-primary text-on-primary hover:bg-primary-container"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {isFormOpen ? "close" : "add_circle"}
                </span>
                {isFormOpen
                  ? (language === "es" ? "Ocultar Formulario" : "Close Form")
                  : (language === "es" ? "+ Crear Nuevo Ticket" : "+ Create New Ticket")}
              </button>
            ) : (
              <button
                onClick={() => setIsFormOpen(!isFormOpen)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline-variant/30 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isFormOpen ? "close" : "post_add"}
                </span>
                {isFormOpen
                  ? (language === "es" ? "Cerrar" : "Close")
                  : (language === "es" ? "+ Registrar Ticket Manual" : "+ Log Internal Ticket")}
              </button>
            )}
          </div>

          {/* Collapsible Ticket Creation Form */}
          {isFormOpen && (
            <div className="bg-surface-container-lowest rounded-2xl p-5 sm:p-6 border border-primary/30 ring-2 ring-primary/10 shadow-xs animate-in fade-in duration-200">
              <form onSubmit={handleSubmitTicket} className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-on-surface">
                      {language === "es" ? "Nuevo Ticket de Soporte" : "New Support Ticket"}
                    </h3>
                    <p className="text-[11px] text-on-surface-variant">
                      {language === "es"
                        ? "Se registrará en el sistema y recibirá una copia de confirmación."
                        : "Will be logged for admin curation with a confirmation copy sent to you."}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-on-surface-variant flex items-center gap-1">
                      <span>{language === "es" ? "Su Correo Electrónico (Para recibir copia) *" : "Your Contact Email (For confirmation copy) *"}</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      placeholder="interpreter@certified-interpreters.org"
                      className="w-full bg-surface-container px-3 py-2 rounded-xl text-xs border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-on-surface-variant">
                      {language === "es" ? "Asunto del Ticket *" : "Ticket Subject *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={language === "es" ? "Ej. Discrepancia en término 'Juicio de Amparo'" : "e.g. Terminology issue on 'Plea Bargain' translation"}
                      className="w-full bg-surface-container px-3 py-2 rounded-xl text-xs border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-on-surface-variant">
                      {language === "es" ? "Categoría del Ticket" : "Ticket Category"}
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as SupportTicket["category"])}
                      className="w-full bg-surface-container px-3 py-2 rounded-xl text-xs border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="Terminology Issue">
                        {language === "es" ? "Discrepancia en Traducción / Terminología" : "Terminology / Translation Discrepancy"}
                      </option>
                      <option value="Feature Request">
                        {language === "es" ? "Solicitud de Nuevo Glosario o Función" : "Specific Glossary or Feature Request"}
                      </option>
                      <option value="Account & Permissions">
                        {language === "es" ? "Cuenta, Perfil y Permisos" : "Account, Profile & Role Permissions"}
                      </option>
                      <option value="System Bug">
                        {language === "es" ? "Error del Sistema / Soporte Técnico" : "System Technical Bug / Issue"}
                      </option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-on-surface-variant">
                      {language === "es" ? "Nivel de Prioridad" : "Priority Level"}
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as SupportTicket["priority"])}
                      className="w-full bg-surface-container px-3 py-2 rounded-xl text-xs border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="Low">{language === "es" ? "Baja (Consulta general)" : "Low (General inquiry)"}</option>
                      <option value="Medium">{language === "es" ? "Media (Revisión de glosario)" : "Medium (Glossary review)"}</option>
                      <option value="High">{language === "es" ? "Alta (Audiencia / Procedimiento pendiente)" : "High (Pending court/clinical session)"}</option>
                      <option value="Urgent">{language === "es" ? "Urgente (Revisión prioritaria)" : "Urgent (Priority review)"}</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface-variant">
                    {language === "es" ? "Descripción Detallada *" : "Detailed Description *"}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      language === "es"
                        ? "Describa detalladamente el término, sugerencia de contexto o duda..."
                        : "Describe the specific term, regional nuance, or technical question..."
                    }
                    className="w-full bg-surface-container px-3 py-2 rounded-xl text-xs border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                {/* Submitting Notice */}
                <div className="bg-surface-container/60 p-3 rounded-xl border border-outline-variant/20 flex items-center justify-between gap-2 text-[11px] text-on-surface-variant">
                  <div className="flex items-center gap-1.5 text-secondary font-medium">
                    <span className="material-symbols-outlined text-[16px]">mark_email_read</span>
                    <span>{language === "es" ? "Copia enviada al solicitante" : "Copy sent to requester"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 mt-1">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-xl hover:bg-primary-container transition-colors cursor-pointer shadow-xs flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">send</span>
                    {language === "es" ? "Crear Ticket" : "Create Ticket"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-xs rounded-xl transition-colors cursor-pointer border border-outline-variant/30"
                  >
                    {language === "es" ? "Cancelar" : "Cancel"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Ticket Listing */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-on-surface">
                {userRole === "admin"
                  ? (language === "es" ? `Cola de Tickets de la Comunidad (${displayedTickets.length})` : `Community Tickets Queue (${displayedTickets.length})`)
                  : (language === "es" ? `Mis Tickets Registrados (${displayedTickets.length})` : `Registered Support Tickets (${displayedTickets.length})`)}
              </h3>

              {/* Status Filter Chips */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setStatusFilter("all")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === "all"
                      ? "bg-primary text-on-primary shadow-2xs"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {language === "es" ? `Todos (${myTickets.length})` : `All (${myTickets.length})`}
                </button>
                <button
                  onClick={() => setStatusFilter("pending")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === "pending"
                      ? "bg-amber-600 text-white shadow-2xs"
                      : "bg-amber-500/10 text-amber-900 hover:bg-amber-500/20"
                  }`}
                >
                  {language === "es" ? `Pendientes (${pendingTickets.length})` : `Pending (${pendingTickets.length})`}
                </button>
                <button
                  onClick={() => setStatusFilter("Open")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === "Open"
                      ? "bg-primary text-on-primary shadow-2xs"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {language === "es" ? `Abiertos (${openTickets.length})` : `Open (${openTickets.length})`}
                </button>
                <button
                  onClick={() => setStatusFilter("In Progress")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === "In Progress"
                      ? "bg-amber-600 text-white shadow-2xs"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {language === "es" ? `En Proceso (${inProgressTickets.length})` : `In Progress (${inProgressTickets.length})`}
                </button>
                <button
                  onClick={() => setStatusFilter("Resolved")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === "Resolved"
                      ? "bg-emerald-700 text-white shadow-2xs"
                      : "bg-emerald-500/10 text-emerald-900 hover:bg-emerald-500/20"
                  }`}
                >
                  {language === "es" ? `Resueltos (${resolvedTickets.length})` : `Resolved (${resolvedTickets.length})`}
                </button>
              </div>
            </div>

            {displayedTickets.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-2xl p-8 border border-outline-variant/30 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
                  assignment_turned_in
                </span>
                <h4 className="text-base font-bold text-on-surface">
                  {language === "es" ? "No hay tickets con este estado" : "No Tickets Found in This View"}
                </h4>
                <p className="text-xs text-on-surface-variant max-w-md">
                  {language === "es"
                    ? "Cambie el filtro de estado arriba para ver otros tickets."
                    : "Switch the status filter above to inspect other tickets."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedTickets.map((tck) => (
                  <div
                    key={tck.id}
                    className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-outline-variant/30 shadow-xs flex flex-col justify-between gap-3 hover:border-outline-variant/60 transition-colors"
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                            {tck.id}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {tck.createdAt}
                          </span>
                        </div>
                        
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                            tck.status === "Resolved"
                              ? "bg-emerald-500/20 text-emerald-900 border border-emerald-500/30"
                              : tck.status === "In Progress"
                              ? "bg-amber-500/20 text-amber-900 border border-amber-500/30"
                              : "bg-surface-container-high text-on-surface-variant border border-outline-variant/20"
                          }`}
                        >
                          {tck.status}
                        </span>
                      </div>

                      <h4 className="font-bold text-on-surface text-sm sm:text-base leading-snug">
                        {tck.subject}
                      </h4>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                        <span className="bg-surface-container px-2 py-0.5 rounded text-[11px] font-medium">
                          {tck.category}
                        </span>
                        <span>•</span>
                        <span
                          className={`font-bold ${
                            tck.priority === "Urgent"
                              ? "text-error"
                              : tck.priority === "High"
                              ? "text-amber-700"
                              : "text-on-surface-variant"
                          }`}
                        >
                          {tck.priority} Priority
                        </span>
                      </div>

                      <p className="text-xs text-on-surface-variant/90 leading-relaxed mt-1 bg-surface-container/30 p-2.5 rounded-xl border border-outline-variant/15">
                        {tck.description}
                      </p>

                      {/* Requester user email */}
                      <div className="flex items-center justify-between pt-1 text-[11px] text-on-surface-variant">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px] text-secondary">mail</span>
                          <span className="font-mono">{tck.userEmail}</span>
                        </span>
                        <span className="flex items-center gap-1 text-[10px]">
                          <span className="material-symbols-outlined text-[13px] text-secondary">mark_email_read</span>
                          {language === "es" ? "Copia enviada" : "Copy sent"}
                        </span>
                      </div>
                    </div>

                    {/* Responses thread */}
                    {tck.responses && tck.responses.length > 0 && (
                      <div className="pt-2 border-t border-outline-variant/20 flex flex-col gap-1 bg-primary/5 p-3 rounded-xl border border-primary/10">
                        <div className="flex items-center justify-between text-[10px] font-bold text-primary uppercase">
                          <span>Admin: {tck.responses[0].author}</span>
                          <span className="text-on-surface-variant font-normal">{tck.responses[0].timestamp}</span>
                        </div>
                        <p className="text-xs text-on-surface italic">
                          "{tck.responses[0].message}"
                        </p>
                      </div>
                    )}

                    {/* Admin Actions Bar (When user is admin) */}
                    {userRole === "admin" && (
                      <div className="pt-3 border-t border-outline-variant/20 flex flex-col gap-2">
                        {replyingTicketId === tck.id ? (
                          <div className="flex flex-col gap-2 bg-surface-container/50 p-3 rounded-xl border border-primary/20 animate-in fade-in duration-150">
                            <span className="text-[11px] font-bold text-primary">
                              {language === "es" ? `Responder a ${tck.userEmail}:` : `Reply to ${tck.userEmail}:`}
                            </span>
                            <textarea
                              rows={3}
                              value={replyMessage}
                              onChange={(e) => setReplyMessage(e.target.value)}
                              placeholder={
                                language === "es"
                                  ? "Escriba la resolución formal o respuesta al intérprete..."
                                  : "Type the resolution note or clarification for the interpreter..."
                              }
                              className="w-full bg-surface-container-lowest p-2 rounded-lg text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                            />

                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-on-surface-variant font-semibold">
                                  {language === "es" ? "Estado final:" : "Set status:"}
                                </span>
                                <select
                                  value={replyStatus}
                                  onChange={(e) => setReplyStatus(e.target.value as SupportTicket["status"])}
                                  className="bg-surface-container-lowest text-xs px-2 py-1 rounded border border-outline-variant/30"
                                >
                                  <option value="Resolved">{language === "es" ? "Resuelto" : "Resolved"}</option>
                                  <option value="In Progress">{language === "es" ? "En Proceso" : "In Progress"}</option>
                                  <option value="Open">{language === "es" ? "Abierto" : "Open"}</option>
                                </select>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setReplyingTicketId(null)}
                                  className="px-2.5 py-1 text-xs text-on-surface-variant hover:text-on-surface rounded-lg cursor-pointer"
                                >
                                  {language === "es" ? "Cancelar" : "Cancel"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAdminSubmitReply(tck.id)}
                                  className="px-3 py-1 bg-primary text-on-primary rounded-lg text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer"
                                >
                                  {language === "es" ? "Enviar y Actualizar" : "Send & Update"}
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            {/* Status quick changer */}
                            {onUpdateTicketStatus && (
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-on-surface-variant">Estado:</span>
                                <select
                                  value={tck.status}
                                  onChange={(e) => onUpdateTicketStatus(tck.id, e.target.value as SupportTicket["status"])}
                                  className="bg-surface-container text-xs px-2 py-1 rounded-lg border border-outline-variant/30 text-on-surface font-medium cursor-pointer"
                                >
                                  <option value="Open">{language === "es" ? "Abierto" : "Open"}</option>
                                  <option value="In Progress">{language === "es" ? "En Proceso" : "In Progress"}</option>
                                  <option value="Resolved">{language === "es" ? "Resuelto" : "Resolved"}</option>
                                  <option value="Closed">{language === "es" ? "Cerrado" : "Closed"}</option>
                                </select>
                              </div>
                            )}

                            {/* Open reply form */}
                            {onReplyTicket && (
                              <button
                                onClick={() => {
                                  setReplyingTicketId(tck.id);
                                  setReplyMessage("");
                                  setReplyStatus("Resolved");
                                }}
                                className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[15px]">reply</span>
                                {language === "es" ? "Responder / Resolver" : "Reply / Resolve"}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Content 2: FAQ */}
      {activeTab === "faq" && (
        <div className="flex flex-col gap-3 max-w-3xl mx-auto w-full">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-bold text-on-surface">
              {language === "es" ? "Preguntas Frecuentes de Intérpretes" : "Frequently Asked Questions for Interpreters"}
            </h3>
            <span className="text-xs text-on-surface-variant">
              {faqs.length} {language === "es" ? "guías disponibles" : "guides available"}
            </span>
          </div>

          {faqs.map((faq, idx) => {
            const isExpanded = expandedFaq === idx;
            return (
              <div
                key={idx}
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 overflow-hidden shadow-xs"
              >
                <button
                  onClick={() => setExpandedFaq(isExpanded ? null : idx)}
                  className="w-full p-4 text-left font-semibold text-on-surface text-sm flex items-center justify-between hover:bg-surface-container/30 transition-colors cursor-pointer"
                >
                  <span>{language === "es" ? faq.qEs : faq.qEn}</span>
                  <span className="material-symbols-outlined text-on-surface-variant text-[20px]">
                    {isExpanded ? "expand_less" : "expand_more"}
                  </span>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 text-xs text-on-surface-variant leading-relaxed border-t border-outline-variant/10 pt-3 bg-surface-container/10 animate-in fade-in duration-150">
                    {language === "es" ? faq.aEs : faq.aEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab Content 3: AI Support Chat */}
      {activeTab === "ai-chat" && (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-xs max-w-2xl mx-auto w-full flex flex-col h-[420px]">
          {/* Chat Header */}
          <div className="p-3 bg-surface-container-low border-b border-outline-variant/20 flex items-center gap-2">
            <span className="p-1.5 bg-secondary text-on-secondary rounded-lg">
              <span className="material-symbols-outlined text-[18px]">smart_toy</span>
            </span>
            <div>
              <h4 className="text-xs font-bold text-on-surface">
                {language === "es" ? "Asistente de Soporte IA" : "AI Support Assistant"}
              </h4>
              <span className="text-[10px] text-tertiary-container font-semibold">
                ● {language === "es" ? "Respuesta Instantánea" : "Instant Response Active"}
              </span>
            </div>
          </div>

          {/* Chat Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {chatMessages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-primary text-on-primary rounded-br-2xs"
                      : "bg-surface-container text-on-surface border border-outline-variant/20 rounded-bl-2xs"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendChat} className="p-3 border-t border-outline-variant/20 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                language === "es"
                  ? "Pregunte sobre permisos, contexto o cómo utilizar los glosarios..."
                  : "Ask about terminology, multi-context terms, or submitting tickets..."
              }
              className="flex-1 bg-surface-container px-3 py-2 rounded-xl text-xs border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-secondary"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-secondary text-on-secondary text-xs font-semibold rounded-xl hover:bg-primary transition-colors cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
              {language === "es" ? "Enviar" : "Send"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
