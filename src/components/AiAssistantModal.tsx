import React, { useState } from "react";
import { Term } from "../types";
import { recordBetaUsage } from "../lib/firebase";
import { requestAiSpeech, requestAiTranslation } from "../lib/authClient";
import type { AiTermBreakdown } from "../lib/authClient";

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTerm: (term: Omit<Term, "id">) => void;
}

const SAMPLE_TERMS = [
  { term: "Congested", domain: "Medical" as const },
  { term: "Shortness of breath", domain: "Medical" as const },
  { term: "Res ipsa loquitur", domain: "Legal" as const },
  { term: "Subpoena duces tecum", domain: "Legal" as const },
  { term: "Escrow account", domain: "Financial" as const },
  { term: "Yield curve", domain: "Financial" as const },
  { term: "Child Protective Services", domain: "Social" as const },
];

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  onAddTerm,
}) => {
  const [inputText, setInputText] = useState("");
  const [domain, setDomain] = useState<"Legal" | "Medical" | "Technical" | "Financial" | "Social" | "General">("Legal");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AiTermBreakdown | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleAnalyze = async (termToAnalyze?: string, domainToUse?: typeof domain) => {
    const query = (termToAnalyze !== undefined ? termToAnalyze : inputText).trim();
    if (!query) return;

    const selectedDomain = domainToUse || domain;
    if (termToAnalyze !== undefined) {
      setInputText(termToAnalyze);
    }
    if (domainToUse !== undefined) {
      setDomain(domainToUse);
    }

    setIsLoading(true);
    setError(null);
    setResult(null);
    setAddedSuccess(false);

    try {
      const data = await requestAiTranslation({
        text: query,
        domain: selectedDomain,
        sourceLang: "English",
        targetLang: "Spanish",
      });

      if (data.result) {
        setResult(data.result);
      } else {
        throw new Error("No analysis returned for the specified term.");
      }
      recordBetaUsage("ai");
    } catch (err: any) {
      setError(err.message || "Failed to analyze term");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayTts = async (textToSpeak: string) => {
    if (!textToSpeak) return;
    setIsPlayingAudio(true);
    try {
      const data = await requestAiSpeech({ text: textToSpeak, voiceName: "Kore" });
      if (data.audio) {
        const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
        await audio.play();
      } else {
        // Fallback to browser SpeechSynthesis
        const synth = window.speechSynthesis;
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = "en-US";
        synth.speak(utterance);
      }
    } catch {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      synth.speak(utterance);
    } finally {
      setIsPlayingAudio(false);
    }
  };

  const handleSaveToGlossary = () => {
    if (!result) return;
    onAddTerm({
      domain: domain === "General" ? "Legal" : domain,
      glossaryId:
        domain === "Legal"
          ? "federal-court-proceedings"
          : domain === "Financial"
          ? "wall-street-securities"
          : domain === "Medical"
          ? "cardiology-essentials"
          : "general-terminology",
      termEng: result.termEng || inputText,
      termSpa: result.termSpa || "",
      altSpa: result.altTranslations ? result.altTranslations.join(", ") : undefined,
      pos: result.partOfSpeech || "N.",
      definition: result.definition || "",
      contextSentenceEng: result.contextSentenceEng,
      contextSentenceSpa: result.contextSentenceSpa,
      culturalNotes: result.culturalNotes,
      warning: result.culturalNotes?.includes("cognate") || result.culturalNotes?.includes("Cuidado") ? result.culturalNotes : undefined,
      tags: result.regionalTags || [domain.toUpperCase()],
      isFavorite: true,
    });
    setAddedSuccess(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-surface-container-lowest w-full max-w-3xl rounded-3xl shadow-2xl border border-outline-variant/30 flex flex-col overflow-hidden my-auto max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary via-primary-container to-secondary text-white p-5 sm:p-6 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
              <span className="material-symbols-outlined text-[24px] text-white">auto_awesome</span>
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                AI Master Interpreter Assistant
                <span className="text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Live Engine
                </span>
              </h2>
              <p className="text-xs text-white/85 mt-0.5">
                Instant specialized domain analysis, court/clinical usage, cultural context &amp; audio
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            title="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Domain Selection Tabs */}
          <div>
            <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-2 block">
              Specialized Domain Filter
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "Legal", label: "Legal & Courtroom", icon: "gavel" },
                { id: "Medical", label: "Medical & Clinical", icon: "medical_services" },
                { id: "Financial", label: "Financial & Banking", icon: "account_balance" },
                { id: "Social", label: "Social & Welfare", icon: "diversity_3" },
                { id: "Technical", label: "Technical & Industrial", icon: "engineering" },
                { id: "General", label: "General & Administrative", icon: "translate" },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDomain(d.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    domain === d.id
                      ? "bg-primary text-white shadow-xs font-bold"
                      : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">{d.icon}</span>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Term Input Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Term, Idiom, or Clinical/Legal Phrase (EN / ES)
              </label>
              {inputText && (
                <button
                  onClick={() => setInputText("")}
                  className="text-xs text-primary hover:underline cursor-pointer"
                >
                  Clear text
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-4 text-on-surface-variant/60 text-[22px] pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAnalyze();
                  }
                }}
                placeholder="Type any specialized term (e.g. Subpoena duces tecum, Anaphylaxis, Escrow account)..."
                className="w-full bg-surface-container border border-outline-variant/40 rounded-2xl pl-12 pr-4 py-3.5 text-base font-medium text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-all shadow-2xs"
              />
            </div>
            <p role="note" className="mt-2 text-xs text-on-surface-variant">
              El texto se envía a Google Gemini para generar el análisis. No incluyas datos personales ni información confidencial; anonimiza el texto antes de enviarlo.
              {" "}
              Text is sent to Google Gemini for analysis. Do not include personal or confidential information; anonymize it before submitting.
            </p>
          </div>

          {/* Quick 1-Click Interpreter Samples */}
          <div>
            <div className="text-[10px] font-bold text-on-surface-variant/80 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">psychology</span>
              Quick 1-Click Reference Samples:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_TERMS.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAnalyze(s.term, s.domain)}
                  className="text-xs bg-surface-container/60 hover:bg-surface-container-high text-on-surface border border-outline-variant/30 px-2.5 py-1 rounded-lg transition-all hover:border-primary/40 cursor-pointer flex items-center gap-1"
                >
                  <span className="text-[10px] opacity-60">[{s.domain}]</span>
                  <span>{s.term}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Action Trigger Button */}
          <button
            onClick={() => handleAnalyze()}
            disabled={isLoading || !inputText.trim()}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold text-sm py-3.5 px-6 rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]"
          >
            {isLoading ? (
              <>
                <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                <span>Synthesizing Expert Interpreter Breakdown...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                <span>Generate Interpreter Breakdown</span>
              </>
            )}
          </button>

          {/* Friendly Error Container */}
          {error && (
            <div className="bg-error/10 border border-error/30 text-error p-4 rounded-2xl text-xs flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">warning</span>
              <div className="flex-1">
                <div className="font-bold text-sm mb-0.5">Interpreter Assistant Alert</div>
                <p className="leading-relaxed opacity-90">{error}</p>
                <p className="mt-2 text-[11px] opacity-75">
                  Try checking one of the quick 1-click sample terms above or searching for another term.
                </p>
              </div>
            </div>
          )}

          {/* Result Card */}
          {result && (
            <div className="bg-surface-container/40 rounded-2xl p-5 border border-outline-variant/30 flex flex-col gap-4 animate-in fade-in duration-300 shadow-2xs">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-on-surface tracking-tight">
                    {result.termEng}
                  </h3>
                  <div className="text-xl font-bold text-secondary mt-0.5">
                    {result.termSpa}
                  </div>
                  {result.altTranslations && result.altTranslations.length > 0 && (
                    <div className="text-xs text-on-surface-variant mt-1.5 font-medium">
                      <span className="font-semibold text-on-surface">Alternatives:</span>{" "}
                      {result.altTranslations.join(" • ")}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => handlePlayTts(result.termEng || inputText)}
                  disabled={isPlayingAudio}
                  className="p-3 bg-secondary/15 text-secondary hover:bg-secondary/25 rounded-2xl transition-all cursor-pointer shrink-0 border border-secondary/20 shadow-2xs"
                  title="Listen to pronunciation"
                >
                  <span className="material-symbols-outlined text-[24px]">
                    {isPlayingAudio ? "graphic_eq" : "volume_up"}
                  </span>
                </button>
              </div>

              <div className="h-[1px] bg-outline-variant/20" />

              {/* Definition */}
              <div>
                <p className="text-sm text-on-surface leading-relaxed font-medium">
                  {result.definition}
                </p>
              </div>

              {/* Bilingual In-Context Pair */}
              {result.contextSentenceEng && (
                <div className="bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/30 space-y-1.5">
                  <p className="text-xs text-on-surface italic font-serif">
                    "{result.contextSentenceEng}"
                  </p>
                  <p className="text-xs text-on-surface-variant font-serif">
                    "{result.contextSentenceSpa}"
                  </p>
                </div>
              )}

              {/* Cultural / False Cognate Warning */}
              {result.culturalNotes && (
                <div className="bg-amber-500/10 border border-amber-500/30 text-amber-900 p-3 rounded-xl text-xs flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] text-amber-800 shrink-0 mt-0.5">
                    warning
                  </span>
                  <div>
                    <span className="font-bold block text-amber-950 mb-0.5">
                      Interpreter Precaution &amp; Nuances:
                    </span>
                    <span className="leading-relaxed">{result.culturalNotes}</span>
                  </div>
                </div>
              )}

              {/* Footer Controls */}
              <div className="mt-1 pt-3 border-t border-outline-variant/20 flex items-center justify-end">
                <button
                  onClick={handleSaveToGlossary}
                  disabled={addedSuccess}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    addedSuccess
                      ? "bg-emerald-600 text-white"
                      : "bg-primary text-white hover:bg-primary/90 shadow-2xs"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {addedSuccess ? "check_circle" : "bookmark_add"}
                  </span>
                  {addedSuccess ? "Saved to Glossary!" : "Add to Glossary"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

