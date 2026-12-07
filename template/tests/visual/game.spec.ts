import { test } from '@playwright/test';
import {
  expectWithoutScrolling,
  prepare,
  settle,
  shot,
  SMALL_PHONE,
} from '@joewdavies/minigame-kit/playwright';

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: first load`, async ({ page }) => {
    await prepare(page, { day: '2026-02-10T12:00:00+01:00', theme });
    await page.goto('./');
    await page.getByRole('combobox', { name: 'Country' }).waitFor();
    await settle(page);
    await shot(page, `${theme}-load`);
  });
}

test('on a small phone nothing needed is below the screen', async ({
  page,
}) => {
  await page.setViewportSize(SMALL_PHONE);
  await page.goto('./');
  const input = page.getByRole('combobox', { name: 'Country' });
  await expectWithoutScrolling(page, page.getByText('Clues'), input);

  // Six guesses end the game, however they fall.
  for (const name of ['Chad', 'Peru', 'Nepal', 'Cuba', 'Fiji', 'Togo']) {
    const share = page.getByRole('button', { name: 'Share result' });
    if (await share.isVisible()) break;
    await input.fill(name);
    await input.press('Escape');
    await page.getByRole('button', { name: 'Guess', exact: true }).click();
    await page.getByText(name, { exact: true }).waitFor();
  }
  await expectWithoutScrolling(
    page,
    page.getByRole('region', { name: 'Game result' }).getByRole('heading'),
    page.getByRole('button', { name: 'Share result' }),
  );
});
