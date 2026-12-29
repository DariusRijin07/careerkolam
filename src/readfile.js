// Turns a photo, PDF, Word or text file into plain text. Everything runs in the browser:
// the file is never uploaded. The heavy parts (pdf.js, the photo reader) load only when needed.
const MAX_MB = 15, PDF_PAGES = 8, SCAN_PAGES = 3;
export const ACCEPT = 'image/*,.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

/** An error whose message is written for the person to read. */
class ReadError extends Error {}
const stop = (m) => { throw new ReadError(m); };

/** What a file really is, from its first bytes and then its name. */
export function kindOf(head, name = '', type = '') {
  const s = String.fromCharCode(...head.slice(0, 8));
  if (s.startsWith('%PDF')) return 'pdf';
  if (s.startsWith('PK\x03\x04')) return 'docx';
  if (s.startsWith('\xD0\xCF\x11\xE0')) return 'doc';
  if (/^image\//.test(type) || /\.(jpe?g|png|webp|gif|bmp|heic|avif)$/i.test(name)) return 'image';
  if (/^text\//.test(type) || /\.(txt|md)$/i.test(name)) return 'text';
  return '';
}

/** Read one file. `onStep(text, fraction)` reports progress; `signal` stops it. */
export async function readFile(file, { onStep = () => {}, signal } = {}) {
  if (file.size > MAX_MB * 1e6) stop(`That file is over ${MAX_MB} MB. Try a smaller one, or a screenshot of the post.`);
  const buf = await file.arrayBuffer();
  const kind = kindOf(new Uint8Array(buf, 0, Math.min(8, buf.byteLength)), file.name, file.type);
  let text = '';
  try {
    if (kind === 'pdf') text = await readPdf(buf, onStep, signal);
    else if (kind === 'docx') text = await readDocx(buf);
    else if (kind === 'image') text = await readPhotos([file], onStep, signal);
    else if (kind === 'text') text = new TextDecoder().decode(buf);
    else if (kind === 'doc') stop('That is an older Word file (.doc). Save it as .docx or PDF and try again.');
    else stop('That file type can\'t be read. Use a photo, PDF or Word file.');
  } catch (e) {
    if (e instanceof ReadError || signal?.aborted) throw e;
    console.error(e);
    stop(e?.name === 'PasswordException' ? 'That PDF has a password. Use one without it, or a screenshot.' : 'That file could not be opened. Try another one, or paste the text.');
  }
  signal?.throwIfAborted();
  text = tidy(text);
  if (text.replace(/\W/g, '').length < 20) stop(kind === 'image' ? 'No clear words found in that photo. Try a sharper or closer one.' : 'No words found in that file. Try a screenshot, or paste the text.');
  return text;
}

export const tidy = (t) => t.replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

/* ---------- Word ---------- */
/** Word's XML to text: paragraphs and line breaks become new lines. */
export function wordText(xml) {
  return xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '') // a second copy of each text box
    .replace(/<w:(?:delText|instrText)\b[^>]*>[\s\S]*?<\/w:(?:delText|instrText)>/g, '')
    .replace(/<w:pPr>(?:(?!<\/w:pPr>)[\s\S])*?(?:<w:numPr\b|<w:pStyle w:val="List)[\s\S]*?<\/w:pPr>/g, '- ')
    .replace(/<w:tab\b[^>]*\/>/g, ' ').replace(/<w:(?:br|cr)\b[^>]*\/>|<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

/** A .docx is a zip; pull out word/document.xml with the browser's own unzip. */
export async function readDocx(buf) {
  const v = new DataView(buf), name = (p, n) => new TextDecoder().decode(new Uint8Array(buf, p, n));
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) stop('That Word file looks damaged. Try saving it again, or paste the text.');
  let p = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    const len = v.getUint16(p + 28, true);
    if (name(p + 46, len) === 'word/document.xml') {
      const at = v.getUint32(p + 42, true), size = v.getUint32(p + 20, true);
      const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
      const data = new Blob([new Uint8Array(buf, from, size)]);
      if (v.getUint16(p + 10, true) === 0) return wordText(await data.text());
      const r = data.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = [];
      for (let total = 0; ;) {
        const { done, value } = await r.read();
        if (done) break;
        total += value.length;
        if (total > 30e6) { r.cancel(); stop('That Word file is too long. Paste just the part you need.'); }
        out.push(value);
      }
      return wordText(await new Blob(out).text());
    }
    p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return stop('That isn\'t a Word document. Use a photo, PDF or Word file.');
}

/* ---------- PDF ---------- */
async function readPdf(buf, onStep, signal) {
  onStep('Opening the PDF', 0.05);
  const P = await (await import('./pdfview.js')).pdfjs();
  const task = P.getDocument({ data: buf, wasmUrl: '/ocr/pdf/' });
  try {
    const pdf = await task.promise, n = Math.min(pdf.numPages, PDF_PAGES);
    let text = '';
    for (let i = 1; i <= n; i++) {
      signal?.throwIfAborted();
      const c = await (await pdf.getPage(i)).getTextContent();
      text += c.items.map((x) => (x.str ?? '') + (x.hasEOL ? '\n' : '')).join('') + '\n';
      onStep('Reading the PDF', i / n);
    }
    if (text.replace(/\W/g, '').length >= 40) return text;
    // A scan: the pages are pictures, so read them like photos.
    const pics = [];
    for (let i = 1; i <= Math.min(n, SCAN_PAGES); i++) {
      const pg = await pdf.getPage(i), w = pg.getViewport({ scale: 1 }).width;
      const viewport = pg.getViewport({ scale: 1800 / w });
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(viewport.width), height: Math.round(viewport.height) });
      await pg.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
      pics.push(canvas);
    }
    return await readPhotos(pics, onStep, signal);
  } finally { task.destroy(); }
}

/* ---------- photos ---------- */
/** Resize to a readable size, drop the colour, and turn dark-mode screenshots into dark text on white. */
async function clear(pic) {
  const src = pic instanceof Blob ? await createImageBitmap(pic) : pic;
  const long = Math.max(src.width, src.height), short = Math.min(src.width, src.height);
  const k = Math.min(3, Math.max(1, 1400 / short), 3600 / long);
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(src.width * k), height: Math.round(src.height * k) });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) { const y = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; d[i] = d[i + 1] = d[i + 2] = y; sum += y; }
  if (sum / (d.length / 4) < 110) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  g.putImageData(im, 0, 0);
  return c;
}

