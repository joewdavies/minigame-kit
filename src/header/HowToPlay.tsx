import { Flex, Text } from '@mantine/core';
import { DirectionArrow } from '../guesses/DirectionArrow';
import { GuessRow, type GuessView } from '../guesses/GuessRow';
import { glyphs } from '../glyphs';
import { useLanguage } from '../i18n/LanguageProvider';
import { formatDistanceKm } from '../logic/geo';

type Props = {
  /** Sentences explaining the game, already translated. */
  intro: string[];
  /** A far guess, a closer one and the answer. Not needed with `children`. */
  examples?: [GuessView, GuessView, GuessView];
  /** For a game that shows only the direction of each guess. */
  directionOnly?: boolean;
  /**
   * The game's own body, in place of "Examples:" and the guess rows, for a
   * game that is not played by guessing.
   */
  children?: React.ReactNode;
};

/** The "How to play" part of Help & About. */
export function HowToPlay({
  intro,
  examples,
  directionOnly = false,
  children,
}: Props) {
  const { t, language } = useLanguage();

  if (children !== undefined || !examples) {
    return (
      <Flex direction={'column'} gap={16}>
        <Text fw={600}>{t('How to play')}</Text>
        {intro.map((sentence) => (
          <Text key={sentence} size="sm">
            {sentence}
          </Text>
        ))}
        {children}
      </Flex>
    );
  }
  const [first, second, answer] = examples;

  return (
    <Flex direction={'column'} gap={16}>
      <Text fw={600}>{t('How to play')}</Text>
      {intro.map((sentence) => (
        <Text key={sentence} size="sm">
          {sentence}
        </Text>
      ))}
      <Text fw={500} size="sm">
        {t('Examples:')}
      </Text>
      {directionOnly ? (
        <>
          <GuessRow guess={first} directionOnly />
          <Text size="sm">
            {t('Your guess')} {first.name}. {t('Direction to the target:')}{' '}
            <DirectionArrow direction={first.direction} inline />
          </Text>
          <GuessRow guess={second} directionOnly />
          <Text size="sm">
            {t('Your second guess')} {second.name}.{' '}
            {t('Direction to the target:')}{' '}
            <DirectionArrow direction={second.direction} inline />
          </Text>
        </>
      ) : (
        <>
          <Flex direction={'column'} gap={24}>
            <GuessRow guess={first} />
            <Text size="sm">
              {t('Your guess')} {first.name} is{' '}
              {formatDistanceKm(first.distanceKm, language)}
              {t(
                'km away from the target location, the target location is in the',
              )}{' '}
              <DirectionArrow direction={first.direction} inline />{' '}
              {t('direction and you have')} {Math.round(first.proximity)}
              {t('% of proximity!')}
            </Text>
          </Flex>

          <GuessRow guess={second} />
          <Text size="sm">
            {t('Your second guess')} <Text span fw={500} />
            {second.name} {t('is getting closer!')}{' '}
            {formatDistanceKm(second.distanceKm, language)}
            {t('km away,')}{' '}
            <DirectionArrow direction={second.direction} inline /> {t('and')}{' '}
            {Math.round(second.proximity)}%!
          </Text>
        </>
      )}

      <GuessRow guess={answer} directionOnly={directionOnly} />
      <Text size="sm">
        {t('Next guess,')}{' '}
        <Text span fw={500}>
          {answer.name}
        </Text>
        {t(`, it's the location to guess! Congrats! ${glyphs.correct}`)}
      </Text>
    </Flex>
  );
}
