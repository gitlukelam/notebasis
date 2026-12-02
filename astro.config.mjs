import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://notebasis.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  compressHTML: true,
});
