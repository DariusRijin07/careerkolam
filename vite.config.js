import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { cpSync, mkdirSync } from 'node:fs';

const page = (p) => resolve(import.meta.dirname, p);

// The photo reader's files are served from this site, under /ocr/ (copied fresh from node_modules, not in git).
if (!process.env.VITEST) {
  const mod = (p) => page('node_modules/' + p), out = page('public/ocr');
  mkdirSync(out + '/pdf', { recursive: true });
  cpSync(mod('tesseract.js/dist/worker.min.js'), out + '/worker.min.js');
  for (const v of ['', '-simd', '-relaxedsimd']) cpSync(mod(`tesseract.js-core/tesseract-core${v}-lstm.wasm.js`), `${out}/tesseract-core${v}-lstm.wasm.js`);
  cpSync(mod('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'), out + '/eng.traineddata.gz');
  cpSync(mod('pdfjs-dist/wasm'), out + '/pdf', { recursive: true });
}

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
        contact: page('contact/index.html'),
        notFound: page('404.html'),
      },
    },
  },
  test: { environment: 'node' },
});
