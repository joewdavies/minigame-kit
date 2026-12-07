// Mantine's own look, with the few colours that miss WCAG AA contrast (4.5:1)
// moved a step or two along Mantine's scales.
import { createTheme, type CSSVariablesResolver } from '@mantine/core';

export const theme = createTheme({
  // Dark mode already uses 8; light mode's default 6 is too pale under white.
  primaryShade: 8,
  components: {
    Notification: {
      styles: { description: { color: 'var(--mantine-color-dimmed)' } },
    },
  },
});

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-green-filled': 'var(--mgk-success-fill)',
    '--mantine-color-dimmed': 'var(--mantine-color-gray-7)',
    '--mantine-color-blue-light-color': 'var(--mantine-color-blue-9)',
    '--mantine-color-red-light-color': 'var(--mantine-color-red-9)',
  },
  dark: {
    '--mantine-color-green-filled': 'var(--mgk-success-fill)',
    '--mantine-color-dimmed': 'var(--mantine-color-dark-1)',
  },
});
