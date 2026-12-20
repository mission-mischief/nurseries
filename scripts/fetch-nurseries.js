import fetch from 'node-fetch';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'fs';

const OVERPASS_MIRRORS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

// Bounding boxes per state [south, west, north, east]
const STATE_BBOXES = [
  { state: 'AL', bbox: [30.1,-88.5,35.0,-84.9] },
  { state: 'AK', bbox: [54.5,-163.0,71.5,-129.0] },
  { state: 'AZ', bbox: [31.3,-114.8,37.0,-109.0] },
  { state: 'AR', bbox: [33.0,-94.6,36.5,-89.6] },
  { state: 'CA', bbox: [32.5,-124.5,42.0,-114.1] },
  { state: 'CO', bbox: [36.9,-109.1,41.0,-102.0] },
  { state: 'CT', bbox: [40.9,-73.7,42.1,-71.8] },
  { state: 'DE', bbox: [38.4,-75.8,39.8,-75.0] },
  { state: 'FL', bbox: [24.4,-87.6,31.0,-80.0] },
  { state: 'GA', bbox: [30.4,-85.6,35.0,-80.8] },
  { state: 'HI', bbox: [18.9,-160.3,22.2,-154.8] },
  { state: 'ID', bbox: [41.9,-117.2,49.0,-111.0] },
  { state: 'IL', bbox: [36.9,-91.5,42.5,-87.0] },
  { state: 'IN', bbox: [37.7,-88.1,41.8,-84.8] },
  { state: 'IA', bbox: [40.4,-96.6,43.5,-90.1] },
  { state: 'KS', bbox: [36.9,-102.1,40.0,-94.6] },
  { state: 'KY', bbox: [36.5,-89.6,39.1,-81.9] },
  { state: 'LA', bbox: [28.9,-94.0,33.0,-88.8] },
  { state: 'ME', bbox: [43.0,-71.1,47.5,-66.9] },
  { state: 'MD', bbox: [37.9,-79.5,39.7,-75.0] },
  { state: 'MA', bbox: [41.2,-73.5,42.9,-69.9] },
  { state: 'MI', bbox: [41.7,-90.4,48.3,-82.4] },
  { state: 'MN', bbox: [43.5,-97.2,49.4,-89.5] },
  { state: 'MS', bbox: [30.1,-91.7,35.0,-88.1] },
  { state: 'MO', bbox: [35.9,-95.8,40.6,-89.1] },
  { state: 'MT', bbox: [44.3,-116.0,49.0,-104.0] },
  { state: 'NE', bbox: [39.9,-104.1,43.0,-95.3] },
  { state: 'NV', bbox: [35.0,-120.0,42.0,-114.0] },
  { state: 'NH', bbox: [42.7,-72.6,45.3,-70.6] },
  { state: 'NJ', bbox: [38.9,-75.6,41.4,-73.9] },
  { state: 'NM', bbox: [31.3,-109.1,37.0,-103.0] },
  { state: 'NY', bbox: [40.5,-79.8,45.0,-71.9] },
  { state: 'NC', bbox: [33.8,-84.3,36.6,-75.5] },
  { state: 'ND', bbox: [45.9,-104.1,49.0,-96.6] },
  { state: 'OH', bbox: [38.4,-84.8,42.0,-80.5] },
  { state: 'OK', bbox: [33.6,-103.0,37.0,-94.4] },
  { state: 'OR', bbox: [41.9,-124.6,46.3,-116.5] },
  { state: 'PA', bbox: [39.7,-80.5,42.3,-74.7] },
  { state: 'RI', bbox: [41.1,-71.9,42.0,-71.1] },
  { state: 'SC', bbox: [32.0,-83.4,35.2,-78.5] },
  { state: 'SD', bbox: [42.5,-104.1,45.9,-96.4] },
  { state: 'TN', bbox: [34.9,-90.3,36.7,-81.6] },
  { state: 'TX', bbox: [25.8,-106.6,36.5,-93.5] },
  { state: 'UT', bbox: [36.9,-114.1,42.0,-109.0] },
  { state: 'VT', bbox: [42.7,-73.4,45.0,-71.5] },
  { state: 'VA', bbox: [36.5,-83.7,39.5,-75.2] },
  { state: 'WA', bbox: [45.5,-124.8,49.0,-116.9] },
  { state: 'WV', bbox: [37.2,-82.6,40.6,-77.7] },
  { state: 'WI', bbox: [42.5,-92.9,47.1,-86.8] },
  { state: 'WY', bbox: [40.9,-111.1,45.0,-104.1] },
  { state: 'PR', bbox: [17.9,-65.1,18.6,-64.5] },
];

