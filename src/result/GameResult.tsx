import { forwardRef } from 'react';
import { Badge, Button, Flex, Image, Text, Tooltip } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { IconBrandWikipedia } from '@tabler/icons-react';
import ConfettiExplosion from 'react-confetti-explosion';
import { useChristmas } from '../christmas/ChristmasProvider';
import { getFlagURL } from '../countries/flags';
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

/** The answer: flag if won, name, Wikipedia and share. */
export function AnswerCard({
  answer,
  gameStatus,
  share,
}: {
  answer: Answer;
  gameStatus: GameStatus;
  share: React.ReactNode;
}) {
  const { t } = useLanguage();
  const wikiUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(answer.name)}`;

  return (
    <Flex direction="column" gap={8} align="center">
      {gameStatus === 'won' && (
        <Image
          src={getFlagURL(answer.code)}
          alt={`${answer.label} flag`}
          radius="sm"
          style={{
            boxShadow: '0 2px 6px var(--mgk-flag-shadow)',
            width: '120px',
          }}
        />
      )}

      <Badge color={gameStatus === 'won' ? 'green' : 'red'} variant="filled">
        {t('Country:')} {answer.label}
      </Badge>

      <Tooltip label={t('Read more on Wikipedia')} withArrow>
        <Button
          component="a"
          href={wikiUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="light"
        >
          {t('Wikipedia page')}{' '}
          <IconBrandWikipedia size={17} style={{ marginLeft: 4 }} />
        </Button>
      </Tooltip>

      <Flex direction="column" align="center" gap={6}>
        {share}
      </Flex>

      <NextPuzzleCountdown />
    </Flex>
  );
}

type SectionProps = {
  gameStatus: GameStatus;
  /** The answer card, then the game's reveal (a globe, a map). */
  children: React.ReactNode;
};

/** The game-over section: heading, celebration and content. */
export const GameResultSection = forwardRef<HTMLElement, SectionProps>(
  function GameResultSection({ gameStatus, children }, ref) {
    const { t } = useLanguage();
    const { christmas } = useChristmas();
    const reducedMotion = useReducedMotion();

    return (
      <section
        ref={ref}
        style={{ width: '100%', scrollMarginTop: '1rem', position: 'relative' }}
        aria-label={t('Game result')}
      >
        <Text component="h2" fw={700}>
          {gameStatus === 'won' ? t('You won!') : t('Game over')}
        </Text>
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
