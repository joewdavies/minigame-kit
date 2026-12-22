// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { WorldMap } from '../../src/stats/WorldMap';
import { colours } from '../../src/tokens';

beforeAll(() => {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  // jsdom has no layout: give the map a size so that it draws.
  Element.prototype.getBoundingClientRect = () =>
    ({ width: 400, height: 200 }) as DOMRect;
});
afterEach(cleanup);

const france = (container: HTMLElement) =>
  [...container.querySelectorAll('path')].find(
    (path) => path.textContent === 'France',
  )!;
const greenland = (container: HTMLElement) =>
  [...container.querySelectorAll('path')].find(
    (path) => path.textContent === 'Greenland',
  )!;

test('by default only fill attributes, with no styles', () => {
  const { container } = render(<WorldMap correctCodes={['FR']} />);
  expect(france(container).getAttribute('fill')).toBe(colours.mapWon);
  expect(greenland(container).getAttribute('fill')).toBe(colours.mapOther);
  expect(container.querySelector('path[style], path[stroke]')).toBeNull();
});

test('colours and borders can be CSS variables', () => {
  const { container } = render(
    <WorldMap
      correctCodes={['FR']}
      wonColor="var(--won)"
      otherColor="var(--other)"
      borderColor="var(--border)"
    />,
  );
  expect(france(container).style.fill).toBe('var(--won)');
  expect(greenland(container).style.fill).toBe('var(--other)');
  expect(france(container).style.stroke).toBe('var(--border)');
  expect(france(container).style.strokeWidth).toBe('0.5px');
});
