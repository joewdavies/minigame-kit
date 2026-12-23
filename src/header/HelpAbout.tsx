import {
  ActionIcon,
  Button,
  Divider,
  Flex,
  Modal,
  Switch,
  Text,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconBrandGithub,
  IconCoffee,
  IconQuestionMark,
} from '@tabler/icons-react';
import { useChristmas } from '../christmas/ChristmasProvider';
import { useGameConfig } from '../game/config';
import { MoreGamesList } from '../games/MoreGames';
import { sizes } from '../tokens';
import { useLanguage } from '../i18n/LanguageProvider';

type Props = {
  /** How to play, as a column of `Text` and example rows. */
  rules: React.ReactNode;
  /** Credits, data sources and privacy, as `Text` paragraphs. */
  about: React.ReactNode;
  /** Who made the game, handwritten at the foot: "by Joseph Davies". */
  credits?: string;
};

/** The only place a game explains itself. It never opens by itself. */
export function HelpAbout({ rules, about, credits }: Props) {
  const [opened, { open, close }] = useDisclosure(false);
  const { t } = useLanguage();
  const { repoUrl } = useGameConfig();
  const { inSeason, christmas, setDecorations } = useChristmas();

  return (
    <>
      <Modal
        opened={opened}
        onClose={close}
        title={t('Help & About')}
        size={'lg'}
        styles={{
          title: {
            fontWeight: 500,
          },
        }}
      >
        <Flex direction={'column'} gap={16}>
          {inSeason && (
            <>
              <Switch
                label={t('Christmas decorations')}
                description={t('Show seasonal decorations and effects.')}
                checked={christmas}
                onChange={(event) =>
                  setDecorations(event.currentTarget.checked)
                }
              />
              <Divider />
            </>
          )}
          {rules}
          <Divider />
          <Text fw={600}>{t('About')}</Text>
          {about}
          <MoreGamesList />
          <Flex justify="center" wrap="wrap" gap="xs">
            {/* Drawn here, not their image: sharp, translated, no request. */}
            <Button
              component="a"
              href="https://www.buymeacoffee.com/joewdavies"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t('Buy Me A Coffee')} — Joe W Davies`}
              color="var(--mgk-coffee)"
              c="var(--mgk-on-coffee)"
              leftSection={<IconCoffee size={20} stroke={1.75} />}
            >
              {t('Buy Me A Coffee')}
            </Button>
            {repoUrl && (
              <Button
                component="a"
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="default"
                leftSection={<IconBrandGithub size={20} stroke={1.75} />}
              >
                GitHub
              </Button>
            )}
          </Flex>
          {credits && <Text className="mgk-credits">{credits}</Text>}
        </Flex>
      </Modal>
      <Tooltip label={t('Help & About')} withArrow>
        <ActionIcon
          onClick={open}
          size={sizes.headerButton}
          variant="default"
          aria-label={t('Help & About')}
        >
          <IconQuestionMark size={sizes.headerIcon} stroke={1.5} />
        </ActionIcon>
      </Tooltip>
    </>
  );
}
