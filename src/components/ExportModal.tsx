import React, { useState } from "react";
import { Term } from "../types";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  terms: Term[];
  domainName: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  terms,
  domainName,
}) => {
  const [format, setFormat] = useState<"csv" | "json" | "txt">("csv");
  const [downloaded, setDownloaded] = useState(false);

  if (!isOpen) return null;

  const handleExport = () => {
    let content = "";
    let mimeType = "text/plain";
    let extension = "txt";

    if (format === "csv") {
      mimeType = "text/csv;charset=utf-8;";
      extension = "csv";
      const headers = ["Term (ENG)", "Alt (ENG)", "Term (SPA)", "Alt (SPA)", "Domain", "POS", "Definition", "Tags", "Notes"];
      const rows = terms.map((t) => [
        `"${t.termEng.replace(/"/g, '""')}"`,
        `"${(t.altEng || "").replace(/"/g, '""')}"`,
        `"${t.termSpa.replace(/"/g, '""')}"`,
        `"${(t.altSpa || "").replace(/"/g, '""')}"`,
        `"${t.domain}"`,
        `"${t.pos}"`,
        `"${(t.definition || "").replace(/"/g, '""')}"`,
        `"${(t.tags || []).join("; ")}"`,
        `"${(t.culturalNotes || t.warning || "").replace(/"/g, '""')}"`,
      ]);
      content = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    } else if (format === "json") {
      mimeType = "application/json";
      extension = "json";
      content = JSON.stringify(terms, null, 2);
    } else {
      extension = "txt";
      content = terms
        .map(
          (t) =>
            `${t.termEng}${t.altEng ? ` (${t.altEng})` : ""} = ${t.termSpa}${t.altSpa ? ` | ${t.altSpa}` : ""} [${t.domain} • ${t.pos}]\n  Def: ${t.definition}\n`
        )
        .join("\n");
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${domainName.toLowerCase().replace(/\s+/g, "_")}_glossary.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloaded(true);
    setTimeout(() => {
      setDownloaded(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-md rounded-2xl shadow-2xl border border-outline-variant/30 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-primary text-on-primary p-md flex items-center justify-between">
          <h2 className="font-headline-sm text-[18px] text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">download</span>
            Export Glossary
          </h2>
          <button onClick={onClose} className="text-white/70 hover:text-white p-1 rounded-full">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-lg flex flex-col gap-md">
          <div>
            <span className="font-label-caps text-[11px] text-on-surface-variant uppercase block mb-1">
              Target Collection
            </span>
            <div className="font-headline-sm text-base font-semibold text-on-surface">
              {domainName} ({terms.length} terms)
            </div>
          </div>

          <div>
            <label className="font-label-caps text-[11px] text-on-surface-variant uppercase block mb-2">
              File Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFormat("csv")}
                className={`p-3 rounded-xl border text-center font-label-sm font-semibold transition-all ${
                  format === "csv"
                    ? "border-secondary bg-secondary-container text-on-secondary-container"
                    : "border-outline-variant/30 hover:bg-surface-container-low text-on-surface"
                }`}
              >
                CSV
              </button>
              <button
                type="button"
                onClick={() => setFormat("json")}
                className={`p-3 rounded-xl border text-center font-label-sm font-semibold transition-all ${
                  format === "json"
                    ? "border-secondary bg-secondary-container text-on-secondary-container"
                    : "border-outline-variant/30 hover:bg-surface-container-low text-on-surface"
                }`}
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => setFormat("txt")}
                className={`p-3 rounded-xl border text-center font-label-sm font-semibold transition-all ${
                  format === "txt"
                    ? "border-secondary bg-secondary-container text-on-secondary-container"
                    : "border-outline-variant/30 hover:bg-surface-container-low text-on-surface"
                }`}
              >
                TXT
              </button>
            </div>
          </div>

          <div className="pt-md flex justify-end gap-md">
            <button
              onClick={onClose}
              className="px-md py-2 text-on-surface-variant hover:bg-surface-container rounded-xl font-label-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              className="px-md py-2 bg-primary text-on-primary hover:bg-primary-container rounded-xl font-label-sm font-semibold flex items-center gap-2 shadow-md"
            >
              <span className="material-symbols-outlined text-[18px]">
                {downloaded ? "check" : "file_download"}
              </span>
              {downloaded ? "Downloaded!" : "Download File"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
