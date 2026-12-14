#!/usr/bin/env node
/**
 * render-all.mjs — Render social media videos for every entry in a manifest.
 *
 * Usage:
 *   node scripts/render-all.mjs --manifest ../out_full/manifest.json \
 *                               --format feed                         # feed | story | wide | all
 *                               --limit 10                             # optional cap
 *                               --force                                # re-render existing
 *                               --out out
 *
 * Reads the generated manifest.json (which contains tab, name, links/text_items) and
 * renders one video per entry × per format. Props come straight from the manifest,
 * so no data has to be retyped.
 *
 * Re-running is safe: already-rendered videos are skipped unless --force is passed.
 */
import { readFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const getArg = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const MANIFEST = getArg('--manifest', path.resolve(root, '../out_full/manifest.json'));
const FORMAT = getArg('--format', 'all');       // feed | story | wide | all
const ONLY = getArg('--only', null);            // comma-separated entry ids
const LIMIT = Number(getArg('--limit', '0'));    // 0 = no cap
const CHUNK = Number(getArg('--chunk', '-1'));   // 0-based chunk index (-1 = all)
const CHUNKS = Number(getArg('--chunks', '1'));   // total chunks
const FORCE = args.includes('--force');
const OUT = getArg('--out', path.resolve(root, 'out'));

const FORMATS = FORMAT === 'all' ? ['feed', 'story', 'wide'] : [FORMAT];

if (!existsSync(MANIFEST)) {
  console.error('Manifest not found:', MANIFEST);
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
console.log(`Loaded ${manifest.length} entries from ${MANIFEST}`);

mkdirSync(OUT, { recursive: true });

const COMP_IDS = { feed: 'feed-video', story: 'story-video', wide: 'wide-video' };

const chipLabels = {
  'Workout': 'WORKOUT',
  'Music': 'MUSIC',
  'Outdoor': 'OUTDOOR',
  'Animal': 'ANIMALS',
  'Crafts': 'CRAFTS',
  'Food': 'FOOD',
  'Arts': 'ARTS',
  'Other': 'LOCAL',
  'Parks and Rec': 'PARKS & REC',
  'Groups': 'GROUPS',
  'Things to go to around the light rail stations': 'LIGHT RAIL',
};

const accentMap = {
  'Workout': '255,111,99',
  'Music': '196,125,255',
  'Outdoor': '63,191,126',
  'Animal': '255,184,84',
  'Crafts': '255,120,171',
  'Food': '255,196,90',
  'Arts': '154,132,255',
  'Other': '72,201,196',
  'Parks and Rec': '140,224,90',
  'Groups': '102,171,255',
  'Things to go to around the light rail stations': '86,210,235',
};

// unique by domain, keep the first occurrence
const displayLink = (entry) => {
  const seen = new Set();
  const out = [];
  for (const link of entry.links || []) {
    let host = link;
    try {
      host = new URL(link).host.replace(/^www\./, '') || host;
    } catch { /* keep as-is */ }
    if (!seen.has(host)) { seen.add(host); out.push(host); }
  }
  return out;
};

let rendered = 0;
let skipped = 0;
let failed = 0;

let entries = manifest;
if (ONLY) {
  const set = new Set(ONLY.split(','));
  entries = entries.filter(e => set.has(e.id));
}
if (CHUNK >= 0 && CHUNKS > 1) {
  const size = Math.ceil(entries.length / CHUNKS);
  entries = entries.slice(CHUNK * size, (CHUNK + 1) * size);
}
if (LIMIT > 0) entries = entries.slice(0, LIMIT);
const total = entries.length * FORMATS.length;
let i = 0;

for (const entry of entries) {
  const tab = entry.tab;
  const chipLabel = chipLabels[tab] ?? tab.toUpperCase();
  const accent = accentMap[tab] ?? '255,111,99';
  const links = displayLink(entry);
  const textItems = entry.text_items || [];
  if (!links.length && !textItems.length) {
    console.log(`SKIP (no links): ${entry.name}`);
    i += FORMATS.length;
    continue;
  }
  for (const format of FORMATS) {
    i += 1;
    const compId = COMP_IDS[format];
    const rawSlug = entry.id || entry.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const slug = rawSlug.includes('__') ? rawSlug.split('__')[1] : rawSlug;
    const outFile = path.join(OUT, `${slug}-${format}.mp4`);
    if (!FORCE && existsSync(outFile)) {
      console.log(`[${i}/${total}] SKIP (exists): ${slug}-${format}.mp4`);
      skipped += 1;
      continue;
    }
    const slugForVoice = entry.id || entry.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const metaPath = path.join(OUT, '../public/voice', `${slugForVoice}.meta.json`);
    let voiceProps = {};
    try {
      if (existsSync(metaPath)) {
        const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
        voiceProps = { voice: `${slugForVoice}.wav`, voiceDurationInFrames: meta.durationInFrames };
      }
    } catch { /* no meta — render without voice */ }
    const props = JSON.stringify({
      variant: format,
      tab,
      chipLabel,
      accent,
      name: entry.name,
      links,
      textItems,
      ...voiceProps,
    });
    console.log(`[${i}/${total}] Rendering ${slug}-${format}.mp4 (${entry.name})`);
    try {
      execFileSync('npx', ['remotion', 'render', 'src/index.ts', compId, outFile, '--props', props], {
        cwd: root,
        stdio: ['ignore', 'ignore', 'inherit'],
        timeout: 30 * 60 * 1000,
      });
      console.log(`          ✓ done (${(statSync(outFile).size / 1024).toFixed(0)} KB)`);
      rendered += 1;
    } catch (e) {
      console.error(`          ✗ FAILED for ${slug}-${format}:`, e.message || e);
      failed += 1;
    }
  }
}

console.log('\nDone.');
console.log(`  rendered: ${rendered}`);
console.log(`  skipped:  ${skipped}`);
console.log(`  failed:   ${failed}`);
console.log(`  output:   ${OUT}`);
