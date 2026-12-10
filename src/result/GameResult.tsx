import { forwardRef } from 'react';
import { Anchor, Badge, Card, Flex, Image, Text } from '@mantine/core';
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
 * The result in one card (flag if won, heading, score, answer, Wikipedia), then
 * Share, the countdown and the family's other games.
 */
export function AnswerCard({
  answer,
  gameStatus,
  guessCount,
  share,
  answerLabel,
  showFlag = true,
}: {
  answer: Answer;
  gameStatus: GameStatus;
  guessCount: number;
  share: React.ReactNode;
  /** What the answer is, if not 'Country:'. The game translates it. */
  answerLabel?: string;
  /** Show the country's flag on a win. Not for a game whose answer is not the country. */
  showFlag?: boolean;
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
          <Flex direction="column" gap={4} flex={1} miw={0} align="flex-start">
            <Flex w="100%" justify="space-between" align="baseline" gap="xs">
              <Text component="h2" fw={700} m={0}>
                {won ? t('You won!') : t('Game over')}
              </Text>
              <Text fw={700}>
                {guessCount}/{maxGuesses}
              </Text>
            </Flex>
            <Badge color={won ? 'green' : 'red'} variant="filled" maw="100%">
              {answerLabel ?? t('Country:')} {answer.label}
            </Badge>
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

      <MoreDailyGames />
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
