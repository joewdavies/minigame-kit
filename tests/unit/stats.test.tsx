// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { lazy, type ReactNode } from 'react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { createHistoryService } from '../../src/logic/history';
import { CountryList } from '../../src/stats/CountryList';
import { StatsModal, type ScoreChart } from '../../src/stats/StatsModal';

vi.mock('../../src/stats/WorldMap', () => ({
  WorldMap: () => <div data-testid="world-map" />,
}));

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const config = { id: 'demo', name: 'Demo', maxGuesses: 6 } as GameConfig;
const history = createHistoryService('demo', 'Demo');

const open = async (scoreChart?: ScoreChart, extra?: ReactNode) => {
  render(
    <MantineProvider>
      <LanguageProvider game="demo">
        <GameConfigContext.Provider value={config}>
          <StatsModal service={history} scoreChart={scoreChart} extra={extra} />
        </GameConfigContext.Provider>
      </LanguageProvider>
    </MantineProvider>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Open stats' }));
  await screen.findByText('Played');
};

const chart: ScoreChart = {
  title: 'Wins by hints used',
  averageLabel: 'Average hints per win:',
  scoreLabel: 'Hints',
  rowLabel: (score, wins) => `${score} hints: ${wins} wins`,
};

test('by default the map and the guess distribution are shown', async () => {
  history.upsert(
    history.buildRecord({
      date: '2026-01-05',
      countryCode: 'FR',
      countryName: 'France',
      result: 'won',
      guesses: ['Spain', 'France'],
    }),
  );
  await open();
  expect(screen.getByText('Countries You’ve Guessed Correctly')).toBeTruthy();
  expect(await screen.findByTestId('world-map')).toBeTruthy();
  expect(screen.getByText('Wins by number of guesses')).toBeTruthy();
  expect(
    screen.getByText('Average guesses per win:', { exact: false }),
  ).toBeTruthy();
  expect(
    screen.getByRole('listitem', { name: '2 guesses: 1 wins' }),
  ).toBeTruthy();
  expect(screen.getAllByText('France').length).toBeGreaterThan(0);
  expect(screen.getByText(/Guesses/, { selector: 'span' })).toBeTruthy();
});

test('with a score chart there is no map, and scores replace guesses', async () => {
  for (const [date, score, result] of [
    ['2026-02-01', 0, 'won'],
    ['2026-02-02', 2, 'won'],
    ['2026-02-03', 2, 'won'],
    ['2026-02-04', 5, 'lost'],
  ] as const) {
    history.upsert(
      history.buildRecord({
        date,
        result,
        score,
        detail: `Puzzle ${date.slice(-2)}`,
      }),
    );
  }
  await open(chart);
  expect(screen.queryByText('Countries You’ve Guessed Correctly')).toBeNull();
  expect(screen.queryByTestId('world-map')).toBeNull();
  expect(screen.queryByText('Wins by number of guesses')).toBeNull();
  expect(screen.getByText('Wins by hints used')).toBeTruthy();
  expect(screen.getByText(/Average hints per win:\s*1\.3/)).toBeTruthy();
  // Bars run from 0 hints to the best score of a win.
  expect(
    screen.getByRole('listitem', { name: '0 hints: 1 wins' }),
  ).toBeTruthy();
  expect(
    screen.getByRole('listitem', { name: '2 hints: 2 wins' }),
  ).toBeTruthy();
  expect(screen.queryByRole('listitem', { name: /^3 hints/ })).toBeNull();
  // The recent games name the detail, with no flag, and show the score.
  expect(screen.getByText('Puzzle 04')).toBeTruthy();
  expect(screen.getByText('Hints: 5')).toBeTruthy();
  expect(screen.queryByText(/Guesses:/)).toBeNull();
  expect(document.querySelector('img')).toBeNull();
  expect(screen.getByText('Played')).toBeTruthy();
});

test('an empty score chart asks for a win', async () => {
  history.upsert(
    history.buildRecord({ date: '2026-02-04', result: 'lost', score: 4 }),
  );
  await open(chart);
  expect(screen.getByText('Your wins will appear here.')).toBeTruthy();
});

test('extra is a card before the recent games, mounted with the dialog', async () => {
  history.upsert(
    history.buildRecord({ date: '2026-02-04', result: 'won', score: 1 }),
  );
  const load = vi.fn(async () => ({ default: () => <p>My map</p> }));
  const Lazy = lazy(load);
  await open(undefined, <Lazy />);
  const mine = await screen.findByText('My map');
  expect(mine.compareDocumentPosition(screen.getByText('Recent games'))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(load).toHaveBeenCalledOnce();
});

test('extra is not mounted while the dialog is closed', () => {
  const Extra = vi.fn(() => null);
  history.upsert(
    history.buildRecord({ date: '2026-02-04', result: 'won', score: 1 }),
  );
  render(
    <MantineProvider>
      <LanguageProvider game="demo">
        <GameConfigContext.Provider value={config}>
          <StatsModal service={history} extra={<Extra />} />
        </GameConfigContext.Provider>
      </LanguageProvider>
    </MantineProvider>,
  );
  expect(Extra).not.toHaveBeenCalled();
});

test('the country list names territories too, sorted by name', async () => {
  render(
    <LanguageProvider game="demo">
      <CountryList summary="Covered" codes={['GL', 'EL', 'FR', 'XYZ']} />
    </LanguageProvider>,
  );
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
    'France',
    'Greece',
    'Greenland',
    'XYZ',
  ]);
});

test.each([
  [11, '11'],
  [14, '11+'],
])('a best score of %i labels the last bar %s', async (score, label) => {
  history.upsert(
    history.buildRecord({ date: '2026-02-04', result: 'won', score }),
  );
  await open({
    ...chart,
    rowLabel: (s, wins, orMore) => `${s}${orMore ? '+' : ''} hints: ${wins}`,
  });
  const bar = screen.getByRole('listitem', { name: `${label} hints: 1` });
  expect(bar.firstChild?.textContent).toBe(label);
  expect(screen.getByRole('listitem', { name: '10 hints: 0' })).toBeTruthy();
});
