import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const page = (p) => resolve(import.meta.dirname, p);

export default defineConfig({
  build: {
    target: 'es2022',
    // Each page is its own HTML file; Cloudflare Pages serves /build/ from build/index.html.
    rollupOptions: {
      input: {
        home: page('index.html'),
        build: page('build/index.html'),
        jobMatch: page('job-match/index.html'),
        interview: page('interview/index.html'),
        practice: page('practice/index.html'),
        pricing: page('pricing/index.html'),
        faq: page('faq/index.html'),
        privacy: page('privacy/index.html'),
        terms: page('terms/index.html'),
        refunds: page('refunds/index.html'),
        shipping: page('shipping/index.html'),
        contact: page('contact/index.html'),
        notFound: page('404.html'),
      },
    },
  },
  test: { environment: 'node' },
});
