import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_SITE_URL = 'https://site-vx3.vercel.app';

interface TrackingConfig {
  siteUrl: string;
  gtmId?: string;
  gaId?: string;
  gscVerification?: string;
}

function sanitizeTagId(value: string | undefined, pattern: RegExp): string | undefined {
  const trimmed = value?.trim();
  return trimmed && pattern.test(trimmed) ? trimmed : undefined;
}

function escapeAttr(value: string): string {
  return value.replace(/[&"<>]/g, (ch) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' }[ch] || ch));
}

/** Injects canonical/og:url, Search Console verification, and GTM or GA4 snippets at build time. */
function vercelSeoAndTrackingPlugin(cfg: TrackingConfig): Plugin {
  return {
    name: 'vercel-seo-and-tracking',
    transformIndexHtml(html) {
      const headInjections: string[] = [];

      if (cfg.gscVerification) {
        headInjections.push(`<meta name="google-site-verification" content="${escapeAttr(cfg.gscVerification)}" />`);
      }

      if (cfg.gtmId) {
        headInjections.push(
          `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${cfg.gtmId}');</script>`,
        );
      } else if (cfg.gaId) {
        headInjections.push(
          `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.gaId}"></script>`,
          `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${cfg.gaId}',{send_page_view:false});</script>`,
        );
      }

      let out = html
        .replace(
          '<meta property="og:image" content="/img/banner-home-1.jpg" />',
          `<meta property="og:url" content="${cfg.siteUrl}/" />\n    <meta property="og:image" content="${cfg.siteUrl}/img/banner-home-1.jpg" />`,
        )
        .replace(
          '<meta name="twitter:image" content="/img/banner-home-1.jpg" />',
          `<meta name="twitter:image" content="${cfg.siteUrl}/img/banner-home-1.jpg" />\n    <link rel="canonical" href="${cfg.siteUrl}/" />`,
        );

      if (headInjections.length > 0) {
        out = out.replace(
          '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
          `<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    ${headInjections.join('\n    ')}`,
        );
      }

      if (cfg.gtmId) {
        out = out.replace(
          '<body>',
          `<body>\n    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${cfg.gtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`,
        );
      }

      return out;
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

  const trackingConfig: TrackingConfig = {
    siteUrl: rawUrl.replace(/\/+$/, ''),
    gtmId: sanitizeTagId(env.VITE_GTM_ID, /^GTM-[A-Z0-9]+$/i),
    gaId: sanitizeTagId(env.VITE_GA_ID, /^G-[A-Z0-9]+$/i),
    gscVerification: env.VITE_GOOGLE_SITE_VERIFICATION?.trim() || undefined,
  };

  return {
    plugins: [react(), vercelSeoAndTrackingPlugin(trackingConfig)],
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
