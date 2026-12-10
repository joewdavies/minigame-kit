import { Box, Text, useComputedColorScheme } from '@mantine/core';
import { glyphs } from '../glyphs';
import { DirectionArrow } from './DirectionArrow';
import { useLanguage } from '../i18n/LanguageProvider';
import { formatDistanceKm, type DirectionKey } from '../logic/geo';
import { BASE_CELL_STYLE, DIRECTION_GRID, GUESS_GRID } from './grid';

/** What one guess shows. The game decides how the numbers are worked out. */
export type GuessView = {
  /** Country name in the player's language. */
  name: string;
  distanceKm: number;
  /** 0 to 100. */
  proximity: number;
  direction: DirectionKey;
  correct: boolean;
};

/**
 * The distance, direction and proximity of one guess, or only its direction
 * when `directionOnly` is set.
 */
export function GuessRow({
  guess,
  directionOnly = false,
}: {
  guess: GuessView;
  directionOnly?: boolean;
}) {
  const colorScheme = useComputedColorScheme('light', {
    getInitialValueInEffect: false,
  });
  const { language } = useLanguage();
  const { name, distanceKm, proximity, direction, correct } = guess;

  const border =
    colorScheme === 'dark'
      ? 'var(--mantine-color-dark-4)'
      : 'var(--mantine-color-gray-2)';

  const cellStyle = {
    ...BASE_CELL_STYLE,
    border: `1px solid ${border}`,
    background: 'transparent',
    fontWeight: 600,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };
  const cell = correct ? 'guess-cell correct-cell' : 'guess-cell';

  return (
    <Box
      w="100%"
      className={correct ? 'guess-row correct-row' : 'guess-row'}
      style={{
        display: 'grid',
        gridTemplateColumns: directionOnly ? DIRECTION_GRID : GUESS_GRID,
        columnGap: 0,
        boxSizing: 'border-box',
        minWidth: 0,
      }}
    >
      <Box style={cellStyle} className={cell}>
        <Text size="sm" truncate>
          {name}
        </Text>
      </Box>

      {!directionOnly && (
        <Box style={cellStyle} className={cell}>
          <Text size="sm">{formatDistanceKm(distanceKm, language)}km</Text>
        </Box>
      )}

      <Box style={cellStyle} className={cell}>
        {correct ? (
          <Text size="sm">{glyphs.correct}</Text>
        ) : (
          <DirectionArrow direction={direction} />
        )}
      </Box>

      {!directionOnly && (
        <Box style={cellStyle} className={cell}>
          <Text size="sm">{Math.round(proximity)}%</Text>
        </Box>
      )}
    </Box>
  );
}
