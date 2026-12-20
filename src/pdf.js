import { jsPDF } from 'jspdf';
import { arrange, ON_LINE } from './templates.js';

/** jsPDF's built-in fonts only cover Latin-1, so map common characters and drop the rest. */
export const clean = (s) => String(s || '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/₹/g, 'Rs. ').replace(/…/g, '...').replace(/[•▪●]/g, '-')
  .replace(/[^\x00-\xFF]/g, '');

const INK = [25, 25, 25], SOFT = [70, 70, 70];
const TEAL = [11, 93, 82], GOLD = [200, 162, 74];
const THEMES = {
  classic: { M: 46, name: [0, 0, 0], role: [60, 60, 60], head: [0, 0, 0], rule: [150, 150, 150], ruleW: 0.6 },
  pro: { M: 46, name: TEAL, role: [14, 124, 107], head: TEAL, rule: [14, 124, 107], ruleW: 1.1, bar: [14, 124, 107], dots: true, boldRole: true },
  sidebar: { M: 40, name: [24, 45, 78], role: [52, 86, 135], head: [24, 45, 78], rule: [52, 86, 135], ruleW: 0.8, side: { at: 'right', w: 168, gap: 22, fill: [237, 242, 248] } },
  compact: { M: 34, k: 0.92, name: [0, 0, 0], role: [60, 60, 60], head: [0, 0, 0], rule: [170, 170, 170], ruleW: 0.5, tight: true },
  minimal: { M: 64, name: [0, 0, 0], role: [80, 80, 80], head: [0, 0, 0], rule: [205, 205, 205], ruleW: 0.4, serif: true, center: true },
  navy: {
    M: 38, name: [27, 43, 69], role: [150, 112, 40], head: [27, 43, 69], rule: [27, 43, 69], ruleW: 0.9, boldRole: true,
    side: { at: 'left', w: 186, gap: 26, fill: [27, 43, 69], pal: { ink: [236, 240, 246], soft: [190, 201, 218], strong: [255, 255, 255], head: [226, 190, 110], rule: [226, 190, 110], bullet: [226, 190, 110] } },
  },
  timeline: { M: 46, name: [15, 60, 90], role: [14, 124, 107], head: [15, 60, 90], rule: [190, 205, 210], ruleW: 0.6, timeline: [14, 124, 107] },
  band: { M: 44, band: { h: 112, fill: TEAL, name: [255, 255, 255], role: [240, 214, 150], soft: [214, 236, 231] }, name: TEAL, role: TEAL, head: TEAL, rule: [180, 210, 204], ruleW: 0.6, mark: GOLD },
  editorial: { M: 48, name: [22, 22, 22], accent: [38, 74, 142], role: [70, 70, 70], head: [38, 74, 142], rule: [40, 40, 40], ruleW: 0.7, serif: true, editorial: true },
};
const BASE = { ink: INK, soft: SOFT, strong: [15, 15, 15], bullet: [40, 40, 40] };

/**
 * Build a real-text A4 resume for a template. Text is written in reading order: header,
 * then the main column, then (side-column templates only) the side column, so ATS software
 * and copy-paste read the main content first.
 * @returns {jsPDF}
 */
export function makePdf(m, { template = 'classic' } = {}) {
  const T = THEMES[template] || THEMES.classic;
  const k = T.k || 1;
  const d = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight(), M = T.M;
  const headFont = T.serif ? 'times' : 'helvetica';
  // Colours of the column being written, and the column itself: x, width, y and page.
  let pal = { ...BASE, head: T.head, rule: T.rule };
  const col = { x: M, w: W - 2 * M, y: M, page: 1, top: M };
  let onNewPage = () => {};
  const goPage = (p) => {
    while (d.getNumberOfPages() < p) d.addPage();
    d.setPage(p); col.page = p; col.y = col.top = M; onNewPage(p);
  };
  const need = (h) => { if (col.y + h > H - M) goPage(col.page + 1); };
  const color = (c) => (Array.isArray(c) ? d.setTextColor(...c) : d.setTextColor(c));
  const put = (s, { size = 10, bold = false, italic = false, font = 'helvetica', lh = 1.36, c = pal.ink, center = false, indent = 0 } = {}) => {
    size *= k;
    d.setFont(font, bold && italic ? 'bolditalic' : bold ? 'bold' : italic ? 'italic' : 'normal'); d.setFontSize(size); color(c);
    for (const l of d.splitTextToSize(clean(s), col.w - indent)) {
      need(size * lh);
      if (center) d.text(l, col.x + col.w / 2, col.y + size * 0.92, { align: 'center' });
      else d.text(l, col.x + indent, col.y + size * 0.92);
      col.y += size * lh;
    }
  };
  /** The optional photo, cut to a circle. A photo that cannot be drawn is skipped. */
  const photo = (cx, cy, r, ring) => {
    if (!m.photo) return false;
    try {
      const fmt = /^data:image\/png/i.test(m.photo) ? 'PNG' : 'JPEG';
      if (ring) { d.setFillColor(...ring); d.circle(cx, cy, r + 3, 'F'); }
      d.saveGraphicsState(); d.circle(cx, cy, r, null); d.clip(); d.discardPath();
      d.addImage(m.photo, fmt, cx - r, cy - r, 2 * r, 2 * r);
      d.restoreGraphicsState();
      return true;
    } catch { try { d.restoreGraphicsState(); } catch { /* nothing to restore */ } return false; }
  };

  d.setProperties({ title: clean(m.name || 'Resume') + ' - Resume', creator: 'CareerKolam' });
  if (T.bar) { d.setFillColor(...T.bar); d.rect(0, 0, W, 6, 'F'); }

  const S = T.side;
  const sideW = S ? (S.at === 'left' ? S.w : S.w) : 0;
  // Left side column (navy): full-height dark strip on every page, text inset inside it.
  const leftSide = S?.at === 'left';
  const sideBox = leftSide ? { x: 24, w: S.w - 48 } : null;
  if (leftSide) {
    onNewPage = () => { d.setFillColor(...S.fill); d.rect(0, 0, S.w, H, 'F'); };
    onNewPage(1);
    Object.assign(col, { x: S.w + S.gap, w: W - S.w - S.gap - M });
  }

  /* ---- header ---- */
  let photoDone = false;
  if (T.band) {
    const B = T.band, withPhoto = !!m.photo;
    d.setFillColor(...B.fill); d.rect(0, 0, W, B.h, 'F');
    // A row of kolam dots along the bottom of the band
    d.setFillColor(...T.mark); for (let x = W - M; x > W * 0.55; x -= 11) d.circle(x, B.h - 9, 1.2, 'F');
    if (withPhoto) photoDone = photo(W - M - 38, B.h / 2 - 2, 36, [255, 255, 255]);
    Object.assign(col, { y: 26, w: W - 2 * M - (photoDone ? 96 : 0) });
    put(m.name || 'Your name', { size: 23, bold: true, c: B.name, lh: 1.2 });
    if (m.role) put(m.role, { size: 11.5, bold: true, c: B.role });
    if (m.contact.length) put(m.contact.join('  |  '), { size: 9.3, c: B.soft });
    Object.assign(col, { y: Math.max(col.y, B.h) + 8, w: W - 2 * M });
  } else if (T.editorial) {
    const parts = (m.name || 'Your name').trim().split(/\s+/);
    const first = parts.length > 1 ? parts.slice(0, -1).join(' ') + ' ' : parts[0], last = parts.length > 1 ? parts.at(-1) : '';
    let size = 32;
    const width = () => { d.setFont('helvetica', 'bold'); d.setFontSize(size); const a = d.getTextWidth(clean(first)); d.setFont('times', 'italic'); return a + d.getTextWidth(clean(last)); };
    while (size > 18 && width() > col.w) size -= 1;
    d.setFont('helvetica', 'bold'); d.setFontSize(size); d.setTextColor(...T.name);
    const fw = d.getTextWidth(clean(first));
    d.text(clean(first), col.x, col.y + size * 0.9);
    if (last) { d.setFont('times', 'italic'); d.setTextColor(...T.accent); d.text(clean(last), col.x + fw, col.y + size * 0.9); }
    col.y += size * 1.18;
    if (m.role) put(m.role, { size: 11.5, c: T.role });
    if (m.contact.length) {
      col.y += 5; d.setDrawColor(...T.rule); d.setLineWidth(T.ruleW); d.line(col.x, col.y, col.x + col.w, col.y); col.y += 6;
      put(m.contact.join('   |   '), { size: 9.3, c: SOFT });
      col.y += 2; d.line(col.x, col.y, col.x + col.w, col.y); col.y += 2;
    }
  } else {
    put(m.name || 'Your name', { size: T.serif ? 24 : leftSide ? 23 : 21, bold: true, font: headFont, c: T.name, lh: 1.2, center: T.center });
    if (m.role) put(m.role, { size: 11, c: T.role, bold: !!T.boldRole, center: T.center });
    if (m.contact.length && !leftSide) put(m.contact.join('  |  '), { size: 9.5, c: SOFT, center: T.center });
    if (T.center) { col.y += 6; d.setDrawColor(...T.rule); d.setLineWidth(T.ruleW); d.line(M + col.w * 0.3, col.y, W - M - col.w * 0.3, col.y); col.y += 4; }
    if (leftSide) { col.y += 3; d.setDrawColor(...T.role); d.setLineWidth(1.4); d.line(col.x, col.y, col.x + 34, col.y); col.y += 2; }
  }

  const { main, side } = arrange(m, template);
  const narrow = () => col.w < 220;

  function section(s) {
    col.y += (T.tight ? 6 : 9) * k; need(34 * k);
    put(T.serif ? s.t : s.t.toUpperCase(), { size: T.serif ? (T.editorial ? 14 : 12.5) : narrow() ? 9.5 : 10.5, bold: true, font: headFont, c: pal.head });
    if (!T.serif) {
      d.setDrawColor(...pal.rule); d.setLineWidth(T.ruleW); d.line(col.x, col.y + 1, col.x + col.w, col.y + 1);
      if (T.dots) { d.setFillColor(...GOLD); [0, 7, 14].forEach((o) => d.circle(col.x + col.w - o, col.y - 4, 1.1, 'F')); }
      if (T.mark) { d.setFillColor(...T.mark); d.rect(col.x, col.y - 0.2, 26, 2.4, 'F'); }
    } else if (T.editorial) { d.setDrawColor(210); d.setLineWidth(0.5); d.line(col.x, col.y + 1, col.x + col.w, col.y + 1); }
    col.y += (T.tight ? 4 : 6) * k;
    const onLine = T.timeline && ON_LINE.has(s.t);
    for (const it of s.items) {
      const x0 = col.x, w0 = col.w, p0 = col.page;
      let y0 = col.y;
      if (onLine) { need(28 * k); y0 = col.y; col.x += 16; col.w -= 16; }
      item(it);
      if (onLine) {
        col.x = x0; col.w = w0;
        if (col.page === p0) { d.setDrawColor(...T.timeline); d.setLineWidth(0.8); d.line(x0 + 4, y0 + 6 * k, x0 + 4, col.y - 2); }
        d.setPage(p0); d.setFillColor(255, 255, 255); d.setDrawColor(...T.timeline); d.setLineWidth(1.4); d.circle(x0 + 4, y0 + 6 * k, 3, 'FD');
        d.setPage(col.page);
      }
      col.y += (T.tight ? 2 : 4) * k;
    }
  }

  function item(it) {
    if (it.h) {
      need(15 * k);
      if (it.r && narrow()) { put(it.h, { size: 10, bold: true, c: pal.strong }); put(it.r, { size: 9, c: pal.soft }); } else {
        let rw = 0;
        if (it.r) {
          d.setFont('helvetica', 'normal'); d.setFontSize(9.5 * k);
          rw = d.getTextWidth(clean(it.r)) + 14;
        }
        const y0 = col.y, w0 = col.w;
        col.w -= rw; put(it.h, { size: 10.5, bold: true, c: pal.strong }); col.w = w0;
        if (it.r) { d.setFont('helvetica', 'normal'); d.setFontSize(9.5 * k); d.setTextColor(...pal.soft); d.text(clean(it.r), col.x + col.w, y0 + 10.5 * k * 0.92, { align: 'right' }); }
      }
    }
    if (it.sub) put(it.sub, { size: 9.5, c: pal.soft });
    if (it.text) {
      if (it.lab && narrow()) { put(it.lab, { size: 9.5, bold: true, c: pal.strong }); put(it.text, { size: 9.5 }); } else if (it.lab) {
        const size = 10 * k, lh = 13.6 * k;
        d.setFont('helvetica', 'bold'); d.setFontSize(size);
        const lw = d.getTextWidth(clean(it.lab) + ': ');
        need(lh); d.setTextColor(...pal.strong); d.text(clean(it.lab) + ':', col.x, col.y + size * 0.92);
        const ls = d.splitTextToSize(clean(it.text), col.w - lw);
        d.setFont('helvetica', 'normal'); d.setTextColor(...pal.ink);
        ls.forEach((l, i) => { if (i) need(lh); d.text(l, col.x + lw, col.y + size * 0.92); col.y += lh; });
      } else put(it.text, { size: narrow() ? 9.5 : 10 });
    }
    for (const b of it.b || []) {
      const size = (narrow() ? 9.5 : 10) * k, lh = size * 1.36;
      d.setFont('helvetica', 'normal'); d.setFontSize(size);
      d.splitTextToSize(clean(b), col.w - 14).forEach((l, i) => {
        need(lh);
        if (!i) { d.setFillColor(...pal.bullet); d.circle(col.x + 4, col.y + 6.2 * k, 1.3, 'F'); }
        d.setTextColor(...pal.ink); d.text(l, col.x + 14, col.y + size * 0.92); col.y += lh;
      });
    }
  }

  if (!S) { main.forEach(section); return d; }

  if (leftSide) {
    /* ---- navy: photo and contact at the top of the dark column, written after the name ---- */
    const mainTop = col.y + 2;
    const side0 = { x: sideBox.x, w: sideBox.w };
    Object.assign(col, side0, { y: M });
    pal = { ...S.pal };
    if (m.photo && photo(S.w / 2, M + 46, 46, S.pal.head)) col.y = M + 108;
    if (m.contact.length) {
      put('CONTACT', { size: 9.5, bold: true, c: pal.head }); d.setDrawColor(...pal.rule); d.setLineWidth(0.6); d.line(col.x, col.y + 1, col.x + col.w, col.y + 1); col.y += 7;
      m.contact.forEach((c) => { put(c, { size: c.length > 30 ? 8.2 : 9, c: pal.ink, lh: 1.3 }); col.y += 3; });
    }
    const sideY = col.y;
    pal = { ...BASE, head: T.head, rule: T.rule };
    Object.assign(col, { x: S.w + S.gap, w: W - S.w - S.gap - M, y: mainTop, top: mainTop, page: 1 });
    d.setPage(1);
    main.forEach(section);
    const lastMain = col.page;
    if (side.length) {
      pal = { ...S.pal };
      d.setPage(1); Object.assign(col, side0, { page: 1, y: sideY, top: M });
      side.forEach(section);
    }
    d.setPage(Math.max(lastMain, col.page));
    return d;
  }

  /* ---- light sidebar on the right: main column first, then the side column ---- */
  const headerBottom = col.y + 6;
  const mainW = W - 2 * M - sideW - S.gap, sideX = W - M - sideW;
  const fillSide = (p) => { const top = p === 1 ? headerBottom : M - 12; d.setFillColor(...S.fill); d.roundedRect(sideX - 12, top, sideW + 24, H - M + 12 - top, 6, 6, 'F'); };
  Object.assign(col, { x: M, w: mainW, y: headerBottom, top: headerBottom });
  main.forEach(section);
  if (side.length) {
    const lastMain = col.page;
    // Fill first, text after: rectangles drawn later would cover the text.
    Object.assign(col, { x: sideX, w: sideW });
    onNewPage = (p) => { fillSide(p); col.y += 4; };
    d.setPage(1); col.page = 1; fillSide(1); col.y = col.top = headerBottom + 2;
    side.forEach(section);
    d.setPage(Math.max(lastMain, col.page));
  }
  return d;
}

export const fileName = (m) => (m.name || 'My').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_Resume.pdf';
