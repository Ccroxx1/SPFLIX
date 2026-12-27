import React, { createContext, useContext, useState, useEffect } from 'react';
import { ColorMode } from '../types';

interface ThemeContextType {
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const COLOR_MODES: {
  id: ColorMode;
  name: string;
  tagline: string;
  accentHex: string;
  bgHex: string;
  dotColor: string;
}[] = [
  {
    id: 'blue-black',
    name: 'Midnight Navy',
    tagline: 'SPflix+ Signature Cinematic Navy',
    accentHex: '#E6B83F',
    bgHex: '#101827',
    dotColor: 'bg-[#101827] border border-[#E6B83F]'
  },
  {
    id: 'black',
    name: 'OLED Dark',
    tagline: 'Deep Cinema Black & Gold',
    accentHex: '#E6B83F',
    bgHex: '#0A0F1A',
    dotColor: 'bg-[#0A0F1A] border border-white/50'
  },
  {
    id: 'white',
    name: 'Light',
    tagline: 'Crisp Daylight & Deep Blue',
    accentHex: '#243B63',
    bgHex: '#F4F6F9',
    dotColor: 'bg-white border border-slate-400 shadow-xs'
  }
];

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [colorMode, setColorModeState] = useState<ColorMode>(() => {
    try {
      const saved = localStorage.getItem('cinevault_color_mode') as ColorMode | null;
      if (saved && (saved === 'black' || saved === 'white' || saved === 'blue-black')) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'blue-black';
  });

  const setColorMode = (mode: ColorMode) => {
    try {
      localStorage.setItem('cinevault_color_mode', mode);
    } catch {
      // ignore
    }
    React.startTransition(() => {
      setColorModeState(mode);
    });
  };

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      const root = document.documentElement;
      root.setAttribute('data-theme', colorMode);

      // Sync classList for Tailwind / dark mode support
      root.classList.remove('theme-black', 'theme-white', 'theme-blue-black', 'dark', 'light');

      if (colorMode === 'white') {
        root.classList.add('light', 'theme-white');
      } else if (colorMode === 'blue-black') {
        root.classList.add('dark', 'theme-blue-black');
      } else {
        root.classList.add('dark', 'theme-black');
      }

      // Sync meta theme-color for mobile address bar
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        if (colorMode === 'white') {
          metaThemeColor.setAttribute('content', '#F4F6F9');
        } else if (colorMode === 'blue-black') {
          metaThemeColor.setAttribute('content', '#101827');
        } else {
          metaThemeColor.setAttribute('content', '#0A0F1A');
        }
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [colorMode]);

  return (
    <ThemeContext.Provider value={{ colorMode, setColorMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
