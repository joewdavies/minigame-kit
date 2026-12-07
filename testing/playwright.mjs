// Shared set-up for visual regression tests, used by the kit and every game.
import { expect, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const STYLE = fileURLToPath(new URL('./screenshot.css', import.meta.url));

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEUlEQVR4nGNkYPjPwMDAwAAABQYBAXOUN34AAAAASUVORK5CYII=',
  'base64',
);

/**
 * A Playwright config for screenshots: iPhone 13, Pixel 7 and desktop sizes,
 * pixel for pixel, with motion reduced. Baselines are per operating system.
 * Set PW_CHANNEL=msedge to use an installed browser.
 */
export function visualConfig({ port, path = '/', command, testDir }) {
  const url = `http://localhost:${port}${path}`;
  const device = (name) => ({
    ...devices[name],
    defaultBrowserType: 'chromium',
    channel: process.env.PW_CHANNEL,
  });
  return {
    testDir: testDir ?? 'tests/visual',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 1,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
    snapshotPathTemplate:
      '{testDir}/__screenshots__/{platform}/{projectName}/{arg}{ext}',
    expect: {
      toHaveScreenshot: { animations: 'disabled', maxDiffPixels: 0 },
    },
    use: {
      baseURL: url,
      timezoneId: 'Europe/Madrid',
      locale: 'en-GB',
      contextOptions: { reducedMotion: 'reduce' },
    },
    projects: [
      { name: 'iphone', use: device('iPhone 13') },
      { name: 'pixel', use: device('Pixel 7') },
      { name: 'desktop', use: device('Desktop Chrome') },
    ],
    webServer: {
      command: command ?? `npm run preview -- --port ${port} --strictPort`,
      url,
      reuseExistingServer: !process.env.CI,
    },
  };
}

/** Fix the clock and the theme, and stub images from other sites. */
export async function prepare(page, { day, theme }) {
  await page.clock.setFixedTime(new Date(day));
  // An empty list makes the kit show the one it ships with.
  await page.route('**/games.json', (route) =>
    route.fulfill({ json: { games: [] } }),
  );
  await page.route(/flagcdn\.com|buymeacoffee\.com/, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await page.addInitScript((scheme) => {
    localStorage.setItem('mantine-color-scheme-value', scheme);
  }, theme);
}

export const settle = (page) => page.waitForTimeout(900);

/** The smallest phone every screen must work on without scrolling. */
export const SMALL_PHONE = { width: 360, height: 640 };

/** Each element is wholly on screen with the page at its top. */
export async function expectWithoutScrolling(page, ...elements) {
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const element of elements) {
    await expect(element).toBeInViewport({ ratio: 1 });
  }
}

/** Toasts would otherwise vary with timing. */
export const hideToasts = (page) =>
  page.addStyleTag({
    content: '.mantine-Notifications-root { display: none !important; }',
  });

export async function shot(page, name, options = {}) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage: true,
    stylePath: STYLE,
    ...options,
  });
}
