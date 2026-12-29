// Shows a jsPDF document as page images with pdf.js, so the premium preview is the exact PDF.
// pdf.js loads only when a premium template is on screen.
let lib = null;
export async function pdfjs() {
  if (!lib) {
    const [P, w] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
    P.GlobalWorkerOptions.workerSrc = w.default;
    lib = P;
  }
  return lib;
}

/** Draw the pages of a jsPDF document into box as canvases that fill its width. */
export async function showPdf(box, doc, { pages = 99, width = 0 } = {}) {
  const P = await pdfjs();
  const task = P.getDocument({ data: doc.output('arraybuffer') });
  const pdf = await task.promise;
  try {
    const w = width || box.clientWidth || 600, dpr = Math.min(2, window.devicePixelRatio || 1);
    const out = [];
    for (let i = 1; i <= Math.min(pages, pdf.numPages); i++) {
      const pg = await pdf.getPage(i);
      const vp = pg.getViewport({ scale: (w / pg.getViewport({ scale: 1 }).width) * dpr });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      await pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise;
      out.push(c);
    }
    box.replaceChildren(...out);
  } finally { task.destroy(); }
}
