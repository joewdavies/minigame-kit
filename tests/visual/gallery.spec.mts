import AxeBuilder from '@axe-core/playwright';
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
  await page.getByRole('combobox', { name: 'Country' }).waitFor();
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
      if (name === 'stats')
        await page.locator('path.country').first().waitFor();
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

const violations = async (page: Page) =>
  (
    await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
  ).violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.failureSummary}`),
  );

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: passes an accessibility check`, async ({ page }) => {
    await open(page, theme);
    // The gallery is a catalogue, not a page of a game.
    expect(await violations(page)).toEqual([]);
    await page.getByRole('combobox', { name: 'Country' }).fill('a');
    await settle(page);
    expect(await violations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Guess', exact: true }).click();
    await settle(page);
    expect(await violations(page)).toEqual([]);
    for (const button of ['Help & About', 'Open stats']) {
      await page.getByRole('button', { name: button }).click();
      await settle(page);
      expect(await violations(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
    }
  });
}

test('arrow keys scroll through the whole suggestion list', async ({
  page,
}) => {
  await open(page, 'light');
  const input = page.getByRole('combobox', { name: 'Country' });
  await input.click();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  for (let i = 0; i < 20; i++) await input.press('ArrowDown');
  await expect(page.getByRole('option', { selected: true })).toBeInViewport();
});

test('the first visit follows the system; a chosen theme wins', async ({
  page,
}) => {
  const html = page.locator('html');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  await expect(html).toHaveAttribute('data-mantine-color-scheme', 'dark');
  await page.getByRole('button', { name: 'Toggle color scheme' }).click();
  await expect(html).toHaveAttribute('data-mantine-color-scheme', 'light');
  await page.reload();
  await expect(html).toHaveAttribute('data-mantine-color-scheme', 'light');
});

test('the result card shows the flag as a thumbnail', async ({ page }) => {
  await open(page, 'light');
  const box = await page
    .getByRole('img', { name: 'Belarus flag' })
    .boundingBox();
  expect(box!.width).toBe(72);
});

// German, Spanish and French have longer words than English.
for (const [language, open_, title] of [
  ['en', 'Open stats', 'Statistics'],
  ['es', 'Abrir estadísticas', 'Estadísticas'],
  ['fr', 'Ouvrir les statistiques', 'Statistiques'],
  ['de', 'Statistik öffnen', 'Statistik'],
] as const) {
  test(`${language}: the four figures line up on a small phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.addInitScript(
      (value) => localStorage.setItem('gallery-lang', value),
      language,
    );
    await prepare(page, { day: DAY, theme: 'light' });
    await page.goto('./');
    await page.getByRole('button', { name: open_ }).click();
    const cards = page
      .getByRole('dialog', { name: title })
      .locator('[class*="summary"] > *');
    await expect(cards).toHaveCount(4);
    await settle(page);
    const sizes = await cards.evaluateAll((all) =>
      all.map((card) => {
        const label = card.querySelectorAll('p')[1]!;
        return {
          top: card.getBoundingClientRect().top,
          lines: Math.round(
            label.getBoundingClientRect().height /
              parseFloat(getComputedStyle(label).lineHeight),
          ),
        };
      }),
    );
    expect(new Set(sizes.map((size) => size.top)).size).toBe(1);
    expect(sizes.map((size) => size.lines)).toEqual([1, 1, 1, 1]);
  });
}
