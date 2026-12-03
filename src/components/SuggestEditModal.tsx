import React, { useState } from "react";
import { Term, AppLanguage, User } from "../types";

interface SuggestEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  term: Term | null;
  language: AppLanguage;
  currentUser?: User;
  onSubmitSuggestion: (
    term: Term,
    proposedAlt: string,
    note: string,
    regionalTag?: string
  ) => void;
}

export const SuggestEditModal: React.FC<SuggestEditModalProps> = ({
  isOpen,
  onClose,
  term,
  language,
  currentUser,
  onSubmitSuggestion,
}) => {
  const [proposedAlt, setProposedAlt] = useState("");
  const [note, setNote] = useState("");
  const [regionalTag, setRegionalTag] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen || !term) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposedAlt.trim() && !note.trim()) return;

    onSubmitSuggestion(term, proposedAlt.trim(), note.trim(), regionalTag.trim() || undefined);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-3xl shadow-2xl border border-outline-variant/30 overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-secondary text-on-secondary p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-white/10 rounded-xl">
              <span className="material-symbols-outlined text-[20px]">rate_review</span>
            </span>
            <div>
              <h2 className="font-bold text-base text-white">
                {language === "es" ? "Sugerir Corrección / Alternativa" : "Suggest Term Revision / Alternative"}
              </h2>
              <p className="text-xs text-white/80">
                {language === "es"
                  ? "Esta sugerencia abrirá un ticket oficial para revisión editorial del comité administrador."
                  : "This submission will create an editorial ticket for administrative curator review."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Current Term Reference Box */}
        <div className="p-5 bg-surface-container-low border-b border-outline-variant/20">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
              {term.domain}
            </span>
            <span className="text-xs font-mono font-bold text-on-surface-variant">
              {term.pos}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm sm:text-base text-on-surface">
              {term.termEng}
            </span>
            <span className="text-secondary font-bold text-xs sm:text-sm">
              → {term.termSpa}
            </span>
          </div>
          <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">
            {term.definition}
          </p>
        </div>

        {/* Suggestion Form */}
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <div>
            <label className="text-xs font-bold text-on-surface-variant block mb-1">
              {language === "es" ? "Traducción Alternativa Propuesta" : "Proposed Alternative Spanish Translation"} *
            </label>
            <input
              type="text"
              required
              value={proposedAlt}
              onChange={(e) => setProposedAlt(e.target.value)}
              placeholder={language === "es" ? "p. ej. Auto de procesamiento / Instrucción" : "e.g. Alternate Spanish rendering..."}
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary font-medium"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Variante Regional / Dialecto (Opcional)" : "Regional / Dialect Tag (Optional)"}
              </label>
              <input
                type="text"
                value={regionalTag}
                onChange={(e) => setRegionalTag(e.target.value)}
                placeholder="e.g. MX, PR, CO, Federal..."
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary font-medium"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Intérprete Solicitante" : "Submitting Interpreter"}
              </label>
              <input
                type="text"
                disabled
                value={currentUser?.name || "Certified Interpreter"}
                className="w-full bg-surface-container/50 border border-outline-variant/20 rounded-xl px-3 py-2 text-xs text-on-surface-variant font-medium cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-on-surface-variant block mb-1">
              {language === "es" ? "Justificación Lingüística / Contexto de Uso" : "Linguistic Justification / Context Reason"} *
            </label>
            <textarea
              rows={3}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                language === "es"
                  ? "Explique por qué se sugiere esta variante o en qué contexto jurisdiccional/clínico aplica..."
                  : "Explain why this variation is needed or in which jurisdiction/clinical setting it is preferred..."
              }
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl p-3 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary resize-none font-medium"
            />
          </div>

          {isSuccess && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              {language === "es"
                ? "¡Ticket de revisión editorial creado con éxito! El administrador responderá a su consulta."
                : "Editorial ticket created successfully! The admin curator will review and respond."}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
            >
              {language === "es" ? "Cancelar" : "Cancel"}
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-secondary text-on-secondary rounded-xl text-xs font-bold hover:bg-primary transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
              {language === "es" ? "Enviar Propuesta al Administrador" : "Submit Revision to Curator"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
