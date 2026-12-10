import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology } from 'topojson-specification';
import { expect, test } from 'vitest';
import world from '../../src/stats/world-topo.json';

// The family draws Natural Earth's German point of view (DESIGN.md, "Borders").
const topo = world as unknown as Topology;
const { features } = feature(topo, topo.objects.countries!) as unknown as {
  features: { id: string; type: string; geometry: unknown }[];
};
const country = (id: string) => features.find((f) => f.id === id)!;

test('Kosovo and Taiwan are countries of their own', () => {
  expect(country('XK')).toBeDefined();
  expect(country('TW')).toBeDefined();
});

test('the codes are the ones the games use', () => {
  expect(country('EL')).toBeDefined(); // Greece, as in the EU's lists
  expect(country('GB')).toBeDefined();
  expect(country('UK')).toBeUndefined();
  expect(new Set(features.map((f) => f.id)).size).toBe(features.length);
});

test('Crimea is in Ukraine and K2 in Pakistan', () => {
  expect(geoContains(country('UA') as never, [34.1, 45.3])).toBe(true);
  expect(geoContains(country('RU') as never, [34.1, 45.3])).toBe(false);
  expect(geoContains(country('PK') as never, [76.5, 35.88])).toBe(true);
});
