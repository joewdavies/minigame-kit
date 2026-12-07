import { test } from '@playwright/test';
import { prepare, settle, shot } from '@joewdavies/minigame-kit/playwright';

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: first load`, async ({ page }) => {
    await prepare(page, { day: '2026-02-10T12:00:00+01:00', theme });
    await page.goto('./');
    await page.getByRole('combobox', { name: 'Country' }).waitFor();
    await settle(page);
    await shot(page, `${theme}-load`);
  });
}
