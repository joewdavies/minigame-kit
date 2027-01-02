import {
  Button,
  Flex,
  Image,
  Modal,
  Text,
  type ModalProps,
} from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { getFlagURL } from '../countries/flags';
import { MoreDailyGames } from '../games/MoreGames';
import type { GameStatus } from '../game/status';
import { useLanguage } from '../i18n/LanguageProvider';
import { durations } from '../tokens';

/**
 * The popup when a round ends: how it went, the family's other games, and Share.
 * It opens by itself once, after the last of the confetti, and not when a
 * finished game is opened again: the result on the page has all of it too.
 */
export function EndDialog({
  gameStatus,
  ready,
  resultRef,
  headline,
  flag,
  score,
  title,
  next,
  share,
  modal,
}: {
  gameStatus: GameStatus;
  /** The round ended in this visit and its last reveal is done. */
  ready: boolean;
  /** The result on the page, which the focus moves to on closing. */
  resultRef: RefObject<HTMLElement>;
  /** The big line: the answer. Already translated. */
  headline?: ReactNode;
  /** ISO 3166-1 alpha-2: that country's flag beside the headline, on a win. */
  flag?: string;
  /** The figure beside it, such as "3/6". */
  score?: ReactNode;
  /** In place of "You won!" or "Game over". */
  title?: ReactNode;
  /** What to play next in this game, above the other games. */
  next?: ReactNode;
  /** The game's share button. */
  share: ReactNode;
  modal?: Partial<ModalProps>;
}) {
  const { t } = useLanguage();
  const reducedMotion = useReducedMotion();
  const [opened, setOpened] = useState(false);
  const won = gameStatus === 'won';
  const wait = won && !reducedMotion ? durations.celebration : 0;

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setOpened(true), wait);
    return () => clearTimeout(timer);
    // Once a round: a change of setting afterwards must not open it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const close = () => setOpened(false);
  return (
    <Modal
      opened={opened}
      onClose={close}
      title={
        <Text span fz="1.4rem" fw={800}>
          {title ?? (won ? t('You won!') : t('Game over'))}
        </Text>
      }
      centered
      closeButtonProps={{ 'aria-label': t('Close'), size: 44 }}
      // What the player typed in is gone: on to the result.
      returnFocus={false}
      transitionProps={{
        onExited: () =>
          resultRef.current
            ?.querySelector<HTMLElement>('button, a')
            ?.focus({ preventScroll: true }),
      }}
      {...modal}
    >
      <Flex direction="column" gap="sm">
        {(headline || score) && (
          <Flex align="center" gap="sm">
            {won && flag && (
              <Image
                src={getFlagURL(flag)}
                // The name is right beside it.
                alt=""
                radius="sm"
                w={56}
                style={{
                  flex: 'none',
                  boxShadow: '0 2px 6px var(--mgk-flag-shadow)',
                }}
              />
            )}
            <Text
              flex={1}
              size="xl"
              fw={700}
              lh={1.25}
              style={{ overflowWrap: 'anywhere' }}
            >
              {headline}
            </Text>
            <Text fw={700}>{score}</Text>
          </Flex>
        )}
        {next}
        <MoreDailyGames />
        <Flex wrap="wrap" gap="var(--mgk-gap)" className="mgk-end-actions">
          <Button variant="default" px="xs" onClick={close}>
            {t('See result')}
          </Button>
          {share}
        </Flex>
      </Flex>
    </Modal>
  );
}
