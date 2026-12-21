import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { kitStrings } from './strings';
import type { Language, Translations } from './types';

type LanguageContextType = {
  language: Language;
  /** The languages on offer. */
  languages: readonly Language[];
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
  /** The languages on offer; default all. With one, it is always used. */
  languages?: readonly Language[];
  children: React.ReactNode;
};

const isLanguage = (value: unknown): value is Language =>
  value === 'en' || value === 'es' || value === 'fr' || value === 'de';

const ALL: readonly Language[] = ['en', 'es', 'fr', 'de'];

export function LanguageProvider({
  game,
  translations,
  languages = ALL,
  children,
}: Props) {
  const key = `${game}-lang`;
  const offered = (l: Language) => languages.includes(l);
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(key);
      if (isLanguage(stored) && offered(stored)) return stored;

      const navLang = navigator.language.toLowerCase();
      for (const l of ['es', 'fr', 'de'] as const)
        if (navLang.startsWith(l) && offered(l)) return l;
    }
    return offered('en') ? 'en' : (languages[0] ?? 'en');
  });

  const setLanguage = (lang: Language) => {
    if (!offered(lang)) return;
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
    <LanguageContext.Provider value={{ language, languages, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
