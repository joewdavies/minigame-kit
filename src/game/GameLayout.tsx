import { Flex, Text, useComputedColorScheme } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import clsx from 'clsx';
import Snowfall from 'react-snowfall';
import { useChristmas } from '../christmas/ChristmasProvider';
import { colours } from '../tokens';
import { AboutGame } from './AboutGame';

type Props = {
  header: React.ReactNode;
  /** For example "Guess today's country!" (already translated). */
  prompt: string;
  /** The prompt shows only until the game is over. */
  playing: boolean;
  /**
   * In this order: the result (when over), the clues, the picker (while
   * playing), the guess list.
   */
  children: React.ReactNode;
  /**
   * What the game is, a paragraph each (already translated): shown below the
   * first screen, which the game then has to itself, with links to the other
   * games. Without it, nothing is.
   */
  about?: string[];
};

/** The one screen of a game. */
export function GameLayout({
  header,
  prompt,
  playing,
  children,
  about,
}: Props) {
  const { christmas } = useChristmas();
  const reducedMotion = useReducedMotion();
  const colorScheme = useComputedColorScheme('light');

  return (
    <>
      <Flex
        align="center"
        direction="column"
        gap="var(--mgk-gap)"
        className={
          clsx(christmas && 'christmas-mode', about && 'mgk-first-screen') ||
          undefined
        }
      >
        {header}
        {playing && <Text size="sm">{prompt}</Text>}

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
      {about && <AboutGame text={about} />}
    </>
  );
}
