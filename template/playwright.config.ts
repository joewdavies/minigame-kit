import { defineConfig } from '@playwright/test';
import { visualConfig } from '@joewdavies/minigame-kit/playwright';

export default defineConfig(visualConfig({ port: 4330, path: '/my-game/' }));
