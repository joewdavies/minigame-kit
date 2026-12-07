import { Anchor, Box, Button, Card, Flex, Image, Text } from '@mantine/core';
import { useId } from 'react';
import { glyphs } from '../glyphs';
import { useLanguage } from '../i18n/LanguageProvider';
import { sizes } from '../tokens';
import type { ListedGame, Progress } from './list';
import { useOtherGames } from './useOtherGames';

/** A game's icon: white line art on the family's teal. */
function GameIcon({ game, size }: { game: ListedGame; size: number }) {
  return (
    <Box
      bg="var(--mantine-color-brand-8)"
      p={4}
      w={size}
      h={size}
      style={{ flex: 'none', borderRadius: 'var(--mantine-radius-sm)' }}
    >
      <Image src={game.icon} alt="" />
    </Box>
  );
}

const variants = {
  new: 'filled',
  started: 'light',
  done: 'default',
} as const;

function PlayButton({
  game,
  progress,
}: {
  game: ListedGame;
  progress: Progress;
}) {
  const { t } = useLanguage();
  let label = progress.state === 'started' ? t('Continue') : t('Play');
  if (progress.state === 'done') {
    const used = progress.won ? progress.guessCount : 'X';
    label = `${t('Done')} ${glyphs.selected} ${used}/${game.maxGuesses}`;
  }

  return (
    <Button
      component="a"
      href={game.url}
      size="sm"
      miw={sizes.gameButton}
      variant={variants[progress.state]}
      aria-label={`${label}: ${game.name}`}
      style={{ flex: 'none' }}
    >
      {label}
    </Button>
  );
}

/** On the result, below Share: the other games and today's state in each. */
export function MoreDailyGames() {
  const { t, language } = useLanguage();
  const games = useOtherGames();
  const heading = useId();
  if (!games.length) return null;

  return (
    <Card
      component="section"
      aria-labelledby={heading}
      withBorder
      p="sm"
      ta="left"
    >
      <Text id={heading} component="h2" fw={700} size="sm" m={0}>
        {t('More daily games')}
      </Text>
      <Flex component="ul" direction="column" gap="xs" mt="xs" mb={0} p={0}>
        {games.map(({ game, progress }) => (
          <Flex
            component="li"
            key={game.id}
            align="center"
            gap="xs"
            style={{ listStyle: 'none' }}
          >
            <GameIcon game={game} size={sizes.gameIcon} />
            <Box flex={1} miw={0}>
              <Text fw={600} size="sm">
                {game.name}
              </Text>
              <Text size="xs" c="dimmed">
                {game.tagline[language] ?? game.tagline.en}
              </Text>
            </Box>
            <PlayButton game={game} progress={progress} />
          </Flex>
        ))}
      </Flex>
    </Card>
  );
}

/** In Help & About: the other games, quietly. */
export function MoreGamesList() {
  const { t, language } = useLanguage();
  const games = useOtherGames();
  if (!games.length) return null;

  return (
    <div>
      <Text fw={600}>{t('More games')}</Text>
      <Flex component="ul" direction="column" gap="xs" mt="xs" mb={0} p={0}>
        {games.map(({ game }) => (
          <Flex
            component="li"
            key={game.id}
            align="center"
            gap="xs"
            style={{ listStyle: 'none' }}
          >
            <GameIcon game={game} size={sizes.gameIconSmall} />
            <Text size="sm">
              <Anchor href={game.url} fw={600} inherit>
                {game.name}
              </Anchor>{' '}
              <Text span inherit c="dimmed">
                {game.tagline[language] ?? game.tagline.en}
              </Text>
            </Text>
          </Flex>
        ))}
      </Flex>
    </div>
  );
}
