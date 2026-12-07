// Mantine's own look, in the family's brand colour, with the few greys and
// colours that miss WCAG AA contrast (4.5:1) moved along Mantine's scales.
import {
  createTheme,
  defaultVariantColorsResolver,
  type CSSVariablesResolver,
  type VariantColorsResolver,
} from '@mantine/core';
import { brandShades } from './tokens';

// White on the brand, except on dark mode's lighter teal, where it is dark.
const variantColorResolver: VariantColorsResolver = (input) => {
  const resolved = defaultVariantColorsResolver(input);
  const color = input.color ?? input.theme.primaryColor;
  return input.variant === 'filled' && color === 'brand'
    ? { ...resolved, color: 'var(--mgk-on-brand)' }
    : resolved;
};

export const theme = createTheme({
  colors: { brand: brandShades },
  primaryColor: 'brand',
  // Dark mode already uses 8; light mode's default 6 is too pale under white.
  primaryShade: 8,
  variantColorResolver,
  components: {
    Notification: {
      styles: { description: { color: 'var(--mantine-color-dimmed)' } },
    },
  },
});

const brand = (shade: number) => `var(--mantine-color-brand-${shade})`;

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-green-filled': 'var(--mgk-success-fill)',
    '--mantine-color-dimmed': 'var(--mantine-color-gray-7)',
    '--mantine-color-brand-light-color': brand(9),
    '--mantine-color-red-light-color': 'var(--mantine-color-red-9)',
    '--mantine-primary-color-contrast': 'var(--mgk-on-brand)',
  },
  dark: {
    '--mantine-color-green-filled': 'var(--mgk-success-fill)',
    '--mantine-color-dimmed': 'var(--mantine-color-dark-1)',
    // The lighter teal: the logo's own is too dim on a dark background.
    '--mantine-color-brand-filled': brand(4),
    '--mantine-color-brand-filled-hover': brand(3),
    '--mantine-color-brand-outline': brand(4),
    '--mantine-color-brand-text': brand(4),
    '--mantine-color-brand-light-color': brand(2),
    '--mantine-color-anchor': brand(4),
    '--mantine-primary-color-contrast': 'var(--mgk-on-brand)',
  },
});