// Known chains to exclude — we want independent nurseries only
const CHAIN_NAMES = new Set([
  'the home depot', 'home depot', 'lowe\'s', 'lowes', 'walmart', 'target',
  'costco', 'ace hardware', 'true value', 'menards',
  'armstrong garden centers', 'armstrong garden center',
  'pike nurseries', 'pike nursery',
  'calloway\'s nursery', 'calloways nursery',
  'summerwinds nursery', 'summerwinds',
  'walter andersen nursery',
  'moon valley nurseries', 'moon valley nursery',
  'color spot nurseries',
  'hicks nurseries',
  'johnson\'s nursery', 'johnsons nursery',
]);

function isChain(name) {
  return CHAIN_NAMES.has((name || '').toLowerCase().trim());
}

function slugify(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function buildQuery(bbox) {
  const b = bbox.join(',');
  return `[out:json][timeout:60];
(
  node["shop"="garden_centre"](${b});
  way["shop"="garden_centre"](${b});
  node["shop"="nursery"](${b});
  way["shop"="nursery"](${b});
  node["landuse"="plant_nursery"]["name"](${b});
);
out center tags;`;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function queryOverpass(query) {
  for (const mirror of OVERPASS_MIRRORS) {
    try {
      const res = await fetch(mirror, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('json')) return res.json();
    } catch { /* try next mirror */ }
  }
  throw new Error('All Overpass mirrors failed');
}

// Load checkpoint if exists
function loadCheckpoint() {
  const path = 'data/nurseries.json';
  if (existsSync(path)) {
    const stores = JSON.parse(readFileSync(path, 'utf8'));
    // Infer done states from IDs
    const doneStates = new Set(stores.map(s => s.state).filter(Boolean));
    console.log(`Resuming — ${stores.length} nurseries, ${doneStates.size} states done`);
    return { stores, doneStates };
  }
  return { stores: [], doneStates: new Set() };
}

async function main() {
  mkdirSync('data', { recursive: true });

  const { stores, doneStates } = loadCheckpoint();
  const seen = new Set(stores.map(s => s.osmId).filter(Boolean));
  const today = new Date().toISOString().slice(0, 10);

  for (let i = 0; i < STATE_BBOXES.length; i++) {
    const { state, bbox } = STATE_BBOXES[i];

    if (doneStates.has(state)) continue;

    process.stdout.write(`[${i + 1}/${STATE_BBOXES.length}] ${state}... `);

    try {
      const json = await queryOverpass(buildQuery(bbox));
      let added = 0;

      for (const el of json.elements) {
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (!lat || !lng) continue;

        const name = el.tags?.name || '';
        if (!name) continue;
        if (isChain(name)) continue;

        const osmId = `osm_${el.type}_${el.id}`;
        if (seen.has(osmId)) continue;
        seen.add(osmId);

        const addrState = el.tags?.['addr:state'] || state;
        const city      = el.tags?.['addr:city'] || null;
        const street    = el.tags?.['addr:street']
          ? `${el.tags['addr:housenumber'] || ''} ${el.tags['addr:street']}`.trim()
          : null;

        stores.push({
          id:          `nursery_${slugify(addrState)}_${slugify(city)}_${slugify(name)}_${String(el.id).slice(-6)}`,
          name,
          type:        'nursery',
          address:     street,
          city,
          state:       addrState,
          zip:         el.tags?.['addr:postcode'] || null,
          lat,
          lng,
          website:     el.tags?.website || null,
          phone:       el.tags?.phone || null,
          verified:    false,
          active:      true,
          flagged:     false,
          flagCount:   0,
          ratingAvg:   null,
          ratingCount: 0,
          osmId,
          lastUpdated: today,
        });
        added++;
      }

      console.log(`${added} nurseries`);
    } catch (e) {
      console.log(`FAILED — ${e.message}`);
    }

    // Checkpoint after every state
    writeFileSync('data/nurseries.json', JSON.stringify(stores, null, 2));

    if (i < STATE_BBOXES.length - 1) await sleep(10000);
  }

  writeFileSync('data/nurseries.json', JSON.stringify(stores, null, 2));
  console.log(`\nDone. ${stores.length} independent nurseries written to data/nurseries.json`);
}

main().catch(err => { console.error(err); process.exit(1); });
