export const SITE = {
  name: 'Same Tree',
  tagline: 'Published research notes on public companies and crypto networks',
  url: 'https://sametree.com',
  byline: 'Same Tree',
  email: 'notes@sametree.com',
};

export function canonical(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.url}${p === '/' ? '' : p}`;
}
