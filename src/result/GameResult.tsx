import { forwardRef } from 'react';
import { Anchor, Card, Flex, Image, Text } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { IconBrandWikipedia } from '@tabler/icons-react';
import ConfettiExplosion from 'react-confetti-explosion';
import { useChristmas } from '../christmas/ChristmasProvider';
import { getFlagURL } from '../countries/flags';
import { MoreDailyGames } from '../games/MoreGames';
import { useGameConfig } from '../game/config';
import type { GameStatus } from '../game/status';
import { glyphs } from '../glyphs';
import { useLanguage } from '../i18n/LanguageProvider';
import { ShareButton } from '../share/ShareButton';
import { NextPuzzleCountdown } from './NextPuzzleCountdown';

type Answer = {
  /** ISO 3166-1 alpha-2, for the flag. */
  code: string;
  /** English name, for the Wikipedia link. */
  name: string;
  /** Name in the player's language. */
  label: string;
};

/**
 * The result in one card (flag if won, result and score, the answer as the
 * headline, Wikipedia), then Share, the countdown and the family's other games.
 */
export function AnswerCard({
  answer,
  gameStatus,
  guessCount,
  share,
  detail,
  showFlag = true,
  moreGames = true,
}: {
  answer: Answer;
  gameStatus: GameStatus;
  guessCount: number;
  share: React.ReactNode;
  /** A quiet line under the answer, already translated. */
  detail?: React.ReactNode;
  /** Show the country's flag on a win. Not for a game whose answer is not the country. */
  showFlag?: boolean;
  /** Turn off to place `MoreDailyGames` elsewhere on the result page. */
  moreGames?: boolean;
}) {
  const { t } = useLanguage();
  const { maxGuesses } = useGameConfig();
  const wikiUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(answer.name)}`;
  const won = gameStatus === 'won';

  return (
    <Flex direction="column" gap="var(--mgk-gap)" align="stretch" w="100%">
      <Card withBorder shadow="xs" p="sm" ta="left">
        <Flex gap="sm" align="center">
          {won && showFlag && (
            <Image
              src={getFlagURL(answer.code)}
              alt={`${answer.label} flag`}
              radius="sm"
              w={72}
              style={{
                // Mantine's image has `flex: 0`, which would flatten it here.
                flex: 'none',
                boxShadow: '0 2px 6px var(--mgk-flag-shadow)',
              }}
            />
          )}
          <Flex direction="column" gap={2} flex={1} miw={0} align="flex-start">
            <Flex w="100%" justify="space-between" align="baseline" gap="xs">
              <Text
                component="h2"
                size="sm"
                fw={700}
                m={0}
                c={won ? 'var(--mgk-success-text)' : 'dimmed'}
              >
                {won ? t('You won!') : t('Game over')}
              </Text>
              <Text size="sm" fw={700}>
                {guessCount}/{maxGuesses}
              </Text>
            </Flex>
            <Text
              size="xl"
              fw={700}
              lh={1.25}
              maw="100%"
              style={{ overflowWrap: 'anywhere' }}
            >
              {answer.label}
            </Text>
            {detail && (
              <Text size="sm" c="dimmed">
                {detail}
              </Text>
            )}
            <Anchor
              href={wikiUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
              // A link in a line of its own needs no underline to be found.
              underline="hover"
            >
              <IconBrandWikipedia
                size={15}
                aria-hidden
                style={{ verticalAlign: 'text-bottom' }}
              />{' '}
              {t('Wikipedia page')}
            </Anchor>
          </Flex>
        </Flex>
      </Card>

      {share}

      <NextPuzzleCountdown />

      {moreGames && <MoreDailyGames />}
    </Flex>
  );
}

type SectionProps = {
  gameStatus: GameStatus;
  /** The answer card, then the game's reveal (a globe, a map). */
  children: React.ReactNode;
};

/** The game-over section: celebration and content. */
export const GameResultSection = forwardRef<HTMLElement, SectionProps>(
  function GameResultSection({ gameStatus, children }, ref) {
    const { t } = useLanguage();
    const { christmas } = useChristmas();
    const reducedMotion = useReducedMotion();

    return (
      <section
        ref={ref}
        style={{
          width: '100%',
          // Scrolled to, the result sits just under the header.
          scrollMarginTop: 'calc(var(--mgk-header-height) + var(--mgk-gap))',
          position: 'relative',
        }}
        aria-label={t('Game result')}
      >
        {gameStatus === 'won' &&
          !reducedMotion &&
          (christmas ? (
            <div className="christmas-celebration" aria-hidden="true">
              {Array.from({ length: 7 }, (_, index) => (
                <span key={index}>{glyphs.snowflake}</span>
              ))}
            </div>
          ) : (
            <ConfettiExplosion />
          ))}
        {children}
      </section>
    );
  },
);

export { ShareButton };
