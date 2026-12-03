import React, { useState } from "react";
import { InterpreterResource, UserRole, AppLanguage } from "../types";
import { t } from "../data/translations";

interface RecursosViewProps {
  resources: InterpreterResource[];
  userRole: UserRole;
  language: AppLanguage;
  onAddResource: (resource: Omit<InterpreterResource, "id">) => void;
  onDeleteResource?: (id: string) => void;
  onEditResource?: (resource: InterpreterResource) => void;
}

export const RecursosView: React.FC<RecursosViewProps> = ({
  resources,
  userRole,
  language,
  onAddResource,
  onDeleteResource,
  onEditResource,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  
  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<InterpreterResource | null>(null);
  const [previewResource, setPreviewResource] = useState<InterpreterResource | null>(null);
  const [pendingDeleteResource, setPendingDeleteResource] = useState<InterpreterResource | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // Form State for Add / Edit
  const [formTitle, setFormTitle] = useState("");
  const [formTitleSpa, setFormTitleSpa] = useState("");
  const [formCategory, setFormCategory] = useState<InterpreterResource["category"]>("Ethics & Standards");
  const [formType, setFormType] = useState("Official PDF Standard");
  const [formIssuingBody, setFormIssuingBody] = useState("");
  const [formYearOrVersion, setFormYearOrVersion] = useState("2026 Edition");
  const [formFormat, setFormFormat] = useState("PDF (1.5 MB)");
  const [formUrl, setFormUrl] = useState("");
  const [formIcon, setFormIcon] = useState("policy");
  const [formDescEng, setFormDescEng] = useState("");
  const [formDescSpa, setFormDescSpa] = useState("");

  const categories = [
    { id: "all", labelEn: "All Resources & Standards", labelEs: "Todos los Recursos y Normas" },
    { id: "Ethics & Standards", labelEn: "Ethics & Practice Standards", labelEs: "Ética y Normas de Práctica" },
    { id: "Healthcare & Medical", labelEn: "Healthcare & Clinical", labelEs: "Salud y Protocolos Clínicos" },
    { id: "Legal & Courtroom", labelEn: "Legal & Courtroom", labelEs: "Legal y Tribunales" },
    { id: "Technology & RSI", labelEn: "Technology & Remote (RSI)", labelEs: "Tecnología y Remoto (RSI)" },
    { id: "Terminology & Cheat Sheets", labelEn: "Terminology & Cheat Sheets", labelEs: "Terminología y Guías Rápidas" },
  ];

  const filteredResources = resources.filter((res) => {
    const matchesCategory = selectedCategory === "all" || res.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesCategory;

    const matchesSearch =
      res.title.toLowerCase().includes(q) ||
      res.titleSpa.toLowerCase().includes(q) ||
      res.issuingBody.toLowerCase().includes(q) ||
      res.description.toLowerCase().includes(q) ||
      res.descriptionSpa.toLowerCase().includes(q) ||
      res.yearOrVersion.toLowerCase().includes(q) ||
      res.type.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const handleOpenAdd = () => {
    setEditingResource(null);
    setFormTitle("");
    setFormTitleSpa("");
    setFormCategory("Ethics & Standards");
    setFormType("Official PDF Standard");
    setFormIssuingBody("");
    setFormYearOrVersion("2026 Edition");
    setFormFormat("PDF (1.5 MB)");
    setFormUrl("https://");
    setFormIcon("verified_user");
    setFormDescEng("");
    setFormDescSpa("");
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (res: InterpreterResource) => {
    setEditingResource(res);
    setFormTitle(res.title);
    setFormTitleSpa(res.titleSpa);
    setFormCategory(res.category);
    setFormType(res.type);
    setFormIssuingBody(res.issuingBody);
    setFormYearOrVersion(res.yearOrVersion);
    setFormFormat(res.fileSizeOrFormat || "PDF (1.5 MB)");
    setFormUrl(res.externalUrl || "");
    setFormIcon(res.icon || "policy");
    setFormDescEng(res.description);
    setFormDescSpa(res.descriptionSpa);
    setIsAddModalOpen(true);
  };

  const handleSaveResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formDescEng || !formIssuingBody) return;

    if (editingResource && onEditResource) {
      const updated: InterpreterResource = {
        ...editingResource,
        title: formTitle,
        titleSpa: formTitleSpa || formTitle,
        category: formCategory,
        type: formType,
        issuingBody: formIssuingBody,
        yearOrVersion: formYearOrVersion,
        fileSizeOrFormat: formFormat,
        externalUrl: formUrl,
        icon: formIcon,
        description: formDescEng,
        descriptionSpa: formDescSpa || formDescEng,
      };
      onEditResource(updated);
    } else {
      onAddResource({
        title: formTitle,
        titleSpa: formTitleSpa || formTitle,
        category: formCategory,
        type: formType,
        issuingBody: formIssuingBody,
        yearOrVersion: formYearOrVersion,
        fileSizeOrFormat: formFormat,
        externalUrl: formUrl,
        icon: formIcon,
        description: formDescEng,
        descriptionSpa: formDescSpa || formDescEng,
        uploadedBy: "Admin Curator",
        uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      });
    }

    setIsAddModalOpen(false);
  };

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-6 md:px-8 py-6 gap-6">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-3xl border border-outline-variant/30 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 bg-teal-600/10 text-teal-800 rounded-2xl border border-teal-600/20">
            <span className="material-symbols-outlined text-[32px]">menu_book</span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">
              {language === "es" ? "BIBLIOTECA Y NORMAS PROFESIONALES" : "PROFESSIONAL LIBRARY & STANDARDS"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-0.5">
              {t("recursosTitle", language)}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              {t("recursosDesc", language)}
            </p>
          </div>
        </div>

        {/* Admin Upload / Add Button */}
        {userRole === "admin" && (
          <button
            onClick={handleOpenAdd}
            className="px-5 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer self-start md:self-center shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">upload_file</span>
            {language === "es" ? "+ Subir Nueva Norma / Recurso" : "+ Upload New Standard / Resource"}
          </button>
        )}
      </div>

      {/* Controls Bar: Search & Category Chips */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full sm:max-w-md">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === "es"
                  ? "Buscar por norma, organismo emisor (ISO, NAJIT, AOUSC)..."
                  : "Search standards, issuing bodies (ISO, NAJIT, AOUSC)..."
              }
              className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700 shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            )}
          </div>

          <div className="text-xs text-on-surface-variant font-medium self-end sm:self-auto">
            {language === "es"
              ? `Mostrando ${filteredResources.length} de ${resources.length} documentos y normas`
              : `Showing ${filteredResources.length} of ${resources.length} standards & resources`}
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-teal-700 text-white shadow-2xs"
                  : "bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant border border-outline-variant/30"
              }`}
            >
              {language === "es" ? cat.labelEs : cat.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Resources & Standards Grid */}
      {filteredResources.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-3xl p-12 text-center border border-outline-variant/30 flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[36px]">folder_off</span>
          </div>
          <h3 className="text-base font-bold text-on-surface">
            {language === "es" ? "No se encontraron normas con estos criterios" : "No Standards or Resources Found"}
          </h3>
          <p className="text-xs text-on-surface-variant max-w-md">
            {language === "es"
              ? "Pruebe a cambiar el filtro de categoría o la consulta de búsqueda."
              : "Try switching category filters or searching for terms like 'ISO', 'Ethics', 'HIPAA', or 'Legal'."}
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
            }}
            className="mt-2 px-4 py-2 bg-surface-container text-on-surface text-xs font-bold rounded-xl hover:bg-surface-container-high cursor-pointer"
          >
            {language === "es" ? "Limpiar Filtros" : "Clear Filters"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredResources.map((res) => {
            const title = language === "es" ? res.titleSpa : res.title;
            const description = language === "es" ? res.descriptionSpa : res.description;

            return (
              <div
                key={res.id}
                className="bg-surface-container-lowest rounded-3xl p-5 border border-outline-variant/30 shadow-xs flex flex-col justify-between gap-4 hover:border-teal-600/40 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-4">
                  {/* Icon badge */}
                  <div className="p-3 bg-teal-600/10 text-teal-800 rounded-2xl shrink-0 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                    <span className="material-symbols-outlined text-[28px]">{res.icon || "policy"}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-teal-600/10 text-teal-800 px-2 py-0.5 rounded-md">
                        {res.type}
                      </span>
                      <span className="text-[10px] font-semibold bg-surface-container px-2 py-0.5 rounded-md text-on-surface-variant">
                        {res.yearOrVersion}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-on-surface leading-snug group-hover:text-teal-800 transition-colors">
                      {title}
                    </h3>

                    <div className="flex items-center gap-1.5 text-[11px] text-teal-800/80 font-semibold mt-1">
                      <span className="material-symbols-outlined text-[14px]">corporate_fare</span>
                      <span>{res.issuingBody}</span>
                    </div>

                    <p className="text-xs text-on-surface-variant mt-2 leading-relaxed line-clamp-3">
                      {description}
                    </p>
                  </div>
                </div>

                {/* Card Footer & Action Buttons */}
                <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-mono text-on-surface-variant/70 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">attachment</span>
                    {res.fileSizeOrFormat || "PDF Standard"}
                  </span>

                  <div className="flex items-center gap-2">
                    {/* Admin Edit / Delete Actions */}
                    {userRole === "admin" && (
                      <div className="flex items-center gap-1 border-r border-outline-variant/20 pr-2 mr-1">
                        <button
                          onClick={() => handleOpenEdit(res)}
                          title={language === "es" ? "Editar Norma" : "Edit Standard"}
                          className="p-1.5 text-on-surface-variant hover:text-teal-700 hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        {onDeleteResource && (
                          <button
                            onClick={() => setPendingDeleteResource(res)}
                            title={language === "es" ? "Eliminar Norma" : "Remove Standard"}
                            className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-lg transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* View / Open Guide Button */}
                    <button
                      onClick={() => setPreviewResource(res)}
                      className="px-3 py-1.5 bg-surface-container hover:bg-teal-700 hover:text-white text-on-surface rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-[16px]">visibility</span>
                      {language === "es" ? "Consultar Guía" : "Inspect Document"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Resource Detail & Preview Modal */}
      {previewResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest w-full max-w-2xl rounded-3xl shadow-2xl border border-outline-variant/30 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 bg-surface-container-low border-b border-outline-variant/20 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-3 bg-teal-700 text-white rounded-2xl shadow-xs">
                  <span className="material-symbols-outlined text-[28px]">{previewResource.icon || "menu_book"}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-teal-600/15 text-teal-900 px-2 py-0.5 rounded-md">
                      {previewResource.type}
                    </span>
                    <span className="text-[10px] font-semibold bg-surface-container px-2 py-0.5 rounded-md text-on-surface-variant">
                      {previewResource.yearOrVersion}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-on-surface leading-snug">
                    {language === "es" ? previewResource.titleSpa : previewResource.title}
                  </h2>
                  <p className="text-xs font-semibold text-teal-800 mt-0.5">
                    {previewResource.issuingBody}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setPreviewResource(null);
                  setDownloadNotice(null);
                }}
                className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex flex-col gap-4">
              <div>
                <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">
                  {language === "es" ? "Resumen de la Norma y Alcance" : "Standard Summary & Scope"}
                </h4>
                <p className="text-xs sm:text-sm text-on-surface leading-relaxed">
                  {language === "es" ? previewResource.descriptionSpa : previewResource.description}
                </p>
              </div>

              {/* Version & Metadata table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-surface-container/40 rounded-2xl border border-outline-variant/20 text-xs">
                <div>
                  <span className="text-on-surface-variant block font-medium">
                    {language === "es" ? "Organismo Emisor:" : "Issuing Authority:"}
                  </span>
                  <span className="font-bold text-on-surface">{previewResource.issuingBody}</span>
                </div>
                <div>
                  <span className="text-on-surface-variant block font-medium">
                    {language === "es" ? "Edición / Versión Vigente:" : "Current Edition / Version:"}
                  </span>
                  <span className="font-bold text-on-surface">{previewResource.yearOrVersion}</span>
                </div>
                <div>
                  <span className="text-on-surface-variant block font-medium">
                    {language === "es" ? "Categoría Especializada:" : "Specialized Domain:"}
                  </span>
                  <span className="font-bold text-on-surface">{previewResource.category}</span>
                </div>
                <div>
                  <span className="text-on-surface-variant block font-medium">
                    {language === "es" ? "Formato Oficial:" : "Official Format:"}
                  </span>
                  <span className="font-bold text-on-surface">{previewResource.fileSizeOrFormat || "PDF Standard"}</span>
                </div>
              </div>

              {/* Verified Checklist */}
              <div className="p-4 bg-teal-500/10 rounded-2xl border border-teal-500/20 text-xs flex flex-col gap-2">
                <span className="font-bold text-teal-950 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">verified</span>
                  {language === "es" ? "Verificación de Conformidad Profesional" : "Professional Practice Compliance Note"}
                </span>
                <p className="text-teal-900 leading-relaxed">
                  {language === "es"
                    ? "Este documento forma parte del marco oficial de acreditación y buenas prácticas para intérpretes en cortes federales, hospitales de alta complejidad y conferencias internacionales."
                    : "This guideline is recognized across US Federal Court jurisdictions, HIPAA clinical compliance boards, and ISO simultaneous conference interpreting standards."}
                </p>
              </div>
            </div>

            <div className="p-5 bg-surface-container-low border-t border-outline-variant/20 flex flex-col gap-3">
              {downloadNotice && (
                <div className="px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-semibold text-emerald-900 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  <span>{downloadNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-on-surface-variant">
                  {language === "es" ? "Publicado por el Administrador" : "Verified by Admin Curator"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewResource(null);
                      setDownloadNotice(null);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                  >
                    {language === "es" ? "Cerrar" : "Close"}
                  </button>
                  {previewResource.externalUrl && previewResource.externalUrl !== "#" ? (
                    <a
                      href={previewResource.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                      {language === "es" ? "Abrir Documento Oficial" : "Open Official Standard"}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const summary = [
                          `TITLE (EN): ${previewResource.title}`,
                          `TÍTULO (ES): ${previewResource.titleSpa}`,
                          `ISSUING BODY: ${previewResource.issuingBody}`,
                          `EDITION: ${previewResource.yearOrVersion}`,
                          `CATEGORY: ${previewResource.category}`,
                          ``,
                          `--- ENGLISH SUMMARY ---`,
                          previewResource.description,
                          ``,
                          `--- RESUMEN EN ESPAÑOL ---`,
                          previewResource.descriptionSpa,
                        ].join("\n");
                        const blob = new Blob([summary], { type: "text/plain;charset=utf-8;" });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement("a");
                        link.href = url;
                        link.download = `${previewResource.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.txt`;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        URL.revokeObjectURL(url);
                        setDownloadNotice(
                          language === "es"
                            ? "Ficha de referencia descargada correctamente."
                            : "Reference standard sheet downloaded."
                        );
                      }}
                      className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">download</span>
                      {language === "es" ? "Descargar Ficha de Referencia" : "Download Reference Sheet"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Upload / Edit Resource Modal */}
      {isAddModalOpen && (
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
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveResource} className="p-6 flex flex-col gap-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Título en Inglés" : "Standard Title (English)"} *
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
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
                    value={formTitleSpa}
                    onChange={(e) => setFormTitleSpa(e.target.value)}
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
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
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
                    value={formIssuingBody}
                    onChange={(e) => setFormIssuingBody(e.target.value)}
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
                    value={formYearOrVersion}
                    onChange={(e) => setFormYearOrVersion(e.target.value)}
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
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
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
                    value={formFormat}
                    onChange={(e) => setFormFormat(e.target.value)}
                    placeholder="e.g. PDF (2.1 MB) or Web Standard"
                    className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant block mb-1">
                    {language === "es" ? "Ícono" : "Icon Name"}
                  </label>
                  <select
                    value={formIcon}
                    onChange={(e) => setFormIcon(e.target.value)}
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
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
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
                  value={formDescEng}
                  onChange={(e) => setFormDescEng(e.target.value)}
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
                  value={formDescSpa}
                  onChange={(e) => setFormDescSpa(e.target.value)}
                  placeholder="Disposiciones clave, normas éticas y requisitos para la práctica profesional..."
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl p-3 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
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

      {/* Confirm Delete Resource Modal */}
      {pendingDeleteResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-2xl bg-error/10 text-error border border-error/20">
                <span className="material-symbols-outlined text-[26px]">delete</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  {language === "es" ? "¿Eliminar norma / recurso?" : "Delete standard / resource?"}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {pendingDeleteResource.titleSpa || pendingDeleteResource.title}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20">
              <button
                type="button"
                onClick={() => setPendingDeleteResource(null)}
                className="px-4 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl cursor-pointer"
              >
                {language === "es" ? "Cancelar" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteResource) {
                    onDeleteResource(pendingDeleteResource.id);
                  }
                  setPendingDeleteResource(null);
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
