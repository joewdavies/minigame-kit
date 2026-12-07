import { defineConfig } from '@playwright/test';
import { visualConfig } from './testing/playwright.mjs';

export default defineConfig(
  visualConfig({ port: 4322, command: 'npm run preview -- --port 4322' }),
);
