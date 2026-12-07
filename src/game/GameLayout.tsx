import { Flex, Text, useComputedColorScheme } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import Snowfall from 'react-snowfall';
import { useChristmas } from '../christmas/ChristmasProvider';
import { useLanguage } from '../i18n/LanguageProvider';
import { colours } from '../tokens';

type Props = {
  header: React.ReactNode;
  /** For example "Guess today's country!" (already translated). */
  prompt: string;
  /**
   * In this order: the result (when over), the clues, the picker (while
   * playing), the guess list.
   */
  children: React.ReactNode;
};

/** The one screen of a game. */
export function GameLayout({ header, prompt, children }: Props) {
  const { t } = useLanguage();
  const { christmas } = useChristmas();
  const reducedMotion = useReducedMotion();
  const colorScheme = useComputedColorScheme('light');

  return (
    <Flex
      align="center"
      direction="column"
      gap={10}
      className={christmas ? 'christmas-mode' : undefined}
    >
      {header}
      <Text>{prompt}</Text>
      <Text size="xs" c="dimmed">
        {t('New puzzle at local midnight')}
      </Text>
      {christmas && (
        <Text size="sm" className="christmas-greeting">
          {t('Happy holidays!')}
        </Text>
      )}

      {children}

      {christmas && !reducedMotion && (
        <div className="christmas-snow" aria-hidden="true">
          <Snowfall
            snowflakeCount={45}
            color={
              colorScheme === 'dark' ? colours.snowDark : colours.snowLight
            }
            radius={[0.5, 2]}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
            }}
          />
        </div>
      )}
    </Flex>
  );
}
