import { expect, test, type Page } from '@playwright/test';
import { prepare, settle, shot } from '../../testing/playwright.mjs';

const DAY = '2026-02-10T12:00:00+01:00';

const HISTORY = {
  v: 1,
  items: [
    ['2026-02-08', 'FR', 'France', 'won', 3],
    ['2026-02-09', 'BR', 'Brazil', 'lost', 6],
  ].map(([date, countryCode, countryName, result, guessCount], i) => ({
    date,
    countryCode,
    countryName,
    result,
    guessCount,
    guesses: Array(guessCount as number).fill('Chad'),
    finishedAt: 1_700_000_000_000 + i,
  })),
};

async function open(page: Page, theme: 'light' | 'dark') {
  await prepare(page, { day: DAY, theme });
  await page.addInitScript(
    (history) => localStorage.setItem('galleryHistory.v1', history),
    JSON.stringify(HISTORY),
  );
  await page.goto('./');
  await page.getByRole('textbox', { name: 'Country' }).waitFor();
  await settle(page);
}

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: components`, async ({ page }) => {
    await open(page, theme);
    await shot(page, `${theme}-components`);
  });

  for (const [name, button] of [
    ['help', 'Help & About'],
    ['stats', 'Open stats'],
  ] as const) {
    test(`${theme}: ${name}`, async ({ page }) => {
      await open(page, theme);
      await page.getByRole('button', { name: button }).click();
      await settle(page);
      await shot(page, `${theme}-${name}`);
    });
  }
}

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: a toast sits at the bottom`, async ({ page }) => {
    await open(page, theme);
    await page.getByRole('button', { name: 'Guess', exact: true }).click();
    await page.getByText('No country selected').waitFor();
    await settle(page);
    await shot(page, `${theme}-toast`, { fullPage: false });
  });
}

// A test browser has no on-screen keyboard, so report one covering 300px.
test('a toast stays above the on-screen keyboard', async ({ page }) => {
  await page.addInitScript(() => {
    const viewport = new EventTarget();
    Object.defineProperties(viewport, {
      height: { get: () => window.innerHeight - 300 },
      offsetTop: { get: () => 0 },
    });
    Object.defineProperty(window, 'visualViewport', { value: viewport });
  });
  await open(page, 'light');
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  const toast = page.locator('.mantine-Notification-root');
  await toast.waitFor();
  await settle(page);
  const box = (await toast.boundingBox())!;
  const height = await page.evaluate(() => window.innerHeight);
  expect(box.y + box.height).toBeLessThanOrEqual(height - 300);
  expect(box.y + box.height).toBeGreaterThan(height - 340);
});
