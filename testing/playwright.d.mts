import type { Page, PlaywrightTestConfig } from '@playwright/test';

export function visualConfig(options: {
  port: number;
  path?: string;
  command?: string;
  testDir?: string;
}): PlaywrightTestConfig;
export function prepare(
  page: Page,
  options: { day: string; theme: 'light' | 'dark' },
): Promise<void>;
export function settle(page: Page): Promise<void>;
export function hideToasts(page: Page): Promise<unknown>;
export function shot(
  page: Page,
  name: string,
  options?: Record<string, unknown>,
): Promise<void>;
