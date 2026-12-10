// Builds src/stats/world-topo.json, the world map of the statistics page and
// Statle's globe, from Natural Earth's German point of view (see DESIGN.md,
// "Borders"). Natural Earth is public domain.
// Run: npm run build:world-topo [path to ne_10m_admin_0_countries_deu.geojson]
import { readFileSync, writeFileSync } from 'node:fs';
import { quantize } from 'topojson-client';
import { topology } from 'topojson-server';
import { presimplify, quantile, simplify } from 'topojson-simplify';

const URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries_deu.geojson';
const source = process.argv[2];
const geojson = source
  ? JSON.parse(readFileSync(source, 'utf8'))
  : await (await fetch(URL)).json();

// The code the games use for a country is ISO 3166-1 alpha-2, except Greece,
// which is EL as in the EU's lists.
const OVERRIDES = { GRC: 'EL' };

const byId = new Map();
for (const { properties: p, geometry } of geojson.features) {
  const a3 = p.ISO_A3_EH !== '-99' ? p.ISO_A3_EH : p.ADM0_A3;
  const id = OVERRIDES[a3] ?? p.ISO_A2_EH;
  // Leave out areas with no code of their own (military bases, reefs).
  if (!/^[A-Z]{2}$/.test(id)) continue;
  const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const known = byId.get(id);
  // A country's outlying territories (Clipperton for France) join its feature.
  if (known) {
    known.geometry.coordinates.push(...polygons);
    continue;
  }
  byId.set(id, {
    type: 'Feature',
    id,
    properties: {
      CNTR_ID: id,
      ISO3_CODE: a3,
      CNTR_NAME: p.NAME,
      NAME_ENGL: p.NAME_EN ?? p.NAME,
      NAME_FREN: p.NAME_FR,
      NAME_GERM: p.NAME_DE,
    },
    geometry: { type: 'MultiPolygon', coordinates: [...polygons] },
  });
}
const features = [...byId.values()];

let topo = topology({
  countries: { type: 'FeatureCollection', features },
});
topo = presimplify(topo);
// Keep this share of the points: enough for a world map and a globe.
topo = simplify(topo, quantile(topo, Number(process.env.KEEP ?? 0.02)));
topo = quantize(topo, 1e4);

writeFileSync('src/stats/world-topo.json', JSON.stringify(topo));
console.log(`${features.length} countries`);
