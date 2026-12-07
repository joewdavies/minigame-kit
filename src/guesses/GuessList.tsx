import { useState } from 'react';
import {
  Box,
  Collapse,
  Flex,
  Text,
  UnstyledButton,
  useComputedColorScheme,
} from '@mantine/core';
import { announce } from '../a11y/announce';
import type { GameStatus } from '../game/status';
import { useLanguage } from '../i18n/LanguageProvider';
import { formatDistanceKm } from '../logic/geo';
import { directionName } from './DirectionArrow';
import { BASE_CELL_STYLE, GUESS_GRID } from './grid';
import { GuessRow, type GuessView } from './GuessRow';
import { ProximityRevealBar } from './ProximityRevealBar';

export type GuessSlot = GuessView & {
  /** What the reveal blocks fill to, if not `proximity`. */
  revealProximity?: number;
};

type Props = {
  /** One entry per allowed guess; null while unused. */
  slots: (GuessSlot | null)[];
  guessCount: number;
  gameStatus: GameStatus;
  endRevealDone?: boolean;
  onFinalRevealDone?: () => void;
  /** Shown when a row is opened. Without it, rows do not open. */
  renderDetails?: (index: number) => React.ReactNode;
};

export function GuessList({
  slots,
  guessCount,
  gameStatus,
  endRevealDone,
  onFinalRevealDone,
  renderDetails,
}: Props) {
  const { t } = useLanguage();

  return (
    <Flex direction="column" gap={6} w="100%">
      {slots.some(Boolean) && (
        <Box
          className="header-row"
          w="100%"
          style={{
            display: 'grid',
            gridTemplateColumns: GUESS_GRID,
            columnGap: 6,
          }}
        >
          <HeaderCell>{t('Guess (noun)')}</HeaderCell>
          <HeaderCell>{t('Distance')}</HeaderCell>
          <HeaderCell>{t('Direction')}</HeaderCell>
          <HeaderCell>{t('Proximity')}</HeaderCell>
        </Box>
      )}

      {slots.map((slot, index) => {
        const isFinalGuess =
          index === guessCount - 1 && gameStatus !== 'playing';

        // Once the result is up, unused rows go.
        if (gameStatus !== 'playing' && endRevealDone && index >= guessCount) {
          return null;
        }

        return (
          <GuessItem
            key={index}
            slot={slot}
            isNew={index === guessCount - 1}
            endRevealDone={endRevealDone}
            onRevealDone={isFinalGuess ? onFinalRevealDone : undefined}
            details={renderDetails ? () => renderDetails(index) : undefined}
          />
        );
      })}
    </Flex>
  );
}

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <Box className="header-cell" style={{ ...BASE_CELL_STYLE, opacity: 0.9 }}>
      <Text size="xs">{children}</Text>
    </Box>
  );
}

function GuessItem({
  slot,
  isNew,
  endRevealDone,
  onRevealDone,
  details,
}: {
  slot: GuessSlot | null;
  isNew: boolean;
  endRevealDone?: boolean;
  onRevealDone?: () => void;
  details?: () => React.ReactNode;
}) {
  const colorScheme = useComputedColorScheme('light', {
    getInitialValueInEffect: false,
  });
  const [revealed, setRevealed] = useState(true);
  const [wasNew, setWasNew] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const { t, language } = useLanguage();

  const describe = (guess: GuessSlot) => {
    const proximity = `${Math.round(guess.proximity)}%`;
    if (guess.correct) return `${guess.name}, ${proximity}.`;
    const distance = `${formatDistanceKm(guess.distanceKm, language)} km`;
    const direction = t(directionName(guess.direction) ?? 'unknown direction');
    return `${guess.name}, ${distance}, ${direction}, ${proximity}.`;
  };

  // Hide a new guess during this render, not after it: an effect would let the
  // finished row show for a frame before its reveal.
  if (isNew !== wasNew) {
    setWasNew(isNew);
    if (isNew && !endRevealDone) setRevealed(false);
  }

  const bg =
    colorScheme === 'dark'
      ? 'var(--mantine-color-dark-5)'
      : 'var(--mantine-color-gray-1)';

  if (!slot) {
    return (
      <div
        className="guess-item empty-guess"
        style={{
          width: '100%',
          height: 32,
          background: bg,
          borderRadius: 4,
        }}
      />
    );
  }

  if (!revealed) {
    return (
      <ProximityRevealBar
        proximity={slot.revealProximity ?? slot.proximity}
        onDone={() => {
          setRevealed(true);
          // The row only shows what happened, so say it too.
          announce(describe(slot));
          onRevealDone?.();
        }}
      />
    );
  }

  if (!details) {
    return (
      <Box className="guess-item">
        <GuessRow guess={slot} />
      </Box>
    );
  }

  return (
    <Box className="guess-item">
      <UnstyledButton
        w="100%"
        onClick={() => setIsExpanded((v) => !v)}
        style={{ cursor: 'pointer', display: 'block' }}
      >
        <GuessRow guess={slot} />
      </UnstyledButton>

      <Collapse in={isExpanded}>
        <Box
          mt={4}
          p="xs"
          style={{
            background: bg,
            borderRadius: 4,
            border: `1px solid ${colorScheme === 'dark' ? 'var(--mantine-color-dark-4)' : 'var(--mantine-color-gray-2)'}`,
          }}
        >
          {details()}
        </Box>
      </Collapse>
    </Box>
  );
}
