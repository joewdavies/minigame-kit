import { Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageProvider';
import { msUntilLocalReset } from '../logic/daily';
import { durations } from '../tokens';

const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((part) => String(Math.floor(part)).padStart(2, '0'))
    .join(':');
};

/** Time left until the next puzzle, at local midnight. */
export function NextPuzzleCountdown() {
  const { t } = useLanguage();
  const [left, setLeft] = useState(() => msUntilLocalReset());

  useEffect(() => {
    const timer = window.setInterval(
      () => setLeft(msUntilLocalReset()),
      durations.countdownTick,
    );
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Text size="sm" c="dimmed" role="timer">
      {t('Next puzzle in')}{' '}
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{clock(left)}</span>
    </Text>
  );
}
