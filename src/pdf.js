import { jsPDF } from 'jspdf';
import { arrange } from './templates.js';

/** jsPDF's built-in fonts only cover Latin-1, so map common characters and drop the rest. */
export const clean = (s) => String(s || '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/₹/g, 'Rs. ').replace(/…/g, '...').replace(/[•▪●]/g, '-')
  .replace(/[^\x00-\xFF]/g, '');

const INK = [25, 25, 25], SOFT = [70, 70, 70];
const THEMES = {
  classic: { M: 46, name: [0, 0, 0], role: [60, 60, 60], head: [0, 0, 0], rule: [150, 150, 150], ruleW: 0.6 },
  pro: { M: 46, name: [11, 93, 82], role: [14, 124, 107], head: [11, 93, 82], rule: [14, 124, 107], ruleW: 1.1, bar: [14, 124, 107], dots: true, boldRole: true },
  sidebar: { M: 40, name: [24, 45, 78], role: [52, 86, 135], head: [24, 45, 78], rule: [52, 86, 135], ruleW: 0.8, side: { w: 168, gap: 22, fill: [237, 242, 248] } },
  compact: { M: 34, k: 0.92, name: [0, 0, 0], role: [60, 60, 60], head: [0, 0, 0], rule: [170, 170, 170], ruleW: 0.5, tight: true },
  minimal: { M: 64, name: [0, 0, 0], role: [80, 80, 80], head: [0, 0, 0], rule: [205, 205, 205], ruleW: 0.4, serif: true, center: true },
};

/**
 * Build a real-text A4 resume for a template. Text is written in reading order: header,
 * then the main column, then (sidebar template only) the side column, so ATS software and
 * copy-paste read the main content first.
 * @returns {jsPDF}
 */
export function makePdf(m, { template = 'classic' } = {}) {
  const T = THEMES[template] || THEMES.classic;
  const k = T.k || 1;
  const d = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight(), M = T.M;
  const headFont = T.serif ? 'times' : 'helvetica';
  // The column being written: x, width, y, and the page it is on.
  const col = { x: M, w: W - 2 * M, y: M, page: 1, top: M };
  let onNewPage = () => {};
  const goPage = (p) => {
    while (d.getNumberOfPages() < p) d.addPage();
    d.setPage(p); col.page = p; col.y = col.top = M; onNewPage(p);
  };
  const need = (h) => { if (col.y + h > H - M) goPage(col.page + 1); };
  const color = (c) => (Array.isArray(c) ? d.setTextColor(...c) : d.setTextColor(c));
  const put = (s, { size = 10, bold = false, font = 'helvetica', lh = 1.36, c = INK, center = false, indent = 0 } = {}) => {
    size *= k;
    d.setFont(font, bold ? 'bold' : 'normal'); d.setFontSize(size); color(c);
    for (const l of d.splitTextToSize(clean(s), col.w - indent)) {
      need(size * lh);
      if (center) d.text(l, col.x + col.w / 2, col.y + size * 0.92, { align: 'center' });
      else d.text(l, col.x + indent, col.y + size * 0.92);
      col.y += size * lh;
    }
  };

  d.setProperties({ title: clean(m.name || 'Resume') + ' - Resume', creator: 'CareerKolam' });
  if (T.bar) { d.setFillColor(...T.bar); d.rect(0, 0, W, 6, 'F'); }

  /* ---- header, full width ---- */
  put(m.name || 'Your name', { size: T.serif ? 24 : 21, bold: true, font: headFont, c: T.name, lh: 1.2, center: T.center });
  if (m.role) put(m.role, { size: 11, c: T.role, bold: !!T.boldRole, center: T.center });
  if (m.contact.length) put(m.contact.join('  |  '), { size: 9.5, c: SOFT, center: T.center });
  if (T.center) { col.y += 6; d.setDrawColor(...T.rule); d.setLineWidth(T.ruleW); d.line(M + col.w * 0.3, col.y, W - M - col.w * 0.3, col.y); col.y += 4; }

  const { main, side } = arrange(m, template);
  const narrow = () => col.w < 220;

  function section(s) {
    col.y += (T.tight ? 6 : 9) * k; need(34 * k);
    put(T.serif ? s.t : s.t.toUpperCase(), { size: T.serif ? 12.5 : narrow() ? 9.5 : 10.5, bold: true, font: headFont, c: T.head });
    if (!T.serif) {
      d.setDrawColor(...T.rule); d.setLineWidth(T.ruleW); d.line(col.x, col.y + 1, col.x + col.w, col.y + 1);
      if (T.dots) { d.setFillColor(200, 162, 74); [0, 7, 14].forEach((o) => d.circle(col.x + col.w - o, col.y - 4, 1.1, 'F')); }
    }
    col.y += (T.tight ? 4 : 6) * k;
    for (const it of s.items) {
      if (it.h) {
        need(15 * k);
        if (it.r && narrow()) { put(it.h, { size: 10, bold: true, c: 15 }); put(it.r, { size: 9, c: SOFT }); } else {
          let rw = 0;
          if (it.r) {
            d.setFont('helvetica', 'normal'); d.setFontSize(9.5 * k); d.setTextColor(...SOFT);
            rw = d.getTextWidth(clean(it.r)) + 14;
          }
          const y0 = col.y, w0 = col.w;
          col.w -= rw; put(it.h, { size: 10.5, bold: true, c: 15 }); col.w = w0;
          if (it.r) { d.setFont('helvetica', 'normal'); d.setFontSize(9.5 * k); d.setTextColor(...SOFT); d.text(clean(it.r), col.x + col.w, y0 + 10.5 * k * 0.92, { align: 'right' }); }
        }
      }
      if (it.sub) put(it.sub, { size: 9.5, c: SOFT });
      if (it.text) {
        if (it.lab && narrow()) { put(it.lab, { size: 9.5, bold: true, c: 15 }); put(it.text, { size: 9.5 }); } else if (it.lab) {
          const size = 10 * k, lh = 13.6 * k;
          d.setFont('helvetica', 'bold'); d.setFontSize(size);
          const lw = d.getTextWidth(clean(it.lab) + ': ');
          need(lh); d.setTextColor(15); d.text(clean(it.lab) + ':', col.x, col.y + size * 0.92);
          const ls = d.splitTextToSize(clean(it.text), col.w - lw);
          d.setFont('helvetica', 'normal'); d.setTextColor(...INK);
          ls.forEach((l, i) => { if (i) need(lh); d.text(l, col.x + lw, col.y + size * 0.92); col.y += lh; });
        } else put(it.text, { size: narrow() ? 9.5 : 10 });
      }
      for (const b of it.b || []) {
        const size = (narrow() ? 9.5 : 10) * k, lh = size * 1.36;
        d.setFont('helvetica', 'normal'); d.setFontSize(size); d.setTextColor(...INK);
        d.splitTextToSize(clean(b), col.w - 14).forEach((l, i) => {
          need(lh);
          if (!i) { d.setFillColor(40); d.circle(col.x + 4, col.y + 6.2 * k, 1.3, 'F'); }
          d.text(l, col.x + 14, col.y + size * 0.92); col.y += lh;
        });
      }
      col.y += (T.tight ? 2 : 4) * k;
    }
  }

  if (!T.side) { main.forEach(section); return d; }

  /* ---- sidebar template: main column first, then the side column ---- */
  const S = T.side, headerBottom = col.y + 6;
  const mainW = W - 2 * M - S.w - S.gap, sideX = W - M - S.w;
  const fillSide = (p) => { const top = p === 1 ? headerBottom : M - 12; d.setFillColor(...S.fill); d.roundedRect(sideX - 12, top, S.w + 24, H - M + 12 - top, 6, 6, 'F'); };
  Object.assign(col, { x: M, w: mainW, y: headerBottom, top: headerBottom });
  main.forEach(section);
  if (side.length) {
    const lastMain = col.page;
    // Fill first, text after: rectangles drawn later would cover the text.
    Object.assign(col, { x: sideX, w: S.w });
    onNewPage = (p) => { fillSide(p); col.y += 4; };
    d.setPage(1); col.page = 1; fillSide(1); col.y = col.top = headerBottom + 2;
    side.forEach(section);
    d.setPage(Math.max(lastMain, col.page));
  }
  return d;
}

export const fileName = (m) => (m.name || 'My').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_Resume.pdf';
