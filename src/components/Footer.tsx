import React from "react";

interface FooterProps {
  onToggleQuickGlossaries: () => void;
  langPair: "ENG ⇄ ESP" | "ESP ⇄ ENG";
  setLangPair: (pair: "ENG ⇄ ESP" | "ESP ⇄ ENG") => void;
}

export const Footer: React.FC<FooterProps> = ({
  onToggleQuickGlossaries,
  langPair,
  setLangPair,
}) => {
  return (
    <footer className="fixed bottom-0 left-[280px] right-0 h-10 bg-surface-container-highest border-t border-outline-variant/30 z-40 flex items-center px-lg justify-between text-label-sm font-label-sm text-on-surface-variant select-none">
      <div className="flex items-center gap-lg">
        <span className="flex items-center gap-xs">
          <span className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse"></span>
          System Online
        </span>
        <div className="h-4 w-[1px] bg-outline-variant"></div>
        <button
          onClick={onToggleQuickGlossaries}
          className="hover:text-primary transition-colors flex items-center gap-1.5 cursor-pointer font-medium"
          title="Quick Glossary"
        >
          <span className="material-symbols-outlined text-[16px] text-secondary">bookmarks</span>
          <span>Quick Glossary</span>
        </button>
        <button
          onClick={() => setLangPair(langPair === "ENG ⇄ ESP" ? "ESP ⇄ ENG" : "ENG ⇄ ESP")}
          className="hover:text-primary transition-colors flex items-center gap-xs cursor-pointer font-medium"
        >
          <span className="material-symbols-outlined text-[16px]">language</span>
          {langPair}
        </button>
      </div>

      <div className="flex gap-md items-center">
        <span>Interpreter Mode: High Performance</span>
        <span className="text-outline">v4.2.1</span>
      </div>
    </footer>
  );
};
