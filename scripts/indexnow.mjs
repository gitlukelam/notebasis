#!/usr/bin/env node
// Announce every URL in the sitemap to IndexNow (Bing, Yandex, Naver, Seznam).
// Run after a deploy: node scripts/indexnow.mjs
import fs from 'node:fs';
import path from 'node:path';

const HOST = 'notebasis.com';
const origin = `https://${HOST}`;

const keyFile = fs
  .readdirSync(path.join(process.cwd(), 'public'))
  .find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) {
  console.error('No IndexNow key file in public/. Generate one: openssl rand -hex 16');
  process.exit(1);
}
const key = fs.readFileSync(path.join(process.cwd(), 'public', keyFile), 'utf8').trim();

const sitemap = fs.readFileSync(path.join(process.cwd(), 'dist', 'sitemap.xml'), 'utf8');
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length) {
  console.error('Sitemap has no URLs. Build first.');
  process.exit(1);
}

const body = { host: HOST, key, keyLocation: `${origin}/${keyFile}`, urlList };

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body),
});

console.log(`IndexNow: ${res.status} ${res.statusText} — ${urlList.length} URLs submitted`);
if (!res.ok) {
  console.error(await res.text().catch(() => ''));
  process.exit(1);
}
