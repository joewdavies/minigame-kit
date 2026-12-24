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

test('the dice stays grey under the pointer', async ({ page }) => {
  await open(page, 'light');
  const dice = page.getByRole('button', { name: 'Roll suggestion' });
  const colour = () => dice.evaluate((el) => getComputedStyle(el).color);
  const grey = await colour();
  await dice.hover();
  await page.waitForTimeout(300);
  expect(await colour()).toBe(grey);
});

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
    // A toast still open would be measured through the dialog's backdrop.
    await expect(page.locator('.mantine-Notification-root')).toHaveCount(0);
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

// Both other games are launched by this day.
const LATER = '2026-12-20';

async function openLater(
  page: Page,
  theme: 'light' | 'dark',
  saved: Record<string, string>,
) {
  await prepare(page, { day: `${LATER}T12:00:00+01:00`, theme });
  await page.addInitScript((values) => {
    for (const [key, value] of Object.entries(values)) {
      localStorage.setItem(key, value);
    }
  }, saved);
  await page.goto('./');
  const section = page
    .getByRole('region', { name: 'More daily games' })
    .first();
  await section.waitFor();
  await settle(page);
  return section;
}

test("more games: each shows today's state, those not played first", async ({
  page,
}) => {
  const section = await openLater(page, 'light', {
    [`statle:daily:${LATER}:state`]: '{"guessCount":3}',
    [`statle:daily:${LATER}:finished`]: 'won',
  });
  const links = section.getByRole('link');
  await expect(links).toHaveText([
    'Trainle',
    'Peakle',
    'Crossworld',
    'Statle✓',
  ]);
  await expect(links.first()).toHaveAccessibleName('Play: Trainle');
  await expect(links.last()).toHaveAccessibleName('Done ✓: Statle');
  await expect(links.first()).toHaveAttribute('href', '/trainle/');

  // A game played since the page was drawn shows when it is come back to.
  await page.evaluate((day) => {
    localStorage.setItem(`trainle:daily:${day}:state`, '{"guessCount":1}');
    window.dispatchEvent(new PageTransitionEvent('pageshow'));
  }, LATER);
  await expect(links).toHaveText([
    'Peakle',
    'Crossworld',
    'Trainle',
    'Statle✓',
  ]);
  await expect(links.nth(2)).toHaveAccessibleName('Continue: Trainle');
});

