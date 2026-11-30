import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('./content');
const UNDERSTOOD_VERSION = 2;

function readJSON(file, fallback = null) {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function assertVersion() {
  const manifest = readJSON('manifest.json', {});
  if (manifest.content_version !== UNDERSTOOD_VERSION) {
    throw new Error(
      `content_version ${manifest.content_version} is not understood by this build (expected ${UNDERSTOOD_VERSION}). ` +
      `Update src/lib/content.js in the same commit as the extractor.`
    );
  }
  return manifest;
}

export function loadContent() {
  const manifest = assertVersion();
  const dir = path.join(ROOT, 'assets');
  const withdrawn = readJSON('withdrawn.json', { assets: [] });
  const delta = readJSON('delta.json', { assets: {} });

  const gone = new Map(withdrawn.assets.map((a) => [a.slug, a]));

  const assets = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
    .filter((a) => !gone.has(a.slug));

  assets.sort((a, b) => a.slug.localeCompare(b.slug));

  return {
    assets,
    bySlug: new Map(assets.map((a) => [a.slug, a])),
    index: readJSON('index.json', []).filter((r) => !gone.has(r.slug)),
    manifest,
    withdrawn: withdrawn.assets,
    delta: delta.assets || {},
    deltaAsOf: delta.generated || null,
  };
}

export function daysSince(dateStr) {
  if (!dateStr) return null;
  const then = Date.parse(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(then)) return null;
  return Math.floor((Date.now() - then) / 86400000);
}
