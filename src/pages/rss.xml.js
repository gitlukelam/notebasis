import { loadContent } from '../lib/content.js';
import { SITE, canonical } from '../lib/site.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export async function GET() {
  const { index, withdrawn } = loadContent();
  const gone = new Set(withdrawn.map((w) => w.slug));

  const items = index
    .filter((r) => !gone.has(r.slug))
    .sort((a, b) => (b.last_checked || '').localeCompare(a.last_checked || ''))
    .slice(0, 40)
    .map((r) => {
      const url = canonical(`/s/${r.slug}/`);
      return `    <item>
      <title>${esc(r.ticker ? `${r.ticker} — ${r.one_liner}` : r.one_liner)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${esc(r.one_liner)}</description>
      <pubDate>${new Date(`${r.written}T12:00:00Z`).toUTCString()}</pubDate>
    </item>`;
    });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(SITE.name)}</title>
    <link>${SITE.url}/</link>
    <description>${esc(SITE.tagline)}</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join('\n')}
  </channel>
</rss>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