test('more games: the list comes from games.json', async ({ page }) => {
  await prepare(page, { day: `${LATER}T12:00:00+01:00`, theme: 'light' });
  const game = {
    id: 'riverle',
    name: 'Riverle',
    tagline: { en: 'Guess the river.' },
    url: '/riverle/',
    icon: '/riverle.png',
    storageKey: 'riverle',
    launchDate: LATER,
    maxGuesses: 5,
  };
  await page.route('**/games.json', (route) =>
    route.fulfill({
      json: {
        games: [game, { ...game, id: 'later', launchDate: '2027-01-01' }],
      },
    }),
  );
  await page.route('**/riverle.png', (route) => route.fulfill({ body: '' }));
  await page.goto('./');
  const section = page
    .getByRole('region', { name: 'More daily games' })
    .first();
  // The bundled list shows until games.json has loaded, so wait for one link.
  await expect(section.getByRole('link')).toHaveCount(1);
  await expect(section.getByRole('link')).toHaveAccessibleName('Play: Riverle');
});

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: more games`, async ({ page }) => {
    const section = await openLater(page, theme, {
      [`statle:daily:${LATER}:state`]: '{"guessCount":6}',
      [`statle:daily:${LATER}:finished`]: 'lost',
    });
    await expect(section).toHaveScreenshot(`${theme}-more-games.png`);
  });

  test(`${theme}: more games in Help & About`, async ({ page }) => {
    await openLater(page, theme, {});
    await page.getByRole('button', { name: 'Help & About' }).click();
    const dialog = page.getByRole('dialog', { name: 'Help & About' });
    await dialog.getByText('More games').scrollIntoViewIfNeeded();
    await dialog.getByRole('link', { name: 'GitHub' }).scrollIntoViewIfNeeded();
    await settle(page);
    await expect(dialog).toHaveScreenshot(`${theme}-help-more-games.png`);
  });

  test(`${theme}: recent games show flags`, async ({ page }) => {
    await open(page, theme);
    await page.getByRole('button', { name: 'Open stats' }).click();
    await page.locator('path.country').first().waitFor();
    const recent = page.getByRole('dialog').locator('ul[class*="history"]');
    await recent.scrollIntoViewIfNeeded();
    await expect(recent.locator('img')).toHaveCount(2);
    await settle(page);
    await expect(recent).toHaveScreenshot(`${theme}-recent-games.png`);
  });
}

test('the picker with our keyboard fits a small phone', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Only on touch screens');
  await page.setViewportSize({ width: 360, height: 640 });
  await prepare(page, { day: DAY, theme: 'light' });
  await page.goto('./?keyboard');
  const input = page.getByRole('combobox', { name: 'Country' });
  const dock = page.locator('.mgk-keyboard-dock');
  await expect(dock).toHaveCount(0);
  const box = async (locator: ReturnType<Page['locator']>) => {
    await expect(locator).toBeInViewport({ ratio: 1 });
    return (await locator.boundingBox())!;
  };
  const before = await box(input);
  await input.tap();
  await settle(page);
  const field = await box(input);
  // Nothing moves: the list is over the clues.
  expect(field).toEqual(before);
  const list = page.getByRole('listbox');
  const suggestions = await box(list);
  expect(suggestions.y + suggestions.height).toBeLessThanOrEqual(field.y);
  expect(field.y + field.height).toBeLessThanOrEqual((await box(dock)).y);

  // A finger scrolls the list: nothing is picked and all stays open.
  const cdp = await page.context().newCDPSession(page);
  const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y === undefined ? [] : [{ x: field.x + field.width / 2, y }],
    });
  const from = suggestions.y + suggestions.height - 20;
  await finger('touchStart', from);
  for (let i = 1; i <= 10; i++) await finger('touchMove', from - i * 10);
  await finger('touchEnd');
  // While the list still glides, a tap would only stop it.
  await settle(page);
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(dock).toBeVisible();

  for (const key of 'PERU') {
    await page.getByRole('button', { name: key, exact: true }).tap();
  }
  await expect(input).toHaveValue('peru');
  await settle(page);
  const option = await box(page.getByRole('option', { name: 'Peru' }));
  expect(option.y + option.height).toBeLessThanOrEqual(field.y);
  expect(await violations(page)).toEqual([]);

  // A toast covers neither the keys, the input nor the suggestions.
  await page.getByRole('button', { name: 'X', exact: true }).tap();
  await page.getByRole('button', { name: 'Guess', exact: true }).tap();
  const toast = page.locator('.mantine-Notification-root');
  await toast.waitFor();
  await settle(page);
  const message = await box(toast);
  expect(message.y).toBeGreaterThanOrEqual(field.y + field.height);
  expect(message.y + message.height).toBeLessThanOrEqual((await box(dock)).y);
  await expect(dock).toBeVisible();

  await page.getByRole('button', { name: 'Backspace' }).tap();
  await page.getByRole('option', { name: 'Peru' }).tap();
  await page.getByRole('button', { name: 'Guess', exact: true }).tap();
  await expect(dock).toHaveCount(0);

  // Holding backspace erases on.
  await input.tap();
  for (const key of 'PERU') {
    await page.getByRole('button', { name: key, exact: true }).tap();
  }
  const erase = await box(page.getByRole('button', { name: 'Backspace' }));
  const touchPoints = [
    { x: erase.x + erase.width / 2, y: erase.y + erase.height / 2 },
  ];
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints,
  });
  await expect(input).toHaveValue('');
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await expect(input).toBeFocused();

  // A tap elsewhere closes the keyboard and still does its job.
  await input.tap();
  await page.getByRole('button', { name: 'Roll suggestion' }).tap();
  await expect(input).not.toHaveValue('');
  await expect(dock).toBeVisible();
  await page.getByRole('button', { name: 'Help & About' }).tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(dock).toHaveCount(0);
});

test('an input low on the page moves to just above our keyboard', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Only on touch screens');
  await page.setViewportSize({ width: 360, height: 640 });
  await prepare(page, { day: DAY, theme: 'light' });
  await page.goto('./?keyboard');
  await page.addStyleTag({ content: 'main { padding-top: 280px; }' });
  const input = page.getByRole('combobox', { name: 'Country' });
  await input.tap();
  await settle(page);
  const field = (await input.boundingBox())!;
  const keys = (await page.locator('.mgk-keyboard-dock').boundingBox())!;
  expect(Math.round(keys.y - field.y - field.height)).toBe(8);
});

for (const language of ['en', 'es', 'fr', 'de']) {
  test(`${language}: the end popup's buttons show their whole labels`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('gallery-lang', value),
      language,
    );
    await prepare(page, { day: DAY, theme: 'light' });
    for (const width of [320, 360, 412]) {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('./?dialog');
      const buttons = page.locator('.mgk-end-actions button');
      await expect(buttons).toHaveCount(2);
      await settle(page);
      const clipped = await buttons
        .locator('.mantine-Button-label')
        .evaluateAll((labels) =>
          labels.filter((label) => label.scrollWidth > label.clientWidth),
        );
      expect(clipped).toEqual([]);
      if (language === 'en' && width === 412) {
        const [first, second] = await buttons.evaluateAll((all) =>
          all.map((button) => button.getBoundingClientRect().toJSON()),
        );
        expect(second.y).toBe(first.y);
        expect(second.width).toBeCloseTo(first.width, 0);
      }
    }
  });
}
