import React from 'react';

interface CineBotLauncherProps {
  onOpen: () => void;
  isOpen: boolean;
}

/**
 * Floating launcher for Ask SP+ (SPflix+ movie & TV discovery assistant).
 * Exported as CineBotLauncher for import compatibility.
 */
export const CineBotLauncher: React.FC<CineBotLauncherProps> = ({ onOpen, isOpen }) => {
  if (isOpen) return null;

  return (
    <aside
      aria-label="Ask SP+ launcher"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 animate-in fade-in slide-in-from-bottom-3 duration-300"
    >
      <button
        id="cinebot-launcher-button"
        type="button"
        onClick={onOpen}
        aria-label="Open Ask SP+"
        title="Ask SP+ (C)"
        className="group flex items-center justify-center w-12 h-12 rounded-full bg-[#182334] border border-[#243B63] hover:border-[#E6B83F]/70 hover:bg-[#222F42] shadow-[0_8px_24px_rgba(4,8,16,0.55)] transition-all duration-150 cursor-pointer select-none"
      >
        <span className="font-display font-black text-[13px] tracking-tight text-white leading-none">
          SP<span className="text-[#E6B83F] font-extrabold">+</span>
        </span>
      </button>
    </aside>
  );
};
