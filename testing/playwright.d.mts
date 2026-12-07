import type { Locator, Page, PlaywrightTestConfig } from '@playwright/test';

export declare const SMALL_PHONE: { width: number; height: number };
export declare function expectWithoutScrolling(
  page: Page,
  ...elements: Locator[]
): Promise<void>;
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
