import { createContext, useContext, useEffect, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useLanguage } from '../i18n/LanguageProvider';

/** 1 December to 6 January. */
export function isChristmas(now = new Date()): boolean {
  return (
    now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6)
  );
}

type ChristmasContextValue = {
  inSeason: boolean;
  christmas: boolean;
  setDecorations: (enabled: boolean) => void;
};

const ChristmasContext = createContext<ChristmasContextValue | undefined>(
  undefined,
);

export function ChristmasProvider({
  game,
  children,
}: {
  game: string;
  children: React.ReactNode;
}) {
  const storageKey = `${game}:christmas-decorations`;
  const { t } = useLanguage();
  const [initial] = useState(() => {
    try {
      return {
        enabled: localStorage.getItem(storageKey) !== 'off',
        error: false,
      };
    } catch (error) {
      console.error('Could not read Christmas decorations preference', error);
      return { enabled: false, error: true };
    }
  });
  const [enabled, setEnabled] = useState(initial.enabled);
  const inSeason = isChristmas();

  useEffect(() => {
    if (initial.error)
      notifications.show({
        color: 'red',
        message: t('Could not read Christmas decoration settings.'),
      });
    // The initial read error only needs to be reported once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== localStorage) return;
      if (event.key === storageKey || event.key === null) {
        setEnabled(event.key === null || event.newValue !== 'off');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey]);

  const setDecorations = (next: boolean) => {
    try {
      localStorage.setItem(storageKey, next ? 'on' : 'off');
      setEnabled(next);
    } catch (error) {
      console.error('Could not save Christmas decorations preference', error);
      notifications.show({
        color: 'red',
        message: t('Could not save Christmas decoration settings.'),
      });
    }
  };

  return (
    <ChristmasContext.Provider
      value={{ inSeason, christmas: inSeason && enabled, setDecorations }}
    >
      {children}
    </ChristmasContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChristmas() {
  const context = useContext(ChristmasContext);
  if (!context)
    throw new Error('useChristmas must be used within a ChristmasProvider');
  return context;
}
