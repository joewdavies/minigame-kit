import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './styles/index.css';
import { Announcer } from './a11y/announce';
import { ChristmasProvider } from './christmas/ChristmasProvider';
import { GameConfigContext, type GameConfig } from './game/config';
import { LanguageProvider } from './i18n/LanguageProvider';
import { useKeyboardInset } from './layout/useKeyboardInset';
import type { Translations } from './i18n/types';

type Props = {
  config: GameConfig;
  translations?: Translations;
  children: React.ReactNode;
};

/** The root of every game. */
export function GameProviders({ config, translations, children }: Props) {
  useKeyboardInset();
  return (
    <MantineProvider>
      <GameConfigContext.Provider value={config}>
        <LanguageProvider game={config.id} translations={translations}>
          <ChristmasProvider game={config.id}>
            <Notifications position="bottom-center" />
            <Announcer />
            <main>{children}</main>
          </ChristmasProvider>
        </LanguageProvider>
      </GameConfigContext.Provider>
    </MantineProvider>
  );
}
