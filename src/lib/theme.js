// Seasonal palettes for the cards and the hero panel.
//
// The theme is resolved at build time — no client JavaScript, no flicker. The
// nightly rebuild is what rolls it over, so the schedule below is all the
// maintenance there is. Anything outside a window is the default palette.
import fs from 'node:fs';

const CONFIG = 'content/theme.json';

const mmdd = (d = new Date()) =>
  `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// MM-DD windows may wrap the year: 12-01 → 01-06 is a valid window.
function inWindow(today, from, to) {
  if (!from || !to) return false;
  return from <= to ? today >= from && today <= to : today >= from || today <= to;
}

export function activeTheme(now = new Date()) {
  const override = process.env.PUBLIC_THEME;
  if (override) return override === 'default' ? '' : `theme-${override}`;

  if (!fs.existsSync(CONFIG)) return '';
  let cfg;
  try {
    cfg = JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
  } catch {
    return '';
  }

  const today = mmdd(now);
  const hit = (cfg.schedule || []).find((w) => inWindow(today, w.from, w.to));
  if (!hit) return '';
  return hit.theme === (cfg.default || 'default') ? '' : `theme-${hit.theme}`;
}
