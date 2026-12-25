import { Anchor, Text, Title } from '@mantine/core';
import { Fragment, useId } from 'react';
import { useOtherGames } from '../games/useOtherGames';
import { useLanguage } from '../i18n/LanguageProvider';
import { useGameConfig } from './config';

/** What the game is, for newcomers and search engines, with the other games. */
export function AboutGame({ text }: { text: string[] }) {
  const { t } = useLanguage();
  const { name } = useGameConfig();
  const games = useOtherGames();
  const id = useId();
  return (
    <section className="mgk-about" aria-labelledby={id}>
      <Title id={id} order={1} size="h5">
        {t('About {name}').replace('{name}', name)}
      </Title>
      {text.map((paragraph) => (
        <Text key={paragraph} size="sm" c="dimmed" mt={6}>
          {paragraph}
        </Text>
      ))}
      <Title order={2} size="h5" mt="md">
        {t('More daily games')}
      </Title>
      <Text size="sm" c="dimmed" mt={6}>
        {games.map(({ game }, i) => (
          <Fragment key={game.id}>
            {i > 0 && ' · '}
            <Anchor href={game.url} underline="always">
              {game.name}
            </Anchor>
          </Fragment>
        ))}
      </Text>
    </section>
  );
}
