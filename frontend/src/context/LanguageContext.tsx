import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  EN_TRANSLATIONS,
  TA_TRANSLATIONS,
  translateDynamicContent,
  type Language
} from '../i18n/translations';

const STORAGE_KEY = 'rs10x_lang';

interface LanguageContextValue {
  language: Language;
  locale: string;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  tc: (text: string | null | undefined) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ta' || saved === 'en') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = language === 'ta' ? 'ta-IN' : 'en';
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'ta' : 'en'));
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const dict = language === 'ta' ? TA_TRANSLATIONS : EN_TRANSLATIONS;
      let template = dict[key] ?? EN_TRANSLATIONS[key] ?? key;
      if (params) {
        for (const [paramKey, paramValue] of Object.entries(params)) {
          template = template.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
        }
      }
      return template;
    },
    [language]
  );

  const tc = useCallback(
    (text: string | null | undefined) => translateDynamicContent(text, language),
    [language]
  );

  const locale = language === 'ta' ? 'ta-IN' : 'en-IN';

  return (
    <LanguageContext.Provider
      value={{ language, locale, setLanguage, toggleLanguage, t, tc }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
