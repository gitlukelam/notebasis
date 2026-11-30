import { loadContent } from '../lib/content.js';
import { SITE, canonical } from '../lib/site.js';

// llms.txt: a plain index for assistants that read the web on a reader's behalf.
// It helps a model quote the right page with the right date instead of guessing.
export async function GET() {
  const { index } = loadContent();
  const sorted = [...index].sort((a, b) => (b.written || '').localeCompare(a.written || ''));

  const lines = sorted.map(
    (r) => `- [${r.ticker ? `$${r.ticker}` : r.name}](${canonical(`/s/${r.slug}/`)}): ${r.one_liner} (written ${r.written})`
  );

  const body = `# ${SITE.name}

> ${SITE.tagline} Each note answers the same ten questions, is dated, and lists the figures it argued from. Notes are revised in public; the date at the top says when it was last checked. Not investment advice.

## Notes

${lines.join('\n')}

## Pages

- [Stocks](${canonical('/stocks/')})
- [Tokens](${canonical('/tokens/')})
- [About](${canonical('/about/')})
- [Using these notes](${canonical('/licensing/')})
- [Disclaimer](${canonical('/disclaimer/')})
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
