import { useState } from 'react';
import {
  Button,
  Tooltip,
  Modal,
  Textarea,
  CopyButton,
  Group,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconShare3, IconClipboard, IconCheck } from '@tabler/icons-react';
import { useLanguage } from '../i18n/LanguageProvider';
import { durations } from '../tokens';

/** Share sheet on phones, else the clipboard, else a box to copy from. */
export function ShareButton({ text }: { text: string }) {
  const { t } = useLanguage();

  const [modalOpen, setModalOpen] = useState(false);

  const showCopiedToast = () =>
    notifications.show({
      color: 'green',
      message: t('Copied results to clipboard!'),
    });

  const share = async () => {
    // 1) Native Share if supported (mostly mobile)
    const canNativeShare =
      typeof navigator.share === 'function' &&
      /Mobi|Android|iPhone/i.test(navigator.userAgent);

    if (canNativeShare) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // continue to clipboard/modal
      }
    }

    // 2) Clipboard API on secure contexts
    const canClipboard =
      typeof navigator.clipboard?.writeText === 'function' &&
      window.isSecureContext;

    if (canClipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showCopiedToast();
        return;
      } catch {
        // continue to modal
      }
    }

    // 3) Fallback: show modal with the text + explicit copy button
    setModalOpen(true);
  };

  return (
    <>
      <Tooltip label={t('Share or copy result')} withArrow>
        <Button
          fullWidth
          onClick={share}
          leftSection={<IconShare3 size={18} />}
        >
          {t('Share result')}
        </Button>
      </Tooltip>

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('Copy your result')}
        size="md"
        centered
      >
        <Textarea
          value={text}
          readOnly
          autosize
          minRows={6}
          maxRows={12}
          styles={{ input: { fontFamily: 'monospace' } }}
        />
        <Group justify="space-between" mt="sm">
          <div style={{ fontSize: 12, opacity: 0.7 }}>
            {t(
              'Tip: Select and press Ctrl/Cmd+C if the Copy button doesn’t work.',
            )}
          </div>
          <CopyButton value={text} timeout={durations.copied}>
            {({ copied, copy }) => (
              <Button
                onClick={() => {
                  copy();
                  showCopiedToast();
                }}
                variant="light"
                leftSection={
                  copied ? <IconCheck size={16} /> : <IconClipboard size={16} />
                }
              >
                {copied ? t('Copied') : t('Copy')}
              </Button>
            )}
          </CopyButton>
        </Group>
      </Modal>
    </>
  );
}
