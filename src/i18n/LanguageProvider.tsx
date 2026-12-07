import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { kitStrings } from './strings';
import type { Language, Translations } from './types';

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  /** Keys are the English sentence; unknown keys are shown as they are. */
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

type Props = {
  /** Storage key prefix. */
  game: string;
  /** The game's own strings; they override the kit's. */
  translations?: Translations;
  children: React.ReactNode;
};

const isLanguage = (value: unknown): value is Language =>
  value === 'en' || value === 'es' || value === 'fr' || value === 'de';

export function LanguageProvider({ game, translations, children }: Props) {
  const key = `${game}-lang`;
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(key);
      if (isLanguage(stored)) return stored;

      const navLang = navigator.language.toLowerCase();
      if (navLang.startsWith('es')) return 'es';
      if (navLang.startsWith('fr')) return 'fr';
      if (navLang.startsWith('de')) return 'de';
    }
    return 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') localStorage.setItem(key, lang);
  };

  const dictionary = useMemo(
    () => ({ ...kitStrings[language], ...translations?.[language] }),
    [language, translations],
  );
  const t = (text: string) => dictionary[text] || text;

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
