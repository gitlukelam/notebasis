import { loadContent } from '../lib/content.js';
import { SITE, canonical } from '../lib/site.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// One entry per revision, not per note. A feed that only lists new notes gives a
// reader nothing to come back for; the revisions are the reason to return.
export async function GET() {
  const { assets, withdrawn } = loadContent();
  const gone = new Set(withdrawn.map((w) => w.slug));

  const entries = assets
    .filter((a) => !gone.has(a.slug))
    .flatMap((a) =>
      (a.what_changed || []).map((c) => ({
        slug: a.slug,
        name: a.ticker ? `${a.ticker} — ${a.name || a.ticker}` : a.name || a.slug,
        date: c.date,
        text: c.text,
      }))
    )
    .filter((e) => e.date)
    .sort((x, y) => y.date.localeCompare(x.date) || x.slug.localeCompare(y.slug))
    .slice(0, 60);

  const updated = entries[0]?.date || new Date().toISOString().slice(0, 10);

  const items = entries
    .map((e) => {
      const url = canonical(`/s/${e.slug}/`);
      return `  <entry>
    <title>${esc(e.name)} — ${esc(e.date)}</title>
    <link href="${url}" />
    <id>${url}#${esc(e.date)}</id>
    <updated>${new Date(`${e.date}T12:00:00Z`).toISOString()}</updated>
    <summary>${esc(e.text)}</summary>
  </entry>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(SITE.name)} — revisions</title>
  <subtitle>What changed in a published note, and when.</subtitle>
  <link href="${SITE.url}/revisions.xml" rel="self" />
  <link href="${SITE.url}/notes/revised/" />
  <id>${SITE.url}/revisions.xml</id>
  <updated>${new Date(`${updated}T12:00:00Z`).toISOString()}</updated>
  <author><name>${esc(SITE.byline)}</name><uri>${SITE.url}</uri></author>
${items}
</feed>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
}
