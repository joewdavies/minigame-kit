import { ActionIcon, Box, Flex, Menu, Tooltip } from '@mantine/core';
import { IconLanguage } from '@tabler/icons-react';
import { useGameConfig } from '../game/config';
import { glyphs } from '../glyphs';
import { useLanguage } from '../i18n/LanguageProvider';
import { sizes } from '../tokens';
import { Logo } from './Logo';
import { ModeToggle } from './ModeToggle';

const languages = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
] as const;

type Props = {
  /** The Help & About button and modal. */
  help: React.ReactNode;
  /** The statistics button and modal. */
  stats: React.ReactNode;
  /**
   * Beside the title, a button that opens the choice of editions. With the class
   * `mgk-switcher` the whole logo is its target.
   */
  switcher?: React.ReactNode;
};

/** Help, stats · logo · language, theme. No other items. */
export function Header({ help, stats, switcher }: Props) {
  const { language, languages: offered, setLanguage, t } = useLanguage();
  const { id } = useGameConfig();

  return (
    <Box
      w="100%"
      className={`mgk-navbar ${id}-navbar`}
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
        alignItems: 'center',
      }}
    >
      <Flex gap={6} justify="flex-start">
        {help}
        {stats}
      </Flex>
      <Logo switcher={switcher} />
      <Flex gap={6} justify="flex-end">
        {offered.length > 1 && (
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <Tooltip label={t('Change language')} withArrow>
                <ActionIcon
                  size={sizes.headerButton}
                  variant="default"
                  aria-label={t('Change language')}
                >
                  <IconLanguage size={sizes.headerIcon} stroke={1.5} />
                </ActionIcon>
              </Tooltip>
            </Menu.Target>
            <Menu.Dropdown>
              {languages
                .filter(({ code }) => offered.includes(code))
                .map(({ code, label }) => (
                  <Menu.Item
                    key={code}
                    onClick={() => setLanguage(code)}
                    rightSection={language === code ? glyphs.selected : null}
                    aria-current={language === code ? 'true' : undefined}
                  >
                    {label}
                  </Menu.Item>
                ))}
            </Menu.Dropdown>
          </Menu>
        )}
        <ModeToggle />
      </Flex>
    </Box>
  );
}
