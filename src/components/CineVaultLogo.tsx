import React from 'react';

interface CineVaultLogoProps {
  variant?: 'full' | 'header' | 'footer' | 'icon' | 'badge';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showTagline?: boolean;
  tone?: 'auto' | 'light' | 'dark';
}

/**
 * Standalone SP+ monogram emblem for SPflix+.
 * Component name retained as CineVaultEmblem for import compatibility.
 */
export const CineVaultEmblem: React.FC<{ size?: number; className?: string }> = ({ size = 40, className = '' }) => (
  <img
    src="/favicon.svg"
    width={size}
    height={size}
    alt="SPflix+"
    className={`shrink-0 rounded-xl ${className}`}
  />
);

// Kept for compatibility with existing imports.
export const CineVaultBrowseIcon: React.FC<{ size?: number; className?: string }> = () => null;

/**
 * Official SPflix+ wordmark logo.
 * "SP" bold & distinctive, "flix" clean modern lowercase, "+" in Cinematic Gold (#E6B83F).
 * Supports automatic theme-aware contrast (light & dark variations).
 */
export const CineVaultLogo: React.FC<CineVaultLogoProps> = ({
  variant = 'header',
  size = 'md',
  className = '',
  showTagline = false,
  tone = 'auto'
}) => {
  const emblemSizes = { sm: 28, md: 36, lg: 44, xl: 56 };
  const emblemSize = emblemSizes[size];

  const wordmarkScale = {
    sm: 'text-base sm:text-lg',
    md: 'text-xl sm:text-2xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-3xl sm:text-4xl'
  }[size];

  if (variant === 'icon') {
    return <CineVaultEmblem size={emblemSize} className={className} />;
  }

  const spColorClass =
    tone === 'light'
      ? 'text-[#101827]'
      : tone === 'dark'
        ? 'text-white'
        : 'spflix-wordmark-primary text-white';

  const flixColorClass =
    tone === 'light'
      ? 'text-[#243B63]'
      : tone === 'dark'
        ? 'text-[#D6DEE8]'
        : 'spflix-wordmark-secondary text-[#D6DEE8]';

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-2.5 select-none ${className}`}>
      {variant === 'badge' && (
        <img
          src="/favicon.svg"
          width={emblemSize}
          height={emblemSize}
          alt="SP+"
          className="shrink-0 rounded-xl shadow-sm"
        />
      )}
      <div className="flex flex-col justify-center leading-none">
        <span
          className={`inline-flex items-baseline font-display leading-none tracking-[-0.03em] ${wordmarkScale}`}
          aria-label="SPflix+"
        >
          <span className={`font-black tracking-[-0.04em] ${spColorClass}`}>SP</span>
          <span className={`font-medium tracking-[-0.02em] ${flixColorClass}`}>flix</span>
          <span
            className="font-extrabold text-[#E6B83F] ml-[1px] -translate-y-[0.06em] inline-block"
            aria-hidden="true"
          >
            +
          </span>
        </span>
        {showTagline && (
          <span className="spflix-tagline text-[10px] sm:text-[11px] font-medium tracking-[0.08em] text-[#9AA6B5] mt-1 hidden sm:block">
            Every story has a place.
          </span>
        )}
      </div>
    </div>
  );
};
