import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './styles/index.css';
import { Announcer } from './a11y/announce';
import { ChristmasProvider } from './christmas/ChristmasProvider';
import { CloseLabels } from './i18n/CloseLabels';
import { GameConfigContext, type GameConfig } from './game/config';
import { LanguageProvider } from './i18n/LanguageProvider';
import { useKeyboardInset } from './layout/useKeyboardInset';
import type { Translations } from './i18n/types';
import { cssVariablesResolver, theme } from './theme';

type Props = {
  config: GameConfig;
  translations?: Translations;
  children: React.ReactNode;
};

/** The root of every game. */
export function GameProviders({ config, translations, children }: Props) {
  useKeyboardInset();
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      // Only until the player picks: Mantine's saved choice wins.
      defaultColorScheme="auto"
    >
      <GameConfigContext.Provider value={config}>
        <LanguageProvider
          game={config.id}
          translations={translations}
          languages={config.languages}
        >
          <ChristmasProvider game={config.id}>
            <CloseLabels>
              <Notifications position="bottom-center" />
              <Announcer />
              <main>{children}</main>
            </CloseLabels>
          </ChristmasProvider>
        </LanguageProvider>
      </GameConfigContext.Provider>
    </MantineProvider>
  );
}
