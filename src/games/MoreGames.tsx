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

/** The whole tile opens the game; a tick says today's puzzle is done. */
function GameTile({
  game,
  progress,
}: {
  game: ListedGame;
  progress: Progress;
}) {
  const { t } = useLanguage();
  const done = progress.state === 'done';
  const action = {
    new: t('Play'),
    started: t('Continue'),
    done: `${t('Done')} ${glyphs.selected}`,
  }[progress.state];

  return (
    <Button
      component="a"
      href={game.url}
      variant="default"
      fullWidth
      h={sizes.gameTile}
      px="xs"
      justify="flex-start"
      leftSection={<GameIcon game={game} size={sizes.gameIcon} />}
      rightSection={
        done && (
          <Text span fw={700} c="var(--mgk-success-text)">
            {glyphs.selected}
          </Text>
        )
      }
      aria-label={`${action}: ${game.name}`}
    >
      {game.name}
    </Button>
  );
}

/** On the result page, after the factsheet: the other games as tiles. */
export function MoreDailyGames() {
  const { t } = useLanguage();
  const games = useOtherGames();
  const heading = useId();
  if (!games.length) return null;

  return (
    <Card
      component="section"
      aria-labelledby={heading}
      withBorder
      w="100%"
      p="sm"
      ta="left"
    >
      <Text id={heading} component="h2" fw={700} size="sm" m={0}>
        {t('More daily games')}
      </Text>
      <Box
        component="ul"
        mt="xs"
        mb={0}
        p={0}
        style={{
          display: 'grid',
          gap: 'var(--mgk-gap)',
          gridTemplateColumns: `repeat(auto-fit, minmax(${sizes.gameTileMin}px, 1fr))`,
        }}
      >
        {games.map(({ game, progress }) => (
          <li key={game.id} style={{ listStyle: 'none' }}>
            <GameTile game={game} progress={progress} />
          </li>
        ))}
      </Box>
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
