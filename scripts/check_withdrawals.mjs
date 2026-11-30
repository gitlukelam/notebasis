#!/usr/bin/env node
// No silent deletion (F-9). Anything that published last build and is missing
// from content/assets/ now must appear in content/withdrawn.json, with a reason
// and a state. This runs before astro build.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'content';
const assetsDir = path.join(ROOT, 'assets');
const publishedFile = path.join(ROOT, 'published.json');
const withdrawnFile = path.join(ROOT, 'withdrawn.json');

const current = new Set(
  fs.existsSync(assetsDir)
    ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''))
    : []
);

const withdrawn = fs.existsSync(withdrawnFile)
  ? JSON.parse(fs.readFileSync(withdrawnFile, 'utf8')).assets || []
  : [];
const withdrawnSlugs = new Set(withdrawn.map((w) => w.slug));

const previous = fs.existsSync(publishedFile)
  ? JSON.parse(fs.readFileSync(publishedFile, 'utf8')).assets || []
  : [];

const missingWithoutNote = previous.filter((slug) => !current.has(slug) && !withdrawnSlugs.has(slug));

if (missingWithoutNote.length) {
  console.error('\n[FAIL] These pages published last build and vanished without a withdrawal entry:');
  for (const slug of missingWithoutNote) console.error(`  ${slug}`);
  console.error('\nAdd each to content/withdrawn.json:');
  console.error('  {"slug": "…", "state": "retired|removed", "reason": "…", "date": "YYYY-MM-DD"}\n');
  process.exit(1);
}

// Withdrawal entries must be well formed and dated.
const VALID_STATES = new Set(['retired', 'removed']);
for (const w of withdrawn) {
  if (!w.slug || !VALID_STATES.has(w.state) || !w.reason || !w.date) {
    console.error(`[FAIL] Malformed withdrawal entry: ${JSON.stringify(w)}`);
    process.exit(1);
  }
}

fs.writeFileSync(
  publishedFile,
  JSON.stringify({ generated: new Date().toISOString().slice(0, 10), assets: [...current].sort() }, null, 2) + '\n'
);

console.log(`[OK] ${current.size} assets present · ${withdrawn.length} withdrawn · no silent deletions`);
