import {
  ActionIcon,
  Alert,
  Button,
  Card,
  FileButton,
  Flex,
  Group,
  Image,
  Modal,
  Text,
  VisuallyHidden,
} from '@mantine/core';
import { useDisclosure, useReducedMotion } from '@mantine/hooks';
import { IconChartBar } from '@tabler/icons-react';
import {
  lazy,
  Suspense,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import CountUp from 'react-countup';
import { countriesMap, getCountryName } from '../countries/countries';
import { getFlagURL } from '../countries/flags';
import { useGameConfig } from '../game/config';
import { glyphs } from '../glyphs';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/types';
import {
  InvalidStatsBackupError,
  type GameResult,
  type HistoryService,
} from '../logic/history';
import { useUserStats } from '../logic/useUserStats';
import { durations, sizes } from '../tokens';
import { CountryList } from './CountryList';
import classes from './StatsModal.module.css';

// The map and its geometry are large, so they load when first looked at. If
// that fails (offline, or a new version was deployed) the list still works.
const WorldMap = lazy<ComponentType<{ correctCodes: string[] }>>(() =>
  import('./WorldMap').then(
    (module) => ({ default: module.WorldMap }),
    () => ({ default: () => null }),
  ),
);

const RECENT_LIMIT = 5;
const MAX_BACKUP_SIZE = 10 * 1024 * 1024;

function formatDate(dateStr: string, language: Language) {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2]),
    );
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(language, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date);
    }
  }
  return dateStr;
}

function getHistoryCountryName(
  code: string,
  fallback: string,
  language: Language,
) {
  const country = countriesMap.get(code);
  return country ? getCountryName(country, language) : fallback;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read backup'));
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error('Could not read backup'));
    reader.readAsText(file);
  });
}

function StatCard({
  label,
  value,
  suffix = '',
  language,
}: {
  label: string;
  value: number | null;
  suffix?: string;
  language: Language;
}) {
  const reducedMotion = useReducedMotion();
  const format = (number: number) =>
    new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(
      number,
    ) + suffix;
  const finalValue = value === null ? '—' : format(value);

  // Narrow sides: four of these share a row on a small phone.
  return (
    <Card withBorder px={4} py="xs">
      <Flex direction="column" align="center" gap={4}>
        <Text size="xl" fw={700}>
          <VisuallyHidden>{finalValue}</VisuallyHidden>
          <span aria-hidden="true">
            {value === null || reducedMotion ? (
              finalValue
            ) : (
              <CountUp
                end={value}
                duration={durations.countUpSeconds}
                formattingFn={format}
              />
            )}
          </span>
        </Text>
        <Text size="xs" c="dimmed" ta="center">
          {label}
        </Text>
      </Flex>
    </Card>
  );
}

/**
 * For a game scored in something other than guesses (hints used, say): the
 * statistics show this chart in place of the guess distribution, and no world
 * map. Every text is already translated.
 */
export type ScoreChart = {
  /** The card's title: "Wins by hints used". */
  title: string;
  /** Before the average: "Average hints per win:". */
  averageLabel: string;
  /** Beside each recent game: "Hints". */
  scoreLabel: string;
  /**
   * Spoken for a bar: "2 hints: 3 wins". `orMore` is true for the last bar
   * when it also holds higher scores: say "11+ hints".
   */
  rowLabel: (score: number, wins: number, orMore: boolean) => string;
};

/** The most bars in a score chart; higher scores share the last. */
const SCORE_BARS = 12;

