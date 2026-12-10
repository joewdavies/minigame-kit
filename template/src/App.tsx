import { Anchor, Text } from '@mantine/core';
import { IconWorldLatitude, IconWorldLongitude } from '@tabler/icons-react';
import {
  AnswerCard,
  ClueCard,
  ClueRow,
  countries,
  CountryPicker,
  GameLayout,
  GameResultSection,
  getCompassDirection,
  getCountryName,
  GuessList,
  Header,
  HelpAbout,
  HowToPlay,
  MoreDailyGames,
  ResultShare,
  seeded,
  StatsModal,
  todayKeyLocal,
  useDailyGame,
  useLanguage,
  type Country,
  type DirectionKey,
  type GuessView,
} from '@joewdavies/minigame-kit';
import { game, history } from './game';

const day = todayKeyLocal();
// Replace with this game's own daily choice.
const answer =
  countries[Math.floor(seeded(`${game.id}:${day}`) * countries.length)]!;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** This game's rule for how near a guess is. */
function measure(from: Country, to: Country) {
  const km =
    6371 *
    Math.acos(
      Math.min(
        1,
        Math.sin(radians(from.latitude)) * Math.sin(radians(to.latitude)) +
          Math.cos(radians(from.latitude)) *
            Math.cos(radians(to.latitude)) *
            Math.cos(radians(to.longitude - from.longitude)),
      ),
    );
  return {
    km: Math.round(km),
    proximity: Math.max(0, 100 - km / 200),
    direction: getCompassDirection(from, to) as DirectionKey,
  };
}

const find = (name: string) => countries.find((c) => c.name === name);

function view(guess: Country, language: Parameters<typeof getCountryName>[1]) {
  const { km, proximity, direction } = measure(guess, answer);
  return {
    name: getCountryName(guess, language),
    distanceKm: km,
    proximity,
    direction,
    correct: guess.code === answer.code,
  } satisfies GuessView;
}

export function App() {
  const { t, language } = useLanguage();
  const {
    value,
    setValue,
    guesses,
    guessCount,
    guess,
    gameStatus,
    over,
    endRevealDone,
    finishReveal,
    resultRef,
  } = useDailyGame({ answer, history, day });
  const revealed = over && endRevealDone;
  const examples = [140, 142, 25].map((i) => view(countries[i]!, language));

  return (
    <GameLayout
      header={
        <Header
          help={
            <HelpAbout
              rules={
                <HowToPlay
                  intro={[t('Guess the country in 6 guesses.')]}
                  examples={examples as [GuessView, GuessView, GuessView]}
                />
              }
              about={
                <Text size="sm">
                  <Anchor href={game.repoUrl}>{game.name}</Anchor>
                </Text>
              }
            />
          }
          stats={<StatsModal service={history} />}
        />
      }
      prompt={t("Guess today's country!")}
      playing={!over}
    >
      {revealed && (
        <GameResultSection ref={resultRef} gameStatus={gameStatus}>
          <AnswerCard
            answer={{
              code: answer.code,
              name: answer.name,
              label: getCountryName(answer, language),
            }}
            gameStatus={gameStatus}
            guessCount={guessCount}
            share={
              <ResultShare
                history={history}
                measure={(name) => {
                  const guess = find(name);
                  return guess ? measure(guess, answer) : null;
                }}
              />
            }
          />
          {/* This game's reveal goes here. */}
        </GameResultSection>
      )}

      {/* The game area. */}
      <ClueCard title={t(revealed ? 'Factsheet' : 'Clues')}>
        <ClueRow icon={<IconWorldLatitude size={20} />} label="Latitude">
          {Math.round(answer.latitude)}°
        </ClueRow>
        {(guessCount > 0 || revealed) && (
          <ClueRow
            icon={<IconWorldLongitude size={20} />}
            label="Longitude"
            isNew={!revealed}
          >
            {Math.round(answer.longitude)}°
          </ClueRow>
        )}
      </ClueCard>

      {revealed && <MoreDailyGames />}

      {!over && (
        <CountryPicker
          countries={countries}
          value={value}
          setValue={setValue}
          guesses={guesses}
          onGuess={guess}
        />
      )}

      <GuessList
        slots={guesses.map((name) => {
          const country = find(name);
          return country ? view(country, language) : null;
        })}
        guessCount={guessCount}
        gameStatus={gameStatus}
        endRevealDone={endRevealDone}
        onFinalRevealDone={finishReveal}
      />
    </GameLayout>
  );
}
