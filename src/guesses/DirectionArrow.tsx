import {
  IconArrowDown,
  IconArrowDownLeft,
  IconArrowDownRight,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconArrowUpLeft,
  IconArrowUpRight,
  IconCompass,
} from '@tabler/icons-react';
import { useLanguage } from '../i18n/LanguageProvider';
import type { DirectionKey } from '../logic/geo';

// Eight arrows. The in-between points use the same one as the share text does.
const NORTH = ['north', IconArrowUp] as const;
const NORTH_EAST = ['north-east', IconArrowUpRight] as const;
const EAST = ['east', IconArrowRight] as const;
const SOUTH_EAST = ['south-east', IconArrowDownRight] as const;
const SOUTH = ['south', IconArrowDown] as const;
const SOUTH_WEST = ['south-west', IconArrowDownLeft] as const;
const WEST = ['west', IconArrowLeft] as const;
const NORTH_WEST = ['north-west', IconArrowUpLeft] as const;

const ARROWS = {
  N: NORTH,
  NE: NORTH_EAST,
  E: EAST,
  SE: SOUTH_EAST,
  S: SOUTH,
  SW: SOUTH_WEST,
  W: WEST,
  NW: NORTH_WEST,
  NNE: NORTH,
  ENE: EAST,
  ESE: SOUTH_EAST,
  SSE: SOUTH,
  SSW: SOUTH,
  WSW: WEST,
  WNW: WEST,
  NNW: NORTH,
} satisfies Record<DirectionKey, readonly [string, unknown]>;

/** The English name of a direction, which is also its translation key. */
export const directionName = (direction: DirectionKey): string | undefined =>
  ARROWS[direction]?.[0];

export function DirectionArrow({
  direction,
  inline,
}: {
  direction: DirectionKey;
  /** Sits in a line of text. */
  inline?: boolean;
}) {
  const { t } = useLanguage();
  const [name, Icon] = ARROWS[direction] ?? ['unknown direction', IconCompass];
  return (
    <Icon
      size={18}
      role="img"
      aria-label={t(name)}
      className="mgk-direction"
      style={{ verticalAlign: inline ? 'text-bottom' : 'middle' }}
    />
  );
}
