import cx from 'clsx';
import {
  ActionIcon,
  useMantineColorScheme,
  useComputedColorScheme,
  Group,
} from '@mantine/core';
import { IconSun, IconSnowflake, IconMoon } from '@tabler/icons-react';
import { sizes } from '../tokens';
import classes from './ModeToggle.module.css';
import { useChristmas } from '../christmas/ChristmasProvider';
import { useLanguage } from '../i18n/LanguageProvider';

export function ModeToggle() {
  const { setColorScheme } = useMantineColorScheme();
  const { t } = useLanguage();
  const { christmas } = useChristmas();
  const computedColorScheme = useComputedColorScheme('light', {
    getInitialValueInEffect: true,
  });

  return (
    <Group justify="center">
      <ActionIcon
        onClick={() =>
          setColorScheme(computedColorScheme === 'light' ? 'dark' : 'light')
        }
        variant="default"
        size={sizes.headerButton}
        aria-label={t('Toggle color scheme')}
      >
        <IconSun className={cx(classes.icon, classes.light)} stroke={1.5} />
        {christmas ? (
          <IconSnowflake
            className={cx(classes.icon, classes.dark)}
            stroke={1.5}
          />
        ) : (
          <IconMoon className={cx(classes.icon, classes.dark)} stroke={1.5} />
        )}
      </ActionIcon>
    </Group>
  );
}
