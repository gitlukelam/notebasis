import { loadContent } from '../lib/content.js';
import { SITE, canonical } from '../lib/site.js';

export async function GET() {
  const { assets, withdrawn } = loadContent();
  const gone = new Set(withdrawn.map((w) => w.slug));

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
    '/about/',
    '/disclaimer/',
    ...assets.filter((a) => !gone.has(a.slug)).map((a) => `/s/${a.slug}/`),
  ];

  const body = urls
    .map((u) => `  <url><loc>${canonical(u)}</loc></url>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
