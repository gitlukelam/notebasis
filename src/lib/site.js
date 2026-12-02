export const SITE = {
  name: 'Note Basis',
  tagline: 'The quickest way to understand any company.',
  url: 'https://notebasis.com',
  byline: 'Note Basis',
  email: 'notes@notebasis.com',
};

export function canonical(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.url}${p === '/' ? '' : p}`;
}