/** Bullets are often misread as a stray letter or sign. */
export const fixBullets = (t) => t.replace(/^[ \t]*(?:[•●▪«»¢©®°*·~]|[eo](?= +[A-Z]))+[ \t]+/gm, '- ').replace(/\n\s*\n(?=- )/g, '\n');

/** Skill names where the photo reader mixes up I, l, 1 and |. */
export const fixSkills = (t) => t.replace(/\b(Power ?B)[l1|](?!\w)/gi, '$1I').replace(/\b(MySQ|SQ)[l1I|](?!\w)/g, '$1L').replace(/\b([AU])[l1|](?=\/(?:ML|UX))/g, '$1I');

async function readPhotos(pics, onStep, signal) {
  onStep('Getting the photo reader ready', 0.05);
  const { createWorker } = (await import('tesseract.js')).default;
  let page = 0;
  // The reader and its English data are served from this site (see vite.config.js), not a CDN.
  const w = await createWorker('eng', 1, {
    workerPath: '/ocr/worker.min.js', corePath: '/ocr', langPath: '/ocr', workerBlobURL: false,
    logger: (m) => { if (m.status === 'recognizing text') onStep('Reading the words', (page + m.progress) / pics.length); },
  });
  try {
    let text = '';
    for (const pic of pics) {
      signal?.throwIfAborted();
      text += fixSkills(fixBullets((await w.recognize(await clear(pic))).data.text)) + '\n';
      page++;
    }
    return text;
  } finally { w.terminate(); }
}
