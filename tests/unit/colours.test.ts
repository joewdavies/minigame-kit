import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { brandShades } from '../../src/tokens';

// The pairings an automated check cannot see: hovers, focus rings and the
// winning row's text over its halo. Mantine's greys are written out.
const WHITE = '#ffffff';
const DARK_PAGE = '#242424';
const DARK_CARD = '#2e2e2e';
const LIME_0 = '#f4fce3';

const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (high + 0.05) / (low + 0.05);
};

const hue = (hex: string) => {
  const [r, g, b] = channels(hex) as [number, number, number];
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  const sector =
    max === r
      ? ((g - b) / span) % 6
      : max === g
        ? (b - r) / span + 2
        : (r - g) / span + 4;
  return (sector * 60 + 360) % 360;
};

const css = readFileSync('src/styles/tokens.css', 'utf8');
/** A token's value in light (first) and dark (last) mode. */
const token = (name: string) => {
  const found = [...css.matchAll(new RegExp(`${name}: (#[0-9a-f]{6});`, 'g'))];
  return { light: found[0]![1]!, dark: found.at(-1)![1]! };
};

const brand = token('--mgk-brand');
const onBrand = token('--mgk-on-brand');
const success = token('--mgk-success-fill').light;
const successText = token('--mgk-success-text');

describe('the brand colour', () => {
  test('is the logo colour, with a lighter teal in dark mode', () => {
    expect(brand).toEqual({ light: '#006e5c', dark: '#2bb3a0' });
    expect(brandShades[8]).toBe(brand.light);
    expect(brandShades[4]).toBe(brand.dark);
  });

  test.each([
    ['button text', onBrand.light, brand.light],
    ['button text, hovered', onBrand.light, brandShades[9]],
    ['button text in the dark', onBrand.dark, brand.dark],
    ['button text in the dark, hovered', onBrand.dark, brandShades[3]],
    ['links and focus rings', brand.light, WHITE],
    ['links and focus rings in the dark', brand.dark, DARK_PAGE],
    ['links on a dark card', brand.dark, DARK_CARD],
    ['white on the winning green', WHITE, success],
    ['winning row text', success, LIME_0],
    ['"You won!"', successText.light, WHITE],
    ['"You won!" on a dark card', successText.dark, DARK_CARD],
  ])('%s passes 4.5:1', (_, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  test('cannot be mistaken for the correct-guess green', () => {
    expect(Math.abs(hue(brand.light) - hue(success))).toBeGreaterThan(60);
  });
});
