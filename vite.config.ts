import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { invite } from './src/config/invite.ts';

/** Writes title + Open Graph tags from the config. Crawlers need absolute image URLs. */
function shareTags(): Plugin {
  return {
    name: 'share-tags',
    transformIndexHtml() {
      const { title, description, image, siteUrl } = invite.share;
      const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
      const base = (siteUrl || (host ? `https://${host}` : '')).replace(/\/$/, '');
      const img = /^https?:/.test(image) ? image : base + image;
      const og: Record<string, string> = { 'og:type': 'website', 'og:title': title, 'og:description': description, 'og:image': img, 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': title, 'og:locale': 'mn_MN' };
      if (base) og['og:url'] = base;
      const tw: Record<string, string> = { description, 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': img };
      return [
        { tag: 'title', children: title, injectTo: 'head' as const },
        ...Object.entries(og).map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const })),
        ...Object.entries(tw).map(([name, content]) => ({ tag: 'meta', attrs: { name, content }, injectTo: 'head' as const })),
      ];
    },
  };
}

export default defineConfig({ plugins: [react(), tailwindcss(), shareTags()] });
