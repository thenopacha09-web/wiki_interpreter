import React, { useState, useEffect } from "react";
import { Term, DomainType } from "../types";

interface AddTermModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTerm: (term: Omit<Term, "id">) => void | Promise<void>;
  onUpdateTerm?: (term: Term) => void | Promise<void>;
  editingTerm?: Term | null;
  defaultDomain?: DomainType;
  defaultQuery?: string;
}

export const AddTermModal: React.FC<AddTermModalProps> = ({
  isOpen,
  onClose,
  onAddTerm,
  onUpdateTerm,
  editingTerm = null,
  defaultDomain = "Legal",
  defaultQuery = "",
}) => {
  const [termEng, setTermEng] = useState(defaultQuery);
  const [altEng, setAltEng] = useState("");
  const [termSpa, setTermSpa] = useState("");
  const [altSpa, setAltSpa] = useState("");
  const [pos, setPos] = useState("N.");
  const [domain, setDomain] = useState<DomainType>(defaultDomain);
  const [definition, setDefinition] = useState("");
  const [contextSentenceEng, setContextSentenceEng] = useState("");
  const [contextSentenceSpa, setContextSentenceSpa] = useState("");
  const [culturalNotes, setCulturalNotes] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSaveError(null);
    if (editingTerm) {
      setTermEng(editingTerm.termEng || "");
      setAltEng(editingTerm.altEng || "");
      setTermSpa(editingTerm.termSpa || "");
      setAltSpa(editingTerm.altSpa || "");
      setPos(editingTerm.pos || "N.");
      setDomain(editingTerm.domain || defaultDomain);
      setDefinition(editingTerm.definition || "");
      setContextSentenceEng(editingTerm.contextSentenceEng || "");
      setContextSentenceSpa(editingTerm.contextSentenceSpa || "");
      setCulturalNotes(editingTerm.culturalNotes || "");
      setTagsInput((editingTerm.tags || []).join(", "));
    } else {
      setTermEng(defaultQuery || "");
      setAltEng("");
      setTermSpa("");
      setAltSpa("");
      setPos("N.");
      setDomain(defaultDomain);
      setDefinition("");
      setContextSentenceEng("");
      setContextSentenceSpa("");
      setCulturalNotes("");
      setTagsInput("");
    }
  }, [isOpen, editingTerm, defaultDomain, defaultQuery]);

  if (!isOpen) return null;

  const getGlossaryIdForDomain = (dom: DomainType) => {
    switch (dom) {
      case "Legal": return "federal-court-proceedings";
      case "Medical": return "cardiology-essentials";
      case "Financial": return "wall-street-securities";
      case "Insurance": return "insurance-claims-adjusting";
      case "Emergency": return "emergency-911-dispatch";
      case "Law Enforcement": return "police-jail-intake";
      case "Aviation": return "aviation-flight-operations";
      case "Social": return "social-welfare-casework";
      case "Technical": return "telecom-industrial-patents";
      default: return "general-administrative-court";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termEng.trim() || !termSpa.trim() || isSaving) return;

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);

    setIsSaving(true);
    setSaveError(null);
    try {
      if (editingTerm && onUpdateTerm) {
        await onUpdateTerm({
          ...editingTerm,
          domain,
          glossaryId: editingTerm.glossaryId || getGlossaryIdForDomain(domain),
          termEng: termEng.trim(),
          altEng: altEng.trim() || undefined,
          termSpa: termSpa.trim(),
          altSpa: altSpa.trim() || undefined,
          pos: pos.trim() || "N.",
          definition: definition.trim(),
          contextSentenceEng: contextSentenceEng.trim() || undefined,
          contextSentenceSpa: contextSentenceSpa.trim() || undefined,
          culturalNotes: culturalNotes.trim() || undefined,
          tags: tags.length > 0 ? tags : [domain.toUpperCase()],
        });
      } else {
        await onAddTerm({
          domain,
          glossaryId: getGlossaryIdForDomain(domain),
          termEng: termEng.trim(),
          altEng: altEng.trim() || undefined,
          termSpa: termSpa.trim(),
          altSpa: altSpa.trim() || undefined,
          pos: pos.trim() || "N.",
          definition: definition.trim(),
          contextSentenceEng: contextSentenceEng.trim() || undefined,
          contextSentenceSpa: contextSentenceSpa.trim() || undefined,
          culturalNotes: culturalNotes.trim() || undefined,
          tags: tags.length > 0 ? tags : [domain.toUpperCase()],
          isFavorite: false,
        });
      }
      onClose();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Could not save this term to the server."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl border border-outline-variant/30 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-primary text-on-primary p-md flex items-center justify-between">
          <h2 className="font-headline-sm text-[18px] text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">
              {editingTerm ? "edit_note" : "add_circle"}
            </span>
            {editingTerm ? "Edit Term Entry" : "Add New Term Entry"}
          </h2>
          <button onClick={onClose} className="text-white/70 hover:text-white p-1 rounded-full cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-lg flex flex-col gap-md max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-md">
            <div>
              <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
                Domain
              </label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value as DomainType)}
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
              >
                <option value="Legal">Legal</option>
                <option value="Medical">Medical</option>
                <option value="Financial">Financial</option>
                <option value="Insurance">Insurance</option>
                <option value="Emergency">Emergency (911)</option>
                <option value="Law Enforcement">Police &amp; Corrections / Jail</option>
                <option value="Social">Social &amp; Welfare</option>
                <option value="Aviation">Flight &amp; Airport / Aviation</option>
                <option value="Technical">Technical</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
                Part of Speech (POS)
              </label>
              <input
                type="text"
                value={pos}
                onChange={(e) => setPos(e.target.value)}
                placeholder="N., N. PHRASE, VERB..."
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div>
              <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
                English Term *
              </label>
              <input
                type="text"
                required
                value={termEng}
                onChange={(e) => setTermEng(e.target.value)}
                placeholder="e.g. Exequatur proceedings"
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>

            <div>
              <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
                English Variants / Synonyms
              </label>
              <input
                type="text"
                value={altEng}
                onChange={(e) => setAltEng(e.target.value)}
                placeholder="e.g. DOB, Date of Birth"
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>
          </div>

          <div>
            <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
              Spanish Translation *
            </label>
            <input
              type="text"
              required
              value={termSpa}
              onChange={(e) => setTermSpa(e.target.value)}
              placeholder="e.g. Procedimiento de exequátur"
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
            />
          </div>

          <div>
            <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
              Alternative / Regional Translations (Optional)
            </label>
            <input
              type="text"
              value={altSpa}
              onChange={(e) => setAltSpa(e.target.value)}
              placeholder="e.g. Homologación de sentencia extranjera | Reconocimiento judicial"
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
            />
          </div>

          <div>
            <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
              Definition / Context
            </label>
            <textarea
              rows={2}
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
              placeholder="Legal or clinical definition..."
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-md">
            <div>
              <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
                Context Sentence (ENG)
              </label>
              <input
                type="text"
                value={contextSentenceEng}
                onChange={(e) => setContextSentenceEng(e.target.value)}
                placeholder="Sentence in English"
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 text-xs text-on-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
                Context Sentence (SPA)
              </label>
              <input
                type="text"
                value={contextSentenceSpa}
                onChange={(e) => setContextSentenceSpa(e.target.value)}
                placeholder="Oración en español"
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 text-xs text-on-surface focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
              Cultural / Regional Notes (Optional)
            </label>
            <input
              type="text"
              value={culturalNotes}
              onChange={(e) => setCulturalNotes(e.target.value)}
              placeholder="Usage nuances across regions or false cognates..."
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
            />
          </div>

          <div>
            <label className="font-label-caps text-[11px] text-on-surface-variant uppercase mb-1 block">
              Tags (Comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="US FEDERAL, CARDIOLOGY, REGIONAL MX..."
              className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
            />
          </div>

          {saveError && (
            <p role="alert" className="text-sm text-error">
              {saveError}
            </p>
          )}
          <div className="flex justify-end gap-md pt-md border-t border-outline-variant/20">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-md py-2 rounded-xl text-on-surface-variant hover:bg-surface-container font-label-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-md py-2 bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 rounded-xl font-label-sm font-semibold shadow-md cursor-pointer"
            >
              {isSaving ? "Saving..." : editingTerm ? "Update Term" : "Save Term"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
