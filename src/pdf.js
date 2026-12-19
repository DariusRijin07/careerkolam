import { jsPDF } from 'jspdf';

/** jsPDF's built-in Helvetica only covers Latin-1, so map common characters and drop the rest. */
export const clean = (s) => String(s || '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/₹/g, 'Rs. ').replace(/…/g, '...').replace(/[•▪●]/g, '-')
  .replace(/[^\x00-\xFF]/g, '');

const THEMES = {
  classic: { name: [0, 0, 0], role: [60, 60, 60], head: [0, 0, 0], rule: [150, 150, 150], ruleW: 0.6, bar: null },
  pro: { name: [11, 93, 82], role: [14, 124, 107], head: [11, 93, 82], rule: [14, 124, 107], ruleW: 1.1, bar: [14, 124, 107] },
};

/**
 * Build a one-column, real-text A4 resume. ATS software reads it top to bottom.
 * @returns {jsPDF}
 */
export function makePdf(m, { template = 'classic' } = {}) {
  const T = THEMES[template] || THEMES.classic;
  const d = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight(), M = 46, CW = W - 2 * M;
  let y = M;
  const need = (h) => { if (y + h > H - M) { d.addPage(); y = M; } };
  const color = (c) => (Array.isArray(c) ? d.setTextColor(...c) : d.setTextColor(c));
  const put = (s, { size = 10, bold = false, x = M, w = CW, lh = 1.36, c = 25 } = {}) => {
    d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(size); color(c);
    for (const l of d.splitTextToSize(clean(s), w)) { need(size * lh); d.text(l, x, y + size * 0.92); y += size * lh; }
  };

  d.setProperties({ title: clean(m.name || 'Resume') + ' - Resume', creator: 'CareerKolam' });
  if (T.bar) { d.setFillColor(...T.bar); d.rect(0, 0, W, 6, 'F'); }

  put(m.name || 'Your name', { size: 21, bold: true, c: T.name, lh: 1.2 });
  if (m.role) put(m.role, { size: 11, c: T.role, bold: template === 'pro' });
  if (m.contact.length) put(m.contact.join('  |  '), { size: 9.5, c: 70 });

  for (const s of m.secs) {
    y += 9; need(34);
    put(s.t.toUpperCase(), { size: 10.5, bold: true, c: T.head });
    d.setDrawColor(...T.rule); d.setLineWidth(T.ruleW); d.line(M, y + 1, W - M, y + 1);
    if (template === 'pro') { d.setFillColor(200, 162, 74); [0, 7, 14].forEach((o) => d.circle(W - M - o, y - 4, 1.1, 'F')); }
    y += 6;
    for (const it of s.items) {
      if (it.h) {
        need(15);
        let rw = 0;
        if (it.r) {
          d.setFont('helvetica', 'normal'); d.setFontSize(9.5); d.setTextColor(70);
          rw = d.getTextWidth(clean(it.r)) + 14;
          d.text(clean(it.r), W - M, y + 10.5 * 0.92, { align: 'right' });
        }
        put(it.h, { size: 10.5, bold: true, c: 15, w: CW - rw });
      }
      if (it.sub) put(it.sub, { size: 9.5, c: 70 });
      if (it.text) {
        if (it.lab) {
          d.setFont('helvetica', 'bold'); d.setFontSize(10);
          const lw = d.getTextWidth(clean(it.lab) + ': ');
          need(14); d.setTextColor(15); d.text(clean(it.lab) + ':', M, y + 10 * 0.92);
          const ls = d.splitTextToSize(clean(it.text), CW - lw);
          d.setFont('helvetica', 'normal'); d.setTextColor(25);
          ls.forEach((l, i) => { if (i) need(13.6); d.text(l, M + lw, y + 10 * 0.92); y += 13.6; });
        } else put(it.text, { size: 10 });
      }
      for (const b of it.b || []) {
        d.setFont('helvetica', 'normal'); d.setFontSize(10); d.setTextColor(25);
        d.splitTextToSize(clean(b), CW - 14).forEach((l, i) => {
          need(13.6);
          if (!i) { d.setFillColor(40); d.circle(M + 4, y + 6.2, 1.3, 'F'); }
          d.text(l, M + 14, y + 10 * 0.92); y += 13.6;
        });
      }
      y += 4;
    }
  }
  return d;
}

export const fileName = (m) => (m.name || 'My').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_Resume.pdf';
