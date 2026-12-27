import fs from 'node:fs';
import { loadContent } from '../lib/content.js';
import { SITE, canonical } from '../lib/site.js';

export async function GET() {
  const { assets, withdrawn } = loadContent();
  const gone = new Set(withdrawn.map((w) => w.slug));

  const byPath = new Map(assets.map((a) => [`/s/${a.slug}/`, a.last_checked || a.written]));

  const treasury = (() => {
    try {
      const j = JSON.parse(fs.readFileSync('content/treasury.json', 'utf8'));
      return j.rows.map((r) => ({ path: `/treasuries/${r.slug}/`, date: r.price_date }));
    } catch {
      return [];
    }
  })();
  for (const r of treasury) byPath.set(r.path, r.date);

  const urls = [
    '/',
    '/stocks/',
    '/tokens/',
    '/notes/',
    '/notes/az/',
    '/notes/revised/',
    '/stocks/az/',
    '/tokens/az/',
    '/treasuries/',
    '/conventions/',
    '/five-forces/',
    ...treasury.map((r) => r.path),
    '/about/',
    '/disclaimer/',
    ...assets.filter((a) => !gone.has(a.slug)).map((a) => `/s/${a.slug}/`),
  ];

  const body = urls
    .map((u) => {
      const lastmod = byPath.get(u);
      return lastmod
        ? `  <url><loc>${canonical(u)}</loc><lastmod>${lastmod}</lastmod></url>`
        : `  <url><loc>${canonical(u)}</loc></url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
