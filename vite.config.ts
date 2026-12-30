import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_SITE_URL = 'https://site-vx3.vercel.app';

/** Injects canonical and og:url metadata using VITE_SITE_URL or Vercel's production URL. */
function seoSiteUrlPlugin(siteUrl: string): Plugin {
  return {
    name: 'vercel-ai-seo',
    transformIndexHtml(html) {
      return html
        .replace(
          '<meta property="og:image" content="/img/banner-home-1.jpg" />',
          `<meta property="og:url" content="${siteUrl}/" />\n    <meta property="og:image" content="${siteUrl}/img/banner-home-1.jpg" />`,
        )
        .replace(
          '<meta name="twitter:image" content="/img/banner-home-1.jpg" />',
          `<meta name="twitter:image" content="${siteUrl}/img/banner-home-1.jpg" />\n    <link rel="canonical" href="${siteUrl}/" />`,
        );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const rawUrl =
    env.VITE_SITE_URL ||
    (env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
      : DEFAULT_SITE_URL);
  const siteUrl = rawUrl.replace(/\/+$/, '');

  return {
    plugins: [react(), seoSiteUrlPlugin(siteUrl)],
    build: {
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/@supabase')) {
              return 'vendor-supabase';
            }
            if (
              id.includes('node_modules/react') ||
              id.includes('node_modules/@mui') ||
              id.includes('node_modules/@emotion')
            ) {
              return 'vendor-ui';
            }
          },
        },
      },
    },
  };
});
