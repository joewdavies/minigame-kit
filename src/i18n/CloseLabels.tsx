// Mantine's close buttons have no name. Give every one a translated one.
import { MantineThemeProvider } from '@mantine/core';
import { useLanguage } from './LanguageProvider';

export function CloseLabels({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const close = { 'aria-label': t('Close') };
  return (
    <MantineThemeProvider
      theme={{
        components: {
          Modal: { defaultProps: { closeButtonProps: close } },
          Notification: { defaultProps: { closeButtonProps: close } },
        },
      }}
    >
      {children}
    </MantineThemeProvider>
  );
}