export function StatsModal({
  service,
  scoreChart,
  extra,
}: {
  service: HistoryService;
  /** Show scores in place of guesses and countries. Default: guesses. */
  scoreChart?: ScoreChart;
  /**
   * A card of the game's own, between the chart and the recent games. It is
   * mounted only while the dialog is open, and not before the first game. A
   * lazy child needs no Suspense of its own.
   */
  extra?: ReactNode;
}) {
  const [opened, { open, close }] = useDisclosure(false);
  const [view, setView] = useState<'stats' | 'clear' | 'restore'>('stats');
  const [backup, setBackup] = useState<GameResult[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const fileResetRef = useRef<() => void>(null);
  const { id, name: gameName, maxGuesses } = useGameConfig();
  const { history, userStats, clear, replaceHistory } = useUserStats(
    service,
    maxGuesses,
  );
  const { t, language } = useLanguage();

  const wonCountries = useMemo(() => {
    const unique = new Map<string, string>();
    for (const game of history) {
      if (game.result === 'won' && game.countryCode) {
        const code = game.countryCode.toUpperCase();
        const canonical = code === 'UK' ? 'GB' : code === 'GR' ? 'EL' : code;
        unique.set(
          canonical,
          getHistoryCountryName(canonical, game.countryName, language),
        );
      }
    }
    return [...unique.entries()].sort((a, b) =>
      a[1].localeCompare(b[1], language),
    );
  }, [history, language]);
  const correctCodes = useMemo(
    () => wonCountries.map(([code]) => code),
    [wonCountries],
  );
  const wins = history.filter((game) => game.result === 'won');
  const measure = (game: GameResult) =>
    scoreChart ? (game.score ?? 0) : game.guessCount;
  const average = wins.length
    ? new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(
        wins.reduce((sum, game) => sum + measure(game), 0) / wins.length,
      )
    : null;
  // Scores from 0 to the best seen; guesses from 1 to the most allowed.
  const distribution = useMemo(() => {
    if (!scoreChart) return userStats.guessDistribution;
    const scores = history
      .filter((game) => game.result === 'won')
      .map((game) => Math.max(0, Math.round(game.score ?? 0)));
    const bars = Math.min(SCORE_BARS, Math.max(...scores, 0) + 1);
    const counts: number[] = new Array(bars).fill(0);
    for (const score of scores) counts[Math.min(score, bars - 1)]! += 1;
    return counts;
  }, [scoreChart, history, userStats.guessDistribution]);
  const firstBar = scoreChart ? 0 : 1;
  const beyondBars =
    !!scoreChart &&
    wins.some((game) => Math.round(game.score ?? 0) >= SCORE_BARS);
  const distMax = Math.max(1, ...distribution);
  const recent = [...history].reverse();
  const visibleGames = showAll ? recent : recent.slice(0, RECENT_LIMIT);

  const closeModal = () => {
    setView('stats');
    setBackup(null);
    setMessage(null);
    setShowAll(false);
    close();
  };

  const exportHistory = () => {
    try {
      const file = new Blob([service.exportBackup()], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${id}-history.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      console.error('Could not export history', error);
      setMessage({
        type: 'error',
        text: t('Could not export history. Please try again.'),
      });
    }
  };

  const selectBackup = async (file: File | null) => {
    if (!file) return;
    setMessage(null);
    try {
      if (file.size > MAX_BACKUP_SIZE)
        throw new InvalidStatsBackupError(gameName);
      const games = service.parseBackup(await readFile(file));
      setBackup(games);
      setView('restore');
    } catch (error) {
      console.error('Could not read history backup', error);
      setMessage({
        type: 'error',
        text:
          error instanceof InvalidStatsBackupError
            ? t('This is not a valid {game} history backup.').replace(
                '{game}',
                gameName,
              )
            : t('Could not read the backup. Please try again.'),
      });
    } finally {
      fileResetRef.current?.();
    }
  };

  const confirmRestore = () => {
    if (!backup) return;
    try {
      replaceHistory(backup);
      setBackup(null);
      setView('stats');
      setShowAll(false);
      setMessage({ type: 'success', text: t('History restored.') });
    } catch (error) {
      console.error('Could not restore history', error);
      setMessage({
        type: 'error',
        text: t(
          'Could not restore history. Your existing history was not replaced.',
        ),
      });
    }
  };

  return (
    <>
      <Modal
        opened={opened}
        onClose={closeModal}
        title={
          view === 'clear'
            ? t('Reset saved stats?')
            : view === 'restore'
              ? t('Restore history?')
              : t('Statistics')
        }
        centered
        size="lg"
        padding="md"
      >
        {message && (
          <Alert
            mb="sm"
            color={message.type === 'error' ? 'red' : 'green'}
            role={message.type === 'error' ? 'alert' : 'status'}
          >
            {message.text}
          </Alert>
        )}
        {view === 'clear' ? (
          <Flex direction="column" gap="md">
            <Text>
              {t(
                'This permanently deletes your saved game history and statistics from this device. Your current daily game progress will remain.',
              )}
            </Text>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setView('stats')}>
                {t('Cancel')}
              </Button>
              <Button
                color="red"
                onClick={() => {
                  try {
                    clear();
                    setView('stats');
                  } catch (error) {
                    console.error('Could not clear history', error);
                    setMessage({
                      type: 'error',
                      text: t('Could not delete history. Please try again.'),
                    });
                  }
                }}
              >
                {t('Delete history')}
              </Button>
            </Group>
          </Flex>
        ) : view === 'restore' ? (
          <Flex direction="column" gap="md">
            <Text>
              {t(
                'Restoring replaces all saved game history on this browser. Current daily progress and settings are not included. Export your current history first if you want to keep it.',
              )}
            </Text>
            <Text size="sm">
              {t('Games in backup:')} {backup?.length}
            </Text>
            <Group justify="flex-end">
              <Button
                variant="default"
                onClick={() => {
                  setBackup(null);
                  setView('stats');
                }}
              >
                {t('Cancel')}
              </Button>
              <Button color="red" onClick={confirmRestore}>
                {t('Replace history')}
              </Button>
            </Group>
          </Flex>
        ) : (
          <Flex direction="column" gap="sm">
            <div className={classes.summary}>
              <StatCard
                label={t('Played')}
                value={userStats.played}
                language={language}
              />
              <StatCard
                label={t('Win rate')}
                value={
                  userStats.played ? Math.round(userStats.winRate * 100) : null
                }
                suffix="%"
                language={language}
              />
              <StatCard
                label={t('Streak')}
                value={userStats.currentStreak}
                language={language}
              />
              <StatCard
                label={t('Best')}
                value={userStats.maxStreak}
                language={language}
              />
            </div>
            <Text size="xs" c="dimmed">
              {t(
                'Win rate is wins divided by games played. A streak counts games won in a row; only a loss ends it.',
              )}
            </Text>
            {history.length === 0 ? (
              <Card withBorder p="md">
                <Text fw={600}>{t('No games yet.')}</Text>
                <Text size="sm" c="dimmed">
                  {t('Complete a daily game to see your stats here.')}
                </Text>
              </Card>
            ) : (
              <>
                {!scoreChart && (
                  <Card withBorder p="sm">
                    <Text fw={600} size="sm">
                      {t('Countries You’ve Guessed Correctly')}
                    </Text>
                    <Text size="sm" c="dimmed">
                      {t('Unique countries won:')} {wonCountries.length}
                    </Text>
                    {wonCountries.length === 0 ? (
                      <Text size="sm" mt="xs">
                        {t('Win a game to start your map.')}
                      </Text>
                    ) : (
                      <>
                        <Suspense
                          fallback={<div className={classes.mapSpace} />}
                        >
                          <WorldMap correctCodes={correctCodes} />
                        </Suspense>
                        <Text size="xs" c="dimmed">
                          {t('Teal: won · Grey: not yet won')}
                        </Text>
                        <CountryList
                          summary={t('View countries won')}
                          codes={correctCodes}
                          names={new Map(wonCountries)}
                        />
                      </>
                    )}
                  </Card>
                )}
                <Card withBorder p="sm">
                  <Text fw={600} size="sm">
                    {scoreChart
                      ? scoreChart.title
                      : t('Wins by number of guesses')}
                  </Text>
                  {average === null ? (
                    <Text size="sm" c="dimmed" mt="xs">
                      {t('Your wins will appear here.')}
                    </Text>
                  ) : (
                    <>
                      <Text size="sm" c="dimmed">
                        {scoreChart
                          ? scoreChart.averageLabel
                          : t('Average guesses per win:')}{' '}
                        {average}
                      </Text>
                      <div className={classes.distribution} role="list">
                        {distribution.map((count, i) => {
                          const orMore = beyondBars && i === SCORE_BARS - 1;
                          return (
                            <div
                              key={i}
                              className={classes.distributionRow}
                              role="listitem"
                              aria-label={
                                scoreChart
                                  ? scoreChart.rowLabel(
                                      i + firstBar,
                                      count,
                                      orMore,
                                    )
                                  : t('{guesses} guesses: {wins} wins')
                                      .replace('{guesses}', String(i + 1))
                                      .replace('{wins}', String(count))
                              }
                            >
                              <span aria-hidden="true">
                                {i + firstBar}
                                {orMore && '+'}
                              </span>
                              <div
                                className={classes.barTrack}
                                aria-hidden="true"
                              >
                                <div
                                  className={classes.barFill}
                                  style={{
                                    width: `${(count / distMax) * 100}%`,
                                  }}
                                />
                              </div>
                              <span aria-hidden="true">{count}</span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </Card>
                {extra && (
                  <Card withBorder p="sm">
                    <Suspense fallback={<div className={classes.mapSpace} />}>
                      {extra}
                    </Suspense>
                  </Card>
                )}
                <Card withBorder p="sm">
                  <Text fw={600} size="sm">
                    {t('Recent games')}
                  </Text>
                  <ul className={classes.history}>
                    {visibleGames.map((game, index) => (
                      <li
                        key={`${game.date}-${game.finishedAt}-${index}`}
                        className={classes.historyItem}
                      >
                        <time dateTime={game.date}>
                          {formatDate(game.date, language)}
                        </time>
                        <strong className={classes.historyCountry}>
                          {game.countryCode ? (
                            <>
                              {/* Decorative: the name is beside it. */}
                              <Image
                                src={getFlagURL(game.countryCode)}
                                alt=""
                                loading="lazy"
                                w={sizes.historyFlag}
                                style={{ flex: 'none' }}
                              />
                              {getHistoryCountryName(
                                game.countryCode,
                                game.countryName,
                                language,
                              )}
                            </>
                          ) : (
                            (game.detail ?? '')
                          )}
                        </strong>
                        <span>
                          {game.result === 'won'
                            ? `${glyphs.won} ${t('Won')}`
                            : `${glyphs.lost} ${t('Lost')}`}
                        </span>
                        <span>
                          {scoreChart
                            ? `${scoreChart.scoreLabel}: ${game.score ?? 0}`
                            : `${t('Guesses')}: ${game.guessCount}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {recent.length > RECENT_LIMIT && (
                    <Button
                      variant="subtle"
                      size="xs"
                      onClick={() => setShowAll((value) => !value)}
                    >
                      {showAll ? t('Show less') : t('Show all games')}
                    </Button>
                  )}
                </Card>
              </>
            )}
            <Card withBorder p="sm">
              <Text fw={600} size="sm">
                {t('Your data')}
              </Text>
              <Text size="xs" c="dimmed" mt={4}>
                {t(
                  'History is stored in this browser, not synced. Clearing site data or ending private browsing can delete it.',
                )}
              </Text>
              <Text size="xs" c="dimmed" mt={4}>
                {t(
                  'Backups contain game history and guesses, not daily progress or settings.',
                )}
              </Text>
              <Group gap="xs" mt="sm">
                <Button variant="default" size="xs" onClick={exportHistory}>
                  {t('Export history')}
                </Button>
                <FileButton
                  onChange={selectBackup}
                  accept="application/json,.json"
                  resetRef={fileResetRef}
                >
                  {(props) => (
                    <Button {...props} variant="default" size="xs">
                      {t('Restore backup')}
                    </Button>
                  )}
                </FileButton>
                <Button
                  variant="subtle"
                  color="red"
                  size="xs"
                  onClick={() => {
                    setMessage(null);
                    setView('clear');
                  }}
                >
                  {t('Reset')}
                </Button>
              </Group>
            </Card>
          </Flex>
        )}
      </Modal>
      <ActionIcon
        onClick={open}
        size={sizes.headerButton}
        variant="default"
        aria-label={t('Open stats')}
      >
        <IconChartBar size={sizes.headerIcon} stroke={1.5} />
      </ActionIcon>
    </>
  );
}
