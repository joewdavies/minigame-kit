// Every shared component on one page, for reference and screenshot tests.
import { Anchor, Button, Group, Switch } from '@mantine/core';
import { IconTrain, IconUser } from '@tabler/icons-react';
import { createRef, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AnswerCard,
  ClueCard,
  ClueRow,
  countries,
  CountryPicker,
  createHistoryService,
  EndDialog,
  GameLayout,
  GameProviders,
  GameResultSection,
  GameStatus,
  GuessList,
  Header,
  HelpAbout,
  HowToPlay,
  MoreDailyGames,
  ShareButton,
  StatsModal,
  type GuessView,
} from '../src';

const icon =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="gray" stroke-width="2"/></svg>',
  );

const history = createHistoryService('gallery', 'Gallery');

const guess = (
  name: string,
  distanceKm: number,
  proximity: number,
  direction: GuessView['direction'],
  correct = false,
): GuessView => ({ name, distanceKm, proximity, direction, correct });

const examples: [GuessView, GuessView, GuessView] = [
  guess('Chad', 4334, 78, 'N'),
  guess('Peru', 11695, 42, 'NE'),
  guess('Belarus', 0, 100, 'N', true),
];

function Gallery() {
  const [value, setValue] = useState('');
  const result = (status: GameStatus) => (
    <GameResultSection gameStatus={status}>
      <AnswerCard
        answer={{ code: 'BY', name: 'Belarus', label: 'Belarus' }}
        gameStatus={status}
        guessCount={status === GameStatus.Won ? 3 : 6}
        share={<ShareButton text={'Gallery 3/6\nhttps://example.org'} />}
      />
    </GameResultSection>
  );

  return (
    <GameLayout
      header={
        <Header
          help={
            <HelpAbout
              rules={
                <HowToPlay
                  intro={['Guess the country in 6 guesses.']}
                  examples={examples}
                />
              }
              about={<p>About this game.</p>}
            />
          }
          stats={<StatsModal service={history} />}
        />
      }
      prompt="Guess today's country!"
      playing
    >
      <ClueCard title="Clues" badge="2 / 6">
        <ClueRow icon={<IconUser size={20} />} label="Population">
          9,056,080
        </ClueRow>
        <ClueRow icon={<IconTrain size={20} />} label="Railway lines">
          1 690 km
        </ClueRow>
      </ClueCard>
      <CountryPicker
        countries={countries}
        value={value}
        setValue={setValue}
        guesses={[]}
        onGuess={() => setValue('')}
        onScreenKeyboard={location.search === '?keyboard'}
      />
      <GuessList
        slots={[...examples, null]}
        guessCount={3}
        gameStatus={GameStatus.Won}
        endRevealDone={false}
      />
      <Group>
        <Button>Filled</Button>
        <Button variant="light">Light</Button>
        <Button variant="default">Default</Button>
        <Button variant="subtle">Subtle</Button>
        <Button disabled>Disabled</Button>
        <Anchor href="https://example.org">A link</Anchor>
        <Switch label="A switch that is on" defaultChecked />
      </Group>
      {result(GameStatus.Won)}
      {result(GameStatus.Lost)}
      <MoreDailyGames />
      {location.search === '?dialog' && (
        <EndDialog
          gameStatus={GameStatus.Lost}
          ready
          resultRef={createRef()}
          share={<ShareButton text="Gallery 6/6" />}
        />
      )}
    </GameLayout>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameProviders
      config={{
        id: 'gallery',
        name: 'Gallery',
        maxGuesses: 6,
        firstPuzzle: '2026-01-01',
        url: 'https://example.org',
        repoUrl: 'https://github.com/joewdavies/minigame-kit',
        logo: { light: icon, dark: icon },
      }}
    >
      <Gallery />
    </GameProviders>
  </StrictMode>,
);
