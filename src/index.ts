// The public surface of the kit. See DESIGN.md.
import './logic/storage'; // first: the rest uses localStorage
export { GameProviders } from './GameProviders';
export {
  GameConfigContext,
  useGameConfig,
  type GameConfig,
} from './game/config';
export { GameLayout } from './game/GameLayout';
export { GameStatus } from './game/status';
export { useDailyGame } from './game/useDailyGame';
export {
  useDailyRound,
  type DailyRoundOptions,
  type FinishedStatus,
} from './game/useDailyRound';

export { Header } from './header/Header';
export { HelpAbout } from './header/HelpAbout';
export { Logo } from './header/Logo';
export { ModeToggle } from './header/ModeToggle';

export { CountryPicker, type CountryPickerProps } from './picker/CountryPicker';
export { fuzzyCountryFilter, normalize } from './picker/filter';
export * from './picker/dice';
export { default as useFocusOnKey } from './picker/useFocusOnKey';
export {
  OnScreenKeyboard,
  type OnScreenKeyboardProps,
} from './keyboard/OnScreenKeyboard';

export { GuessList, type GuessSlot } from './guesses/GuessList';
export { GuessRow, type GuessView } from './guesses/GuessRow';
export { ProximityRevealBar } from './guesses/ProximityRevealBar';
export { DirectionArrow, directionName } from './guesses/DirectionArrow';
export { announce } from './a11y/announce';
export { Crosshair, useMapCrosshair } from './map/mapCrosshair';
export {
  GameMap,
  type GameMapProps,
  type MapFrame,
  type MapPainter,
} from './map/GameMap';
export { HOME_VIEW, toDrawing, zoomAt, type MapView } from './map/view';
export { ClueCard } from './clues/ClueCard';
export { ClueRow } from './clues/ClueRow';
export { HowToPlay } from './header/HowToPlay';
export { ResultShare, type Measure } from './share/ResultShare';

export { AnswerCard, GameResultSection } from './result/GameResult';
export { EndDialog } from './result/EndDialog';
export { ShareButton } from './share/ShareButton';
export { MoreDailyGames, MoreGamesList } from './games/MoreGames';
export {
  bundledGames,
  otherGames,
  parseGames,
  progressFor,
  type ListedGame,
  type Progress,
} from './games/list';
export {
  attemptLine,
  buildShareText,
  directionLine,
  proximityBar,
  type ShareTextInput,
} from './share/shareText';

export { StatsModal, type ScoreChart } from './stats/StatsModal';
export { CountryList } from './stats/CountryList';
// The world map is `@joewdavies/minigame-kit/world-map`, to keep it out of a
// game's first download.

export { LanguageProvider, useLanguage } from './i18n/LanguageProvider';
export type { Language, Translations } from './i18n/types';
export {
  ChristmasProvider,
  isChristmas,
  useChristmas,
} from './christmas/ChristmasProvider';

export {
  countries,
  countriesMap,
  getCountryName,
  type Country,
} from './countries/countries';
export { getFlagURL } from './countries/flags';

export * from './logic/daily';
export * from './logic/geo';
export * from './logic/rng';
export {
  createHistoryService,
  InvalidStatsBackupError,
  type GameResult,
  type HistoryService,
} from './logic/history';
export { useUserStats } from './logic/useUserStats';

export { colours, durations } from './tokens';
export { directionArrows, glyphs } from './glyphs';
