#!/usr/bin/env node
// Nightly price refresh (F-8). One price per asset, compared to the price the
// note was written at. An asset that fails gets no entry — never a guess.
//
//   node scripts/refresh_delta.mjs [--only slug,slug]
//
// Tokens: CoinGecko keyless, two calls total (coin list, then a markets batch).
// Stocks: Yahoo chart endpoint, one call per symbol with pacing.
import fs from 'node:fs';
import path from 'node:path';

const ASSETS = 'content/assets';
const OUT = 'content/delta.json';
const UA = 'notebasis/0.1 (research notes; contact notes@notebasis.com)';

const only = (() => {
  const i = process.argv.indexOf('--only');
  return i > -1 ? new Set(process.argv[i + 1].split(',')) : null;
})();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function readAssets() {
  return fs
    .readdirSync(ASSETS)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(ASSETS, f), 'utf8')));
}

async function getJSON(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

// ---------- tokens ----------
async function tokenPrices(assets) {
  const wanted = assets.filter((a) => a.asset_class === 'token' && a.ticker);
  if (!wanted.length) return new Map();

  const cacheFile = 'content/.cache/coingecko-list.json';
  fs.mkdirSync('content/.cache', { recursive: true });

  let list;
  if (fs.existsSync(cacheFile) && Date.now() - fs.statSync(cacheFile).mtimeMs < 864e5) {
    list = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  } else {
    list = await getJSON('https://api.coingecko.com/api/v3/coins/list');
    fs.writeFileSync(cacheFile, JSON.stringify(list));
  }

  const bySymbol = new Map();
  for (const c of list) {
    const s = (c.symbol || '').toUpperCase();
    if (!bySymbol.has(s)) bySymbol.set(s, []);
    bySymbol.get(s).push(c.id);
  }

  const candidates = new Map();
  for (const a of wanted) {
    const s = a.ticker.toUpperCase();
    if (bySymbol.has(s)) candidates.set(a.slug, bySymbol.get(s).slice(0, 6));
  }

  const ids = [...new Set([...candidates.values()].flat())];
  if (!ids.length) return new Map();

  const url =
    'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=250&page=1&ids=' +
    encodeURIComponent(ids.join(','));
  const rows = await getJSON(url);

  const best = new Map();
  for (const r of rows) {
    const prev = best.get(r.id);
    if (!prev || (r.market_cap ?? 0) > (prev.market_cap ?? 0)) best.set(r.id, r);
  }

  const out = new Map();
  for (const [slug, ids_] of candidates) {
    const picks = ids_.map((id) => best.get(id)).filter(Boolean);
    if (!picks.length) continue;
    const winner = picks.reduce((a, b) => ((b.market_cap ?? 0) > (a.market_cap ?? 0) ? b : a));
    if (typeof winner.current_price !== 'number') continue;
    out.set(slug, { price: winner.current_price, source: 'CoinGecko', as_of: new Date().toISOString(), id: winner.id });
  }
  return out;
}

// ---------- stocks ----------
async function stockPrice(asset) {
  const symbol = asset.ticker;
  if (!symbol) return null;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`;
  const j = await getJSON(url);
  const price = j?.chart?.result?.[0]?.meta?.regularMarketPrice;
  if (typeof price !== 'number') return null;
  return { price, source: 'Yahoo Finance', as_of: new Date().toISOString() };
}

// ---------- main ----------
const assets = readAssets().filter((a) => !only || only.has(a.slug));
const tokens = await tokenPrices(assets).catch((e) => {
  console.error(`[WARN] token prices failed: ${e.message}`);
  return new Map();
});

const out = { generated: new Date().toISOString().slice(0, 10), assets: {} };
let ok = 0;
let skipped = 0;
let failed = 0;

for (const a of assets) {
  const writePrice = a.snapshot?.price?.value;
  try {
    let q = tokens.get(a.slug) || null;
    if (!q && a.asset_class === 'stock') {
      q = await stockPrice(a);
      await sleep(350);
    }
    if (!q) {
      skipped += 1;
      console.error(`[SKIP] ${a.slug}: no quote`);
      continue;
    }
    if (typeof writePrice !== 'number' || writePrice <= 0) {
      skipped += 1;
      console.error(`[SKIP] ${a.slug}: no price at write to compare against`);
      continue;
    }
    out.assets[a.slug] = {
      price: q.price,
      write_price: writePrice,
      change_pct: Math.round(((q.price - writePrice) / writePrice) * 1000) / 10,
      as_of: q.as_of,
      source: q.source,
    };
    ok += 1;
  } catch (e) {
    failed += 1;
    console.error(`[FAIL] ${a.slug}: ${e.message}`);
  }
}

fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(`delta: ${ok} priced · ${skipped} skipped (no quote or no write price) · ${failed} failed → ${OUT}`);
