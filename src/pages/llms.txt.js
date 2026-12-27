import fs from 'node:fs';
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

  let treasury = [];
  try {
    treasury = JSON.parse(fs.readFileSync('content/treasury.json', 'utf8')).rows;
  } catch {}
  const tLines = treasury.map((r) => {
    const m = r.bases.map((b) => `${b.multiple.toFixed(2)}x ${b.basis}`).join(', ');
    return `- [${r.name}](${canonical(`/treasuries/${r.slug}/`)}): share price against the value of the ${r.holds} it holds, ${m} (priced ${r.price_date})`;
  });

  const body = `# ${SITE.name}

> ${SITE.tagline} Each note answers the same ten questions, is dated, and lists the figures it argued from. Notes are revised in public; the date at the top says when it was last checked. Not investment advice.

## Notes

${lines.join('\n')}

## Treasuries

Share price against net asset value per share, dated. Two bases are printed where the accounting leaves a choice.

${tLines.join('\n')}

## Pages

- [Treasuries](${canonical('/treasuries/')})
- [Three ways to price a treasury company](${canonical('/conventions/')}): the three mNAV conventions, worked on Metaplanet at 0.48x, 0.76x and 0.85x on 2026-12-07
- [Macro forces](${canonical('/five-forces/')}): liquidity, interest rates, growth, inflation and risk appetite, explained in plain words, with a dated dial, a weather gauge and readings to 2026-12-18
- [Stocks](${canonical('/stocks/')})
- [Tokens](${canonical('/tokens/')})
- [About](${canonical('/about/')})
- [Using these notes](${canonical('/licensing/')})
- [Disclaimer](${canonical('/disclaimer/')})
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
