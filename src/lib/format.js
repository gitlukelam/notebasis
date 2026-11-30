// Formatting for the numbers the extractor carries.
// A money object is {value, currency, as_of?}; value is a plain float.

const SCALE = [
  [1e12, 'T'],
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'K'],
];

export function money(m) {
  if (!m || typeof m.value !== 'number') return null;
  const { value, currency = 'USD' } = m;
  const symbol = currency === 'USD' ? '$' : '';
  const abs = Math.abs(value);

  // Prices keep their precision; totals are rounded to two significant figures.
  if (abs < 1000) {
    const dp = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
    return `${symbol}${value.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: dp,
    })}`;
  }
  for (const [threshold, suffix] of SCALE) {
    if (abs >= threshold) {
      const scaled = value / threshold;
      const dp = Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2;
      return `${symbol}${scaled.toLocaleString('en-US', { maximumFractionDigits: dp })}${suffix}`;
    }
  }
  return `${symbol}${value.toLocaleString('en-US')}`;
}

export function price(m) {
  if (!m || typeof m.value !== 'number') return null;
  const { value, currency = 'USD' } = m;
  const dp = Math.abs(value) >= 1 ? 2 : Math.abs(value) >= 0.01 ? 4 : 6;
  const symbol = currency === 'USD' ? '$' : '';
  return `${symbol}${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: dp })}`;
}

export function range(r) {
  if (!Array.isArray(r) || r.length < 2) return null;
  return `$${r[0].toLocaleString('en-US', { maximumFractionDigits: 2 })} – $${r[1].toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export function percent(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return null;
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${Math.abs(n).toFixed(1)}%`;
}

// Coverage, not a rating: whether we are still following the story.
const STATUS_LABEL = {
  following: 'Still following',
  researching: 'Researching',
  paused: 'Paused',
  archived: 'No longer following',
};

export function statusLabel(s) {
  return STATUS_LABEL[s] || 'Watch';
}
