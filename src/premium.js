/**
 * Premium templates (paid). Ten original CareerKolam layouts, each built differently,
 * plus things only the paid PDFs have:
 *  - clickable email, phone, LinkedIn, GitHub and project links
 *  - a QR code to your LinkedIn or portfolio, for printed copies at walk-ins
 *  - "Highlights": your strongest numbers pulled out of your points as stat cards
 *  - a CGPA or percentage gauge, profile counts and section icons
 * Text stays real and selectable, in reading order, with standard section names, so ATS
 * software still reads it. The preview on the site is this same PDF, drawn by pdf.js.
 */
import { jsPDF } from 'jspdf';
import qrcode from 'qrcode-generator';
import { clean } from './pdftext.js';
import { PREMIUM, PREMIUM_IDS, isPremium } from './premiumMeta.js';

/** Sections that sit in a side column. */
export const PSIDE = new Set(['Skills', 'Languages', 'Certifications', 'Relevant coursework', 'Interests']);
/** Short sections that can sit two to a row. */
const SHORT = new Set(['Certifications', 'Achievements and activities', 'Languages', 'Interests', 'Relevant coursework']);
const TL = new Set(['Education', 'Projects', 'Internships and experience']);

export { PREMIUM, PREMIUM_IDS, isPremium };

/* ---------------------------------------------------------------- pure helpers (tested) */

/** Contact item kind, for its icon and link. */
export const kind = (s) => (/@/.test(s) ? 'mail' : /linkedin/i.test(s) ? 'link' : /^[+\d][\d\s()-]{6,}$/.test(s) ? 'phone' : /[./]/.test(s) ? 'web' : 'pin');
/** Where a contact item links to, or '' for none (a city). */
export function hrefOf(s) {
  s = String(s || '').trim();
  const k = kind(s);
  if (k === 'mail') return 'mailto:' + s;
  if (k === 'phone') return 'tel:' + s.replace(/[^\d+]/g, '');
  if (k === 'link' || k === 'web') return /^https?:\/\//i.test(s) ? s : 'https://' + s.replace(/^\/+/, '');
  return '';
}
const URLISH = /\b(?:https?:\/\/)?(?:[\w-]+\.)+(?:com|in|io|dev|app|me|org|net|ai|co|site|tech|xyz|page|link)(?:\/[^\s·|,]*)?/i;
/** First web address inside a line of text, as a link, or ''. */
export const urlIn = (s) => { const m = String(s || '').match(URLISH); return m ? hrefOf(m[0]) : ''; };
export const initials = (name) => {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] || '') + (w.length > 1 ? w.at(-1)[0] : '')).toUpperCase() || 'CV';
};
export const chipsOf = (t) => String(t || '').split(/\s*[,;|•]\s*/).map((s) => s.trim()).filter(Boolean);
/** The QR target: LinkedIn first, then a portfolio or GitHub. */
export const qrTarget = (m) => {
  const c = m.contact.find((x) => kind(x) === 'link') || m.contact.find((x) => kind(x) === 'web');
  return c ? { url: hrefOf(c), label: kind(c) === 'link' ? 'LinkedIn' : 'Portfolio' } : null;
};

/**
 * Highlights: the strongest numbers in the person's own points, as { value, label }.
 * Percentages and big numbers come first; years and tiny counts are skipped.
 */
export function highlights(m, n = 3) {
  const pts = m.secs.filter((s) => ['Projects', 'Internships and experience', 'Achievements and activities'].includes(s.t))
    .flatMap((s) => s.items.flatMap((it) => it.b || []));
  const out = [];
  const re = /(?:₹|Rs\.?\s?)?\d[\d,]*(?:\.\d+)?(?:\s?(?:%|\+|x\b|k\b|K\b|L\b|lakh|crore)|(?:st|nd|rd|th)\b)?/g;
  pts.forEach((p, order) => {
    for (const mt of p.matchAll(re)) {
      const v = mt[0].trim();
      const num = parseFloat(v.replace(/[^\d.]/g, ''));
      if (/^(19|20)\d{2}$/.test(v)) continue;
      const pct = /%/.test(v), ord = /(st|nd|rd|th)$/.test(v);
      if (!pct && !ord && num < 5 && !/\+|x|k|L/.test(v)) continue;
      const after = p.slice(mt.index + mt[0].length).split(/[,.;(]/)[0].trim().split(/\s+/).filter(Boolean);
      const before = p.slice(0, mt.index).split(/[,.;]/).pop().trim().split(/\s+/).filter(Boolean);
      let label = after.slice(0, ord ? 6 : 5).join(' ');
      if (after.length < 1 || (pct && after.length === 1 && before.length)) label = [...before.slice(-3), ...after.slice(0, 1)].join(' ');
      label = label.replace(/\s+(of|to|in|for|and|the|a|by|with|from|on|at)$/i, '');
      if (!label) continue;
      const score = pct ? 3 : ord && num <= 3 ? 1.8 : /,|k|L|lakh|crore|\+/.test(v) || num >= 100 ? 2 : 1;
      out.push({ value: v.replace(/\s+/g, ''), label, score, order });
      break; // one number per point
    }
  });
  return out.sort((a, b) => b.score - a.score || a.order - b.order).slice(0, n).sort((a, b) => a.order - b.order).map(({ value, label }) => ({ value, label }));
}

/** First education score as a gauge: { value: '8.4', label: 'CGPA', frac: 0.84 } or null. */
export function gaugeOf(m) {
  const ed = m.secs.find((s) => s.t === 'Education');
  for (const it of ed?.items || []) {
    const s = it.sub || '';
    let x = s.match(/(CGPA|GPA|SGPA|CPI)\s*:?\s*(\d{1,2}(?:\.\d{1,2})?)(?:\s*\/\s*(\d{1,2}))?/i);
    if (x) { const v = +x[2], out = +(x[3] || 10); if (v > 0 && v <= out) return { value: x[2], label: x[1].toUpperCase(), frac: v / out }; }
    x = s.match(/(\d{2}(?:\.\d{1,2})?)\s*%/);
    if (x && +x[1] <= 100) return { value: x[1] + '%', label: 'Score', frac: +x[1] / 100 };
  }
  return null;
}

/* ---------------------------------------------------------------- fonts */

/** Font files each template uses (src/fonts, SIL Open Font License). */
const SETS = { sans: ['Poppins-Regular', 'Poppins-SemiBold', 'Poppins-Bold', 'Poppins-Italic'], serif: ['DMSerifDisplay-Regular', 'DMSerifDisplay-Italic'], mono: ['SpaceMono-Regular', 'SpaceMono-Bold'] };
const USES = { ivory: ['sans', 'serif'], consultant: ['sans', 'serif'], midnight: ['sans', 'serif'], terminal: ['sans', 'mono'] };
export const fontsFor = (id) => (USES[id] || ['sans']).flatMap((s) => SETS[s]);
const FONTDATA = {};
const bin = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return s; };
/**
 * Load the fonts a template needs. read(name) returns the .ttf as an ArrayBuffer.
 * Without them the PDF still works, in the built-in Helvetica, Times and Courier.
 */
export async function loadPremiumFonts(id, read) {
  await Promise.all(fontsFor(id).filter((f) => !FONTDATA[f]).map(async (f) => { FONTDATA[f] = bin(await read(f)); }));
}
/** Register the loaded fonts in a document and return the family names to use. */
function useFonts(doc) {
  const add = (file, fam, style) => { doc.addFileToVFS(file + '.ttf', FONTDATA[file]); doc.addFont(file + '.ttf', fam, style); };
  const out = { SANS: 'helvetica', HEAVY: 'helvetica', SERIF: 'times', MONO: 'courier' };
  if (FONTDATA['Poppins-Regular'] && FONTDATA['Poppins-SemiBold'] && FONTDATA['Poppins-Bold'] && FONTDATA['Poppins-Italic']) {
    add('Poppins-Regular', 'Poppins', 'normal'); add('Poppins-SemiBold', 'Poppins', 'bold'); add('Poppins-Italic', 'Poppins', 'italic'); add('Poppins-SemiBold', 'Poppins', 'bolditalic');
    add('Poppins-Bold', 'PoppinsHeavy', 'bold'); add('Poppins-Bold', 'PoppinsHeavy', 'normal');
    out.SANS = 'Poppins'; out.HEAVY = 'PoppinsHeavy';
  }
  if (FONTDATA['DMSerifDisplay-Regular'] && FONTDATA['DMSerifDisplay-Italic']) {
    ['normal', 'bold'].forEach((st) => add('DMSerifDisplay-Regular', 'DMSerif', st)); ['italic', 'bolditalic'].forEach((st) => add('DMSerifDisplay-Italic', 'DMSerif', st));
    out.SERIF = 'DMSerif';
  }
  if (FONTDATA['SpaceMono-Regular'] && FONTDATA['SpaceMono-Bold']) { add('SpaceMono-Regular', 'SpaceMono', 'normal'); add('SpaceMono-Bold', 'SpaceMono', 'bold'); out.MONO = 'SpaceMono'; }
  return out;
}

/* ---------------------------------------------------------------- colour */

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const along = (stops, t) => {
  const cs = stops.map(rgb), n = cs.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(t * n)));
  return mix(cs[i], cs[i + 1], Math.min(1, t * n - i));
};

/* ---------------------------------------------------------------- PDF */

/** Build a premium A4 resume. Shrinks the type a little when that keeps it to one page. */
export function premiumPdf(m, id) {
  let first = null;
  for (const k of [1, 0.95, 0.9, 0.86]) {
    const d = draw(m, id, k);
    if (d.getNumberOfPages() === 1) return d;
    first ||= d;
  }
  return first;
}

function draw(m, id, k) {
  const real = new jsPDF({ unit: 'pt', format: 'a4' });
  let d = real;
  const W = real.internal.pageSize.getWidth(), PH = real.internal.pageSize.getHeight();
  let H = PH;
  const M = 38;
  const { SANS, HEAVY, SERIF, MONO } = useFonts(real);
  let F = SANS, FH = HEAVY;
  /* palette of the column being written */
  let pal = { ink: '#2b2a33', soft: '#646270', strong: '#17161d', head: '#17161d', accent: '#333333', rule: '#dddddd', bullet: '#333333', date: '#646270', chip: '#f1f1f4', chipLine: null, chipInk: '#2b2a33', link: null };

  const fill = (h) => d.setFillColor(...(Array.isArray(h) ? h : rgb(h)));
  const stroke = (h, w) => { d.setDrawColor(...(Array.isArray(h) ? h : rgb(h))); if (w != null) d.setLineWidth(w); };
  const ink = (h) => d.setTextColor(...(Array.isArray(h) ? h : rgb(h)));
  const font = (f, s, size) => { d.setFont(f, s); d.setFontSize(size * k); };
  const alpha = (a) => d.setGState(new d.GState({ opacity: a, 'stroke-opacity': a }));
  const link = (x, y, w, h, url) => { if (url && d === real) d.link(x, y, w, h, { url }); };

  /* writing cursor */
  const col = { x: M, w: W - 2 * M, y: M, page: 1, top: M, bottom: PH - M };
  let onPage = () => {};
  const goPage = (p) => {
    while (d.getNumberOfPages() < p) { d.addPage(); onPage(d.getNumberOfPages()); }
    d.setPage(p); col.page = p; col.y = col.top = contTop;
  };
  let contTop = M;
  const need = (h) => { if (col.y + h > col.bottom) goPage(col.page + 1); };
  const put = (s, { size = 9.6, style = 'normal', f = F, lh = 1.34, c = pal.ink, align = 'left', indent = 0, cs = 0, url = '' } = {}) => {
    size *= k; d.setFont(f, style); d.setFontSize(size); ink(c);
    for (const l of d.splitTextToSize(clean(s), col.w - indent)) {
      need(size * lh);
      const x = align === 'center' ? col.x + col.w / 2 : align === 'right' ? col.x + col.w : col.x + indent;
      d.text(l, x, col.y + size * 0.9, { align, charSpace: cs });
      if (url) link(align === 'left' ? x : col.x, col.y, Math.min(col.w, d.getTextWidth(l) + 2), size * 1.2, url);
      col.y += size * lh;
    }
  };
  /** One line, shrunk to fit. Returns the size used. */
  const fitLine = (s, x, y, w, { size, min = 14, style = 'bold', f = FH, c, align = 'left', angle = 0, cs = 0 }) => {
    s = clean(s); d.setFont(f, style); d.setFontSize(size);
    const tw = () => d.getTextWidth(s) + cs * s.length;
    while (size > min && tw() > w) { size -= 0.5; d.setFontSize(size); }
    ink(c); d.text(s, x, y, { align, angle, charSpace: cs });
    return size;
  };
  const caps = (t) => clean(t).toUpperCase();
  const tracked = (t, x, y, { size, c, cs = 0.9, style = 'bold', f = SANS, align = 'left' }) => {
    font(f, style, size); ink(c); d.text(clean(t), x, y, { charSpace: cs, align });
    return d.getTextWidth(clean(t)) + cs * clean(t).length;
  };

  /* ---------------- drawing pieces */
  function gradRect(x, y, w, h, stops, vertical = false) {
    const n = Math.max(8, Math.round((vertical ? h : w) / 4));
    for (let i = 0; i < n; i++) {
      d.setFillColor(...along(stops, i / (n - 1)));
      if (vertical) d.rect(x, y + (h / n) * i, w, h / n + 0.6, 'F'); else d.rect(x + (w / n) * i, y, w / n + 0.6, h, 'F');
    }
  }
  const diamond = (x, y, r) => d.lines([[r, r], [-r, r], [-r, -r], [r, -r]], x, y - r, [1, 1], 'F', true);
  function icon(kd, x, y, s, c) {
    stroke(c, 0.75); fill(c);
    if (kd === 'mail') { d.rect(x, y - s * 0.36, s, s * 0.72, 'S'); d.line(x, y - s * 0.36, x + s / 2, y + s * 0.05); d.line(x + s, y - s * 0.36, x + s / 2, y + s * 0.05); }
    else if (kd === 'phone') { d.roundedRect(x + s * 0.22, y - s * 0.5, s * 0.56, s, 1.2, 1.2, 'S'); d.line(x + s * 0.4, y + s * 0.3, x + s * 0.6, y + s * 0.3); }
    else if (kd === 'pin') { d.circle(x + s / 2, y - s * 0.12, s * 0.34, 'F'); d.triangle(x + s * 0.2, y + s * 0.02, x + s * 0.8, y + s * 0.02, x + s / 2, y + s * 0.52, 'F'); }
    else if (kd === 'link') { d.roundedRect(x, y - s * 0.5, s, s, 1.6, 1.6, 'F'); fill('#ffffff'); d.rect(x + s * 0.2, y - s * 0.12, s * 0.14, s * 0.44, 'F'); d.circle(x + s * 0.27, y - s * 0.28, s * 0.08, 'F'); d.rect(x + s * 0.45, y - s * 0.12, s * 0.13, s * 0.44, 'F'); d.rect(x + s * 0.58, y - s * 0.06, s * 0.2, s * 0.38, 'F'); }
    else { d.circle(x + s / 2, y, s / 2, 'S'); d.ellipse(x + s / 2, y, s * 0.2, s / 2, 'S'); d.line(x, y, x + s, y); }
  }
  /** Section icons: vector marks, never text. (x, y) is the top left of an s by s box. */
  function secIcon(t, x, y, s, c) {
    stroke(c, 0.9); fill(c);
    const cx = x + s / 2, cy = y + s / 2;
    switch (t) {
      case 'Summary': d.circle(cx, y + s * 0.32, s * 0.2, 'F'); d.ellipse(cx, y + s * 0.92, s * 0.36, s * 0.3, 'F'); break;
      case 'Education': d.lines([[s / 2, -s * 0.22], [s / 2, s * 0.22], [-s / 2, s * 0.22], [-s / 2, -s * 0.22]], x, y + s * 0.4, [1, 1], 'F', true); d.rect(x + s * 0.26, y + s * 0.5, s * 0.48, s * 0.24, 'F'); d.line(x + s * 0.92, y + s * 0.42, x + s * 0.92, y + s * 0.78); break;
      case 'Skills': d.circle(cx, cy, s * 0.3, 'S'); for (let a = 0; a < 8; a++) { const r = (a * Math.PI) / 4; d.line(cx + Math.cos(r) * s * 0.3, cy + Math.sin(r) * s * 0.3, cx + Math.cos(r) * s * 0.47, cy + Math.sin(r) * s * 0.47); } d.circle(cx, cy, s * 0.1, 'F'); break;
      case 'Projects': d.lines([[s * 0.38, 0], [s * 0.1, s * 0.12], [s * 0.52, 0], [0, s * 0.62], [-s, 0]], x, y + s * 0.16, [1, 1], 'S', true); break;
      case 'Internships and experience': d.roundedRect(x, y + s * 0.3, s, s * 0.6, 1.2, 1.2, 'S'); d.rect(x + s * 0.32, y + s * 0.1, s * 0.36, s * 0.2, 'S'); d.line(x, y + s * 0.56, x + s, y + s * 0.56); break;
      case 'Certifications': d.circle(cx, y + s * 0.38, s * 0.3, 'S'); d.lines([[-s * 0.12, s * 0.5], [s * 0.12, -s * 0.12], [s * 0.12, s * 0.12], [-s * 0.12, -s * 0.5]], cx - s * 0.12, y + s * 0.5, [1, 1], 'F', true); break;
      case 'Achievements and activities': { const pts = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.22 : s * 0.5, a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } d.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], 'F', true); break; }
      case 'Languages': d.circle(cx, cy, s * 0.46, 'S'); d.ellipse(cx, cy, s * 0.2, s * 0.46, 'S'); d.line(x + s * 0.04, cy, x + s * 0.96, cy); break;
      case 'Relevant coursework': d.rect(x + s * 0.08, y + s * 0.12, s * 0.38, s * 0.76, 'S'); d.rect(x + s * 0.54, y + s * 0.12, s * 0.38, s * 0.76, 'S'); break;
      default: d.circle(cx - s * 0.17, cy - s * 0.08, s * 0.2, 'F'); d.circle(cx + s * 0.17, cy - s * 0.08, s * 0.2, 'F'); d.triangle(x + s * 0.12, cy, x + s * 0.88, cy, cx, y + s * 0.92, 'F');
    }
  }
  /** Contact items laid in wrapping rows, each with an icon and a link. */
  function rows(items, size, w, gap = 14, is = 9) {
    font(F, 'normal', size);
    const out = [[]]; let used = 0;
    for (const t0 of items) {
      const t = clean(t0), iw = is + 4 + d.getTextWidth(t);
      if (used && used + gap + iw > w) { out.push([]); used = 0; }
      out.at(-1).push({ k: kind(t0), t, w: iw, url: hrefOf(t0) }); used += (used ? gap : 0) + iw;
    }
    return out.filter((r) => r.length);
  }
  function drawRows(rs, x, y, w, { size, c, ic, align = 'left', lh = 1.6, gap = 14, is = 9 }) {
    for (const r of rs) {
      const tot = r.reduce((a, b) => a + b.w, 0) + gap * (r.length - 1);
      let cx = align === 'center' ? x + (w - tot) / 2 : align === 'right' ? x + w - tot : x;
      for (const it of r) {
        icon(it.k, cx, y - size * k * 0.32, is, ic);
        font(F, 'normal', size); ink(c); d.text(it.t, cx + is + 4, y);
        link(cx, y - size * k, it.w, size * k * 1.3, it.url);
        cx += it.w + gap;
      }
      y += size * k * lh;
    }
    return y;
  }
  /** Contact as a list, one per line (side columns). */
  function contactList(c, ic) {
    for (const t0 of m.contact) {
      const t = clean(t0);
      let size = 8.8;
      font(F, 'normal', size);
      while (size > 7 && d.getTextWidth(t) > col.w - 15) font(F, 'normal', (size -= 0.2));
      const ls = d.splitTextToSize(t, col.w - 15);
      need(ls.length * size * k * 1.35 + 4);
      icon(kind(t0), col.x, col.y + size * k * 0.6, 9, ic);
      ink(c); ls.forEach((l, i) => d.text(l, col.x + 15, col.y + size * k * 0.9 + i * size * k * 1.35));
      link(col.x, col.y, col.w, ls.length * size * k * 1.35, hrefOf(t0));
      col.y += ls.length * size * k * 1.35 + 5;
    }
  }
  const photo = (cx, cy, r, ring) => {
    if (!m.photo) return false;
    try {
      const fmt = /^data:image\/png/i.test(m.photo) ? 'PNG' : 'JPEG';
      if (ring) { fill(ring); d.circle(cx, cy, r + 3, 'F'); }
      d.saveGraphicsState(); d.circle(cx, cy, r, null); d.clip(); d.discardPath();
      d.addImage(m.photo, fmt, cx - r, cy - r, 2 * r, 2 * r);
      d.restoreGraphicsState();
      return true;
    } catch { try { d.restoreGraphicsState(); } catch { /* nothing to restore */ } return false; }
  };
  /** A vector QR code with a caption. Returns its height, or 0 when there is nothing to link. */
  function qr(x, y, size, { dark = '#111111', light = '#ffffff', caption = true, capColor = dark, pad = 4 } = {}) {
    const tg = qrTarget(m);
    if (!tg) return 0;
    const q = qrcode(0, 'M'); q.addData(tg.url); q.make();
    const n = q.getModuleCount(), cell = (size - 2 * pad) / n;
    fill(light); d.roundedRect(x, y, size, size, 3, 3, 'F');
    fill(dark);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d.rect(x + pad + c * cell, y + pad + r * cell, cell + 0.05, cell + 0.05, 'F');
    link(x, y, size, size, tg.url);
    if (!caption) return size;
    d.setFont(SANS, 'bold'); d.setFontSize(6.6); ink(capColor);
    d.text('Scan: ' + tg.label, x + size / 2, y + size + 8, { align: 'center', charSpace: 0.3 });
    return size + 10;
  }
  /** A ring gauge with the value in the middle. */
  function gauge(cx, cy, r, g, { track, bar, val, lab, w = 5 }) {
    stroke(track, w); d.circle(cx, cy, r, 'S');
    const n = Math.max(2, Math.round(80 * g.frac));
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / 80) * 2 * Math.PI; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    stroke(bar, w); d.setLineCap('round');
    d.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], 'S', false);
    d.setLineCap('butt');
    d.setFont(SANS, 'bold'); d.setFontSize(r * 0.62); ink(val); d.text(clean(g.value), cx, cy + r * 0.12, { align: 'center' });
    d.setFontSize(Math.max(5.6, r * 0.27)); ink(lab); d.text(g.label, cx, cy + r * 0.5, { align: 'center', charSpace: 0.4 });
  }
  function kolam(x0, y0, n, s, dir, dot, line) {
    stroke(line, 0.8);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i + j <= n && (i + j) % 2 === 0) d.circle(x0 + dir * (i * s + s / 2), y0 + j * s + s / 2, s * 0.62, 'S');
    fill(dot);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (i + j <= n + 1) d.circle(x0 + dir * i * s, y0 + j * s, 1.1, 'F');
  }
  function bullet(x, y, shape) {
    fill(pal.bullet); stroke(pal.bullet, 0.9);
    if (shape === 'square') d.rect(x - 1.3, y - 1.3, 2.6, 2.6, 'F');
    else if (shape === 'diamond') diamond(x, y, 1.9);
    else if (shape === 'dash') d.line(x - 2.5, y, x + 2, y);
    else if (shape === 'chevron') { d.line(x - 1.6, y - 2, x + 0.8, y); d.line(x + 0.8, y, x - 1.6, y + 2); }
    else d.circle(x, y, 1.35, 'F');
  }

  /* ---------------- items and sections */
  const opt = { bullet: 'dot', chips: true, dateStyle: 'bold', timeline: false, card: null };
  const narrow = () => col.w < 230;
  function chips(list, x0 = col.x) {
    const size = 8.5, h = 14 * k, pad = 6.5, gap = 3.6 * k;
    font(SANS, 'normal', size);
    let x = x0;
    need(h + 3);
    for (const c0 of list) {
      const t = clean(c0), w = Math.min(col.w, d.getTextWidth(t) + pad * 2);
      if (x > x0 && x + w > col.x + col.w) { x = x0; col.y += h + gap; need(h + 3); }
      const r = opt.chipRadius ?? h / 2;
      if (pal.chip) { fill(pal.chip); d.roundedRect(x, col.y, w, h, r, r, 'F'); }
      if (pal.chipLine) { stroke(pal.chipLine, 0.6); d.roundedRect(x, col.y, w, h, r, r, 'S'); }
      font(SANS, 'normal', size); ink(pal.chipInk);
      d.text(w < col.w ? t : d.splitTextToSize(t, w - pad * 2)[0], x + pad, col.y + h / 2 + size * k * 0.34);
      x += w + gap;
    }
    col.y += h + 4;
  }
  function item(it, sec) {
    if (it.h) {
      need(15);
      if (it.r && narrow()) { put(it.h, { size: 9.8, style: 'bold', c: pal.strong }); put(it.r, { size: 8.6, c: pal.date }); } else {
        const ds = opt.dateStyle === 'italic' ? 'italic' : opt.dateStyle === 'normal' ? 'normal' : 'bold';
        let rw = 0;
        if (it.r) { font(F, ds, 8.7); rw = d.getTextWidth(clean(it.r)) + 14; }
        const y0 = col.y, w0 = col.w, p0 = col.page;
        col.w -= rw; put(it.h, { size: 10.3, style: 'bold', c: pal.strong }); col.w = w0;
        if (it.r) {
          d.setPage(p0); font(F, ds, 8.7); ink(pal.date); const t = clean(it.r);
          if (opt.datePill) { const tw = d.getTextWidth(t); fill(opt.datePill); d.roundedRect(col.x + col.w - tw - 10, y0 - 0.5, tw + 10, 12.5 * k, 6 * k, 6 * k, 'F'); d.text(t, col.x + col.w - 5, y0 + 9 * k, { align: 'right' }); } else d.text(t, col.x + col.w, y0 + 9.4 * k, { align: 'right' });
          d.setPage(col.page);
        }
      }
    }
    if (it.sub) put(it.sub, { size: 9, c: pal.soft, style: opt.italicSub ? 'italic' : 'normal', url: urlIn(it.sub) });
    if (it.text) {
      if (sec.t === 'Skills' && opt.chips) {
        if (it.lab && narrow()) { put(it.lab.toUpperCase(), { size: 7.6, style: 'bold', c: pal.soft, cs: 0.6 }); col.y += 2; chips(chipsOf(it.text)); } else if (it.lab) {
          need(18); font(F, 'bold', 8.4); ink(pal.strong); d.text(d.splitTextToSize(clean(it.lab), 76)[0], col.x, col.y + 10 * k);
          chips(chipsOf(it.text), col.x + 82);
        } else chips(chipsOf(it.text));
      } else if (it.lab && narrow()) { put(it.lab, { size: 9, style: 'bold', c: pal.strong }); put(it.text, { size: 9 }); } else if (it.lab) {
        const size = 9.6, lh = 13 * k;
        font(F, 'bold', size); const lw = d.getTextWidth(clean(it.lab) + ': ');
        need(lh); ink(pal.strong); d.text(clean(it.lab) + ':', col.x, col.y + size * k * 0.9);
        const ls = d.splitTextToSize(clean(it.text), col.w - lw);
        font(F, 'normal', size); ink(pal.ink);
        ls.forEach((l, i) => { if (i) need(lh); d.text(l, col.x + lw, col.y + size * k * 0.9); col.y += lh; });
      } else put(it.text, { size: narrow() ? 9 : 9.6 });
    }
    for (const b of it.b || []) {
      const size = narrow() ? 9 : 9.6, lh = size * 1.34 * k;
      font(F, 'normal', size);
      d.splitTextToSize(clean(b), col.w - 13).forEach((l, i) => {
        need(lh);
        if (!i) bullet(col.x + 4, col.y + size * k * 0.58, opt.bullet);
        font(F, 'normal', size); ink(pal.ink); d.text(l, col.x + 13, col.y + size * k * 0.9); col.y += lh;
      });
    }
  }
  /** A section: heading, then items (on a timeline, or in cards, when the template asks). */
  function section(s, heading) {
    col.y += 6 * k; need(40);
    heading(s.t);
    const onLine = opt.timeline && TL.has(s.t);
    const carded = opt.card && opt.card.has(s.t);
    for (const it of s.items) {
      const x0 = col.x, w0 = col.w, p0 = col.page;
      if (onLine) { need(28); col.x += 16; col.w -= 16; }
      if (carded) { need(34); col.x += 10; col.w -= 18; col.y += 5; }
      const y0 = col.y;
      item(it, s);
      col.x = x0; col.w = w0;
      if (onLine) {
        if (col.page === p0) { stroke(opt.line, 0.8); d.line(x0 + 4, y0 + 7, x0 + 4, col.y - 1); }
        d.setPage(p0); fill(opt.dotFill || '#ffffff'); stroke(opt.line, 1.4); d.circle(x0 + 4, y0 + 6, 3, 'FD'); d.setPage(col.page);
      }
      if (carded) {
        col.y += 3;
        if (col.page === p0) { stroke(opt.cardLine, 0.6); d.roundedRect(x0, y0 - 5, w0, col.y - y0 + 5, 4, 4, 'S'); fill(opt.cardBar); d.rect(x0, y0 - 5 + 4, 2.6, col.y - y0 - 3, 'F'); }
        col.y += 5;
      }
      col.y += 3 * k;
    }
  }
  /** Run fn on a tall scratch page and return the height it used (for cards drawn behind text). */
  function measure(fn, w) {
    const save = { d, H, ...col }, savedOn = onPage;
    d = new jsPDF({ unit: 'pt', format: [W, 4000] }); useFonts(d); H = 4000; onPage = () => {};
    Object.assign(col, { y: 0, page: 1, top: 0, bottom: 4000, w: w ?? col.w });
    fn();
    const h = col.y;
    d = save.d; H = save.H; onPage = savedOn;
    Object.assign(col, { x: save.x, w: save.w, y: save.y, page: save.page, top: save.top, bottom: save.bottom });
    return h;
  }
  /** Two short sections side by side; both start on the same line. */
  function pair(a, b, heading, gap = 22) {
    const x0 = col.x, w0 = col.w, y0 = col.y, p0 = col.page, half = (w0 - gap) / 2;
    Object.assign(col, { x: x0, w: half }); section(a, heading);
    const endA = { y: col.y, p: col.page };
    d.setPage(p0); Object.assign(col, { x: x0 + half + gap, w: half, y: y0, page: p0 });
    if (b) section(b, heading);
    const endB = { y: col.y, p: col.page };
    const end = endA.p > endB.p || (endA.p === endB.p && endA.y > endB.y) ? endA : endB;
    d.setPage(end.p); Object.assign(col, { x: x0, w: w0, y: end.y, page: end.p });
  }
  /** Sections in order, with runs of short ones paired side by side. */
  function flow(secs, heading) {
    for (let i = 0; i < secs.length; i++) {
      const s = secs[i], nx = secs[i + 1];
      if (SHORT.has(s.t) && nx && SHORT.has(nx.t)) { pair(s, nx, heading); i++; } else section(s, heading);
    }
  }

  d.setProperties({ title: clean(m.name || 'Resume') + ' - Resume', subject: clean(m.role || ''), creator: 'CareerKolam' });
  const name = m.name || 'Your name';
  const hl = highlights(m);
  const g = gaugeOf(m);
  const count = (t) => m.secs.find((s) => s.t === t)?.items.reduce((a, it) => a + (it.h ? 1 : (it.b || []).length), 0) || 0;

  /* ================================================================ templates */
  const T = {
    /* 1. Spotlight: gradient hero, photo, QR, Highlights cards, icon headings */
    spotlight() {
      const G = ['#1e2a78', '#5a3aa6', '#d1477a'];
      pal = { ...pal, ink: '#2b2a36', soft: '#615d77', strong: '#1b1a38', head: '#1e2a78', rule: '#e6e2f1', bullet: '#d1477a', date: '#5a3aa6', chip: '#efeaf8', chipInk: '#3b2a6a' };
      onPage = (p) => { if (p > 1) gradRect(0, 0, W, 5, G); };
      const hasPh = !!m.photo, hasQr = !!qrTarget(m);
      const tw = W - 2 * M - (hasPh ? 100 : 0) - (hasQr ? 74 : 0);
      const rs = rows(m.contact, 8.6, tw);
      const h = Math.max(120, 44 + 24 + (m.role ? 20 : 0) + rs.length * 13.8 + 22);
      gradRect(0, 0, W, h, G);
      alpha(0.1); stroke('#ffffff', 18); d.circle(W - 30, -10, 90, 'S'); d.setLineWidth(8); d.circle(W * 0.46, h + 20, 70, 'S'); alpha(1);
      let rx = W - M;
      if (hasQr) { qr(rx - 62, h / 2 - 36, 62, { dark: '#1e2a78', capColor: '#ffffff' }); rx -= 76; }
      if (hasPh) photo(rx - 43, h / 2, 42, '#ffffff');
      fitLine(name, M, 56, tw, { size: 32, c: '#ffffff' });
      let y = 56;
      if (m.role) { tracked(caps(m.role), M, y + 21, { size: 10.5, c: '#ffd2e4' }); y += 21; }
      drawRows(rs, M, y + 21, tw, { size: 8.6, c: '#ece8ff', ic: '#ffd2e4' });
      col.y = h + 16;
      // Highlights: stat cards
      if (hl.length >= 2) {
        const gap = 10, cw = (col.w - gap * (hl.length - 1)) / hl.length, ch = 50;
        hl.forEach((s, i) => {
          const x = M + i * (cw + gap);
          fill('#f6f3fc'); d.roundedRect(x, col.y, cw, ch, 6, 6, 'F');
          gradRect(x, col.y, 4, ch, G, true);
          font(SANS, 'bold', 20); ink(G[i % 3]); d.text(clean(s.value), x + 14, col.y + 23);
          font(SANS, 'normal', 8.4); ink('#4a4760'); d.text(d.splitTextToSize(clean(s.label), cw - 22).slice(0, 2), x + 14, col.y + 35);
        });
        col.y += ch + 4;
      }
      const head = (t) => {
        need(24);
        fill('#efeaf8'); d.circle(col.x + 9, col.y + 9, 9, 'F'); secIcon(t, col.x + 4, col.y + 4, 10, '#5a3aa6');
        tracked(caps(t), col.x + 25, col.y + 12.6, { size: 10.6, c: pal.head, cs: 0.8 });
        stroke(pal.rule, 0.6); d.line(col.x + 25, col.y + 17, col.x + col.w, col.y + 17);
        col.y += 22;
      };
      flow(m.secs, head);
    },

    /* 2. Dashboard: dark profile panel (name, photo, gauge, contact, skills, QR), carded main */
    dashboard() {
      const SW = 196, A = '#f0a33a';
      onPage = () => { fill('#1f232b'); d.rect(0, 0, SW, PH, 'F'); fill(A); d.rect(SW - 3, 0, 3, PH, 'F'); };
      onPage(1);
      const side = { ink: '#e7e9ed', soft: '#a7adb8', strong: '#ffffff', head: A, rule: '#3a3f49', bullet: A, date: '#c9ced8', chip: null, chipLine: A, chipInk: '#f1f2f4' };
      const main = { ink: '#2c2f36', soft: '#646a75', strong: '#1a1c21', head: '#1f232b', rule: '#dcdfe4', bullet: A, date: '#9a6a1c', chip: '#f4f5f7', chipInk: '#2c2f36' };
      const sx = 22, sw = SW - 44;
      // name and role first in reading order
      let y = M;
      if (m.photo && photo(SW / 2, y + 42, 42, A)) y += 96;
      const nl = (font(FH, 'bold', 24), d.splitTextToSize(clean(name), sw));
      ink('#ffffff'); nl.slice(0, 2).forEach((l, i) => d.text(l, SW / 2, y + 20 + i * 26 * k, { align: 'center' }));
      y += 20 + (Math.min(2, nl.length) - 1) * 26 * k + 8;
      if (m.role) { font(SANS, 'bold', 9.4); ink(A); d.splitTextToSize(caps(m.role), sw).forEach((l) => { d.text(l, SW / 2, y + 9, { align: 'center', charSpace: 0.8 }); y += 12; }); }
      const sideTop = y + 8;
      // main column
      pal = main; Object.assign(col, { x: SW + 26, w: W - SW - 26 - M, y: M - 4 });
      opt.card = new Set(['Projects', 'Internships and experience']); opt.cardLine = '#e3e6ea'; opt.cardBar = A; opt.bullet = 'square';
      let n = 0;
      const head = (t) => {
        need(26); n++;
        fill('#1f232b'); d.roundedRect(col.x, col.y, 22, 18, 3, 3, 'F');
        font(SANS, 'bold', 9.5); ink(A); d.text(String(n).padStart(2, '0'), col.x + 11, col.y + 12.4, { align: 'center' });
        tracked(caps(t), col.x + 30, col.y + 12.6, { size: 10.6, c: pal.head, cs: 0.8 });
        col.y += 26;
      };
      const mainSecs = m.secs.filter((s) => !PSIDE.has(s.t));
      mainSecs.forEach((s, i) => {
        section(s, head);
        if (i === 0 && s.t === 'Summary' && hl.length >= 2) {
          // the person's best numbers, as dark tiles
          const gap = 8, cw = (col.w - gap * (hl.length - 1)) / hl.length, ch = 44;
          need(ch + 6); col.y += 4;
          hl.forEach((h2, j) => {
            const x = col.x + j * (cw + gap);
            fill('#1f232b'); d.roundedRect(x, col.y, cw, ch, 5, 5, 'F'); fill(A); d.rect(x, col.y + ch - 3, cw, 3, 'F');
            font(HEAVY, 'bold', 16); ink(A); d.text(clean(h2.value), x + 10, col.y + 20);
            font(SANS, 'normal', 7.6); ink('#e7e9ed'); d.text(d.splitTextToSize(clean(h2.label), cw - 18).slice(0, 2), x + 10, col.y + 31);
          });
          col.y += ch + 2;
        }
      });
      const lastMain = col.page;
      // the panel
      pal = side; d.setPage(1); Object.assign(col, { x: sx, w: sw, y: sideTop, page: 1, top: M, bottom: PH - M });
      const sh = (t) => { need(24); tracked(caps(t), col.x, col.y + 9.5, { size: 9, c: A, cs: 1 }); col.y += 14; stroke(side.rule, 0.6); d.line(col.x, col.y, col.x + col.w, col.y); col.y += 7; };
      if (g) {
        need(80);
        gauge(col.x + 30, col.y + 32, 26, g, { track: '#3a3f49', bar: A, val: '#ffffff', lab: '#a7adb8', w: 5 });
        font(SANS, 'normal', 8.2); ink('#c9ced8');
        const ed = m.secs.find((s) => s.t === 'Education').items[0];
        d.text(d.splitTextToSize(clean(ed.h), col.w - 70).slice(0, 3), col.x + 68, col.y + 24);
        col.y += 72;
      }
      if (m.contact.length) { sh('Contact'); contactList('#e7e9ed', A); }
      m.secs.filter((s) => PSIDE.has(s.t)).forEach((s) => section(s, sh));
      if (qrTarget(m) && col.page === 1 && col.y + 84 < col.bottom) { col.y += 6; qr(col.x + (col.w - 64) / 2, col.y, 64, { dark: '#1f232b', capColor: '#c9ced8' }); col.y += 76; }
      d.setPage(Math.max(lastMain, col.page));
    },

    /* 3. Bento: header card, then every section in a tinted card, short ones side by side */
    bento() {
      const A = '#0f7b5f', TINT = '#eef6f2', PAGE = '#f7faf8';
      onPage = () => { fill(PAGE); d.rect(0, 0, W, PH, 'F'); };
      onPage(1);
      pal = { ...pal, ink: '#26302c', soft: '#5d6b65', strong: '#0b3a2c', head: '#0b3a2c', rule: '#cfe3da', bullet: A, date: A, chip: '#ffffff', chipLine: '#9ccdb9', chipInk: '#0b3a2c' };
      opt.datePill = '#d7ece3';
      // header card
      const hasPh = !!m.photo, x = M, w = W - 2 * M, tw = w - 36 - 90;
      const rs = rows(m.contact, 8.6, tw);
      const h = Math.max(hasPh ? 100 : 0, 30 + 30 + (m.role ? 18 : 0) + rs.length * 13.8 + 6);
      fill('#0b3a2c'); d.roundedRect(x, M - 8, w, h, 10, 10, 'F');
      if (hasPh) { stroke(A, 6); d.circle(x + w - 58, M - 8 + h / 2, 44, 'S'); photo(x + w - 58, M - 8 + h / 2, 36, '#9ccdb9'); } else { stroke(A, 6); d.circle(x + w - 50, M - 8 + h / 2, 30, 'S'); stroke('#9fe0c6', 1.2); d.circle(x + w - 50, M - 8 + h / 2, 20, 'S'); }
      fitLine(name, x + 18, M + 26, tw, { size: 28, c: '#ffffff' });
      let y = M + 26;
      if (m.role) { tracked(caps(m.role), x + 18, y + 18, { size: 10, c: '#9fe0c6' }); y += 18; }
      drawRows(rs, x + 18, y + 18, tw, { size: 8.6, c: '#d9eee5', ic: '#9fe0c6' });
      col.y = M - 8 + h + 10;
      const head = (t) => { need(22); secIcon(t, col.x, col.y + 1, 11, A); tracked(caps(t), col.x + 17, col.y + 10.5, { size: 10, c: pal.head, cs: 0.8 }); col.y += 18; };
      const card = (s, w2) => measure(() => { col.x = 0; section(s, head); }, w2 - 28) + 12;
      const drawCard = (s, x2, w2, h2) => {
        fill(TINT); d.roundedRect(x2, col.y, w2, h2, 8, 8, 'F');
        const y0 = col.y; Object.assign(col, { x: x2 + 14, w: w2 - 28, y: y0 + 2 }); section(s, head);
        Object.assign(col, { x: M, w: W - 2 * M, y: y0 });
      };
      const secs = m.secs, gap = 10;
      for (let i = 0; i < secs.length; i++) {
        const s = secs[i], nx = secs[i + 1];
        const two = nx && (SHORT.has(s.t) || s.t === 'Skills' || s.t === 'Education') && (SHORT.has(nx.t) || nx.t === 'Skills') && !(s.t === 'Education' && nx.t !== 'Skills');
        if (two) {
          const hw = (col.w - gap) / 2, h1 = card(s, hw), h2 = card(nx, hw), hh = Math.max(h1, h2);
          if (hh < PH - 2 * M) { need(hh); const y0 = col.y; drawCard(s, M, hw, hh); col.y = y0; drawCard(nx, M + hw + gap, hw, hh); col.y = y0 + hh + gap; i++; continue; }
        }
        const hh = card(s, col.w);
        if (hh < PH - 2 * M) { need(hh); const y0 = col.y; drawCard(s, M, col.w, hh); col.y = y0 + hh + gap; } else { Object.assign(col, { x: M + 14, w: col.w - 28 }); section(s, head); Object.assign(col, { x: M, w: W - 2 * M }); col.y += gap; }
      }
    },

    /* 4. Vertical: name running up a gradient band beside the photo */
    vertical() {
      const BW = 112, G = ['#ff5f6d', '#ff8a5b', '#ffc371'];
      onPage = (p) => { gradRect(0, 0, p === 1 ? BW : 14, PH, G, true); };
      onPage(1);
      pal = { ...pal, ink: '#30282f', soft: '#6e6370', strong: '#2b1d2c', head: '#2b1d2c', rule: '#f3e1dc', bullet: '#ff6a5c', date: '#e0553f', chip: '#fff0ea', chipInk: '#8a2f22' };
      let top = M;
      if (m.photo && photo(BW / 2, M + 40, 38, '#ffffff')) top = M + 92;
      // the name, rotated, reading upwards
      const avail = PH - top - M - (qrTarget(m) ? 92 : 0);
      fitLine(name, BW / 2 + 13, PH - M - (qrTarget(m) ? 92 : 0), avail, { size: 46, min: 22, c: '#ffffff', angle: 90 });
      if (qrTarget(m)) qr(BW / 2 - 32, PH - M - 78, 64, { dark: '#2b1d2c', capColor: '#ffffff' });
      Object.assign(col, { x: BW + 26, w: W - BW - 26 - M, y: M });
      contTop = M;
      onPage = () => { gradRect(0, 0, 14, PH, G, true); };
      if (m.role) { tracked(caps(m.role), col.x, col.y + 11, { size: 12, c: '#e0553f', cs: 1.2 }); col.y += 20; }
      if (m.contact.length) col.y = drawRows(rows(m.contact, 8.6, col.w), col.x, col.y + 8, col.w, { size: 8.6, c: pal.soft, ic: '#ff6a5c' }) - 4;
      gradRect(col.x, col.y + 2, col.w, 2.4, G); col.y += 8;
      const head = (t) => { need(22); tracked(caps(t), col.x, col.y + 11, { size: 11, c: pal.head, cs: 1 }); gradRect(col.x, col.y + 15, 28, 2.4, G); col.y += 22; };
      flow(m.secs, head);
    },

    /* 5. Infographic: monogram, at-a-glance tiles, icon headings, timeline, paired short sections */
    infographic() {
      const A = '#4a2c5e', B = '#c2185b', TILE = '#f4eff7';
      pal = { ...pal, ink: '#2f2a34', soft: '#6b6273', strong: '#2a1a38', head: '#3b2350', rule: '#e3d9ea', bullet: B, date: B, chip: TILE, chipInk: '#3b2350' };
      opt.timeline = true; opt.line = '#c9b5d6'; opt.dotFill = '#ffffff';
      const r = 30;
      fill(A); d.circle(M + r, M + r, r, 'F'); stroke('#ffffff', 0.8); d.circle(M + r, M + r, r - 4, 'S');
      font(SERIF, 'bold', 22); ink('#ffffff'); d.text(initials(name), M + r, M + r + 7.6, { align: 'center' });
      const x = M + 2 * r + 16, w = W - M - x;
      fitLine(name, x, M + 24, w, { size: 28, c: '#2a1a38' });
      if (m.role) tracked(caps(m.role), x, M + 41, { size: 10, c: B });
      if (m.contact.length) drawRows(rows(m.contact, 8.4, w), x, M + 57, w, { size: 8.4, c: pal.soft, ic: A });
      col.y = M + 2 * r + 4 + Math.max(0, rows(m.contact, 8.4, w).length - 1) * 13;
      // at a glance
      const tiles = [];
      if (g) tiles.push({ g });
      [['Projects', 'Projects'], ['Internships and experience', 'Internships'], ['Certifications', 'Certificates'], ['Achievements and activities', 'Achievements']]
        .forEach(([t, l]) => { const c = count(t); if (c) tiles.push({ n: c, l, t }); });
      if (tiles.length >= 2) {
        col.y += 8;
        const list = tiles.slice(0, 4), gap = 8, tw2 = (col.w - gap * (list.length - 1)) / list.length, th = 58;
        list.forEach((tl, i) => {
          const tx = M + i * (tw2 + gap);
          fill(TILE); d.roundedRect(tx, col.y, tw2, th, 6, 6, 'F');
          if (tl.g) { gauge(tx + 30, col.y + th / 2, 20, tl.g, { track: '#e3d9ea', bar: B, val: A, lab: pal.soft, w: 4.5 }); font(SANS, 'bold', 9); ink(A); d.text('Education', tx + 58, col.y + 25); font(SANS, 'normal', 7.6); ink(pal.soft); d.text(d.splitTextToSize(clean(m.secs.find((s) => s.t === 'Education').items[0].h), tw2 - 64).slice(0, 2), tx + 58, col.y + 35); }
          else { secIcon(tl.t, tx + 12, col.y + 12, 13, B); font(HEAVY, 'bold', 24); ink(A); d.text(String(tl.n), tx + 12, col.y + 49); font(SANS, 'bold', 9); ink(pal.soft); d.text(tl.l, tx + 32, col.y + 22); }
        });
        col.y += th + 2;
      }
      const head = (t) => { need(24); fill(A); d.roundedRect(col.x, col.y, 18, 18, 4, 4, 'F'); secIcon(t, col.x + 4, col.y + 4, 10, '#ffffff'); tracked(caps(t), col.x + 26, col.y + 12.6, { size: 10.4, c: pal.head, cs: 0.8 }); col.y += 25; };
      flow(m.secs, head);
    },

    /* 6. Terminal: a code editor window */
    terminal() {
      const BG = '#fbfcfe', BAR = '#e8edf5', KEY = '#7c3aed', FN = '#0b5cad', STR = '#b45309', COM = '#16803c';
      const GX = M + 22;
      onPage = (p) => {
        fill(BG); d.rect(0, 0, W, PH, 'F');
        const top = p === 1 ? M - 22 : M - 14;
        stroke('#cfd8e6', 0.8); d.roundedRect(M - 14, top, W - 2 * M + 28, PH - M + 14 - top, 6, 6, 'S');
        fill('#f1f4f9'); d.rect(M - 13.6, top + (p === 1 ? 24 : 0.5), 24, PH - M + 13.5 - top - (p === 1 ? 24 : 1), 'F');
        // line-number ticks in the gutter, not text
        fill('#c3ccda'); for (let y = (p === 1 ? M + 16 : M); y < PH - M; y += 13) d.rect(M - 4, y, 6, 1, 'F');
      };
      onPage(1);
      // title bar
      fill(BAR); d.roundedRect(M - 14, M - 22, W - 2 * M + 28, 24, 6, 6, 'F'); d.rect(M - 14, M - 6, W - 2 * M + 28, 8, 'F');
      [['#ff5f57', 0], ['#febc2e', 12], ['#28c840', 24]].forEach(([c, o]) => { fill(c); d.circle(M - 2 + o, M - 10, 3.6, 'F'); });
      fill('#ffffff'); d.roundedRect(M + 40, M - 18, 110, 16, 3, 3, 'F'); fill(FN); d.rect(M + 48, M - 12, 8, 6, 'F'); fill('#c3ccda'); d.rect(M + 62, M - 10.5, 60, 3, 'F');
      pal = { ...pal, ink: '#262b38', soft: '#5a6378', strong: FN, head: KEY, rule: '#dbe3f0', bullet: KEY, date: COM, chip: '#f3efff', chipLine: '#d6c8ff', chipInk: '#4c1d95' };
      opt.bullet = 'chevron'; opt.chipRadius = 2.5; opt.dateStyle = 'normal';
      Object.assign(col, { x: GX, w: W - M - GX, y: M + 14 });
      contTop = M;
      const hasQr = !!qrTarget(m), tw = col.w - (hasQr ? 80 : 0);
      fitLine(name, col.x, col.y + 22, tw, { size: 28, f: MONO, c: '#111827' });
      col.y += 30;
      if (m.role) { font(MONO, 'bold', 11); ink(STR); d.text(clean(m.role), col.x, col.y + 10); col.y += 18; }
      if (m.contact.length) col.y = drawRows(rows(m.contact, 8.6, tw), col.x, col.y + 8, tw, { size: 8.6, c: '#374151', ic: FN }) - 2;
      if (hasQr) qr(W - M - 64, M + 4, 62, { dark: '#111827', light: '#ffffff', capColor: '#5a6378' });
      col.y = Math.max(col.y, hasQr ? M + 82 : 0) + 4;
      const head = (t) => {
        need(24);
        font(MONO, 'bold', 11.5); ink('#9aa5b8'); d.text('##', col.x, col.y + 12);
        ink(KEY); d.text(caps(t), col.x + d.getTextWidth('## '), col.y + 12);
        col.y += 17; stroke(pal.rule, 0.7); d.setLineDashPattern([2, 2], 0); d.line(col.x, col.y, col.x + col.w, col.y); d.setLineDashPattern([], 0); col.y += 6;
      };
      flow(m.secs, head);
    },

    /* 7. Midnight: dark page, gold, QR, timeline */
    midnight() {
      const BG = '#0d1424', GOLD = '#e3bf5c', CARD = '#152036';
      FH = SERIF;
      onPage = () => { fill(BG); d.rect(0, 0, W, PH, 'F'); fill(GOLD); d.rect(0, 0, W, 3, 'F'); };
      onPage(1);
      pal = { ...pal, ink: '#d9dee8', soft: '#9aa6bb', strong: '#ffffff', head: GOLD, rule: '#2a3550', bullet: GOLD, date: GOLD, chip: CARD, chipLine: '#3a4a6e', chipInk: '#e8ecf4' };
      opt.timeline = true; opt.line = GOLD; opt.dotFill = BG;
      const hasPh = !!m.photo, hasQr = !!qrTarget(m);
      let x = M;
      if (hasPh && photo(M + 40, M + 40, 38, GOLD)) x = M + 96;
      const tw = W - M - x - (hasQr ? 80 : 0);
      fitLine(name, x, M + 30, tw, { size: 34, c: '#ffffff' });
      let y = M + 30;
      if (m.role) { tracked(caps(m.role), x, y + 19, { size: 10.5, c: GOLD, cs: 1.4 }); y += 19; }
      if (m.contact.length) y = drawRows(rows(m.contact, 8.6, tw), x, y + 19, tw, { size: 8.6, c: '#c4ccda', ic: GOLD });
      if (hasQr) qr(W - M - 66, M - 4, 66, { dark: BG, light: '#ffffff', capColor: '#c4ccda' });
      col.y = Math.max(y, hasPh ? M + 84 : 0, hasQr ? M + 78 : 0) + 4;
      stroke(GOLD, 0.6); d.line(M, col.y, W - M, col.y); fill(GOLD); diamond(W / 2, col.y, 3.5); col.y += 8;
      const head = (t) => {
        need(24); fill(GOLD); diamond(col.x + 3.5, col.y + 8, 3.5);
        const tw2 = tracked(caps(t), col.x + 13, col.y + 11.6, { size: 10.5, c: GOLD, cs: 1.2 });
        stroke(pal.rule, 0.6); d.line(col.x + tw2 + 20, col.y + 8, col.x + col.w, col.y + 8);
        col.y += 20;
      };
      flow(m.secs, head);
    },

    /* 8. Consultant: Key results box, headings in a left margin */
    consultant() {
      const A = '#9e2235', GW = 108;
      FH = SERIF;
      pal = { ...pal, ink: '#2a2a30', soft: '#66646c', strong: '#16161a', head: A, rule: '#d9d4d5', bullet: A, date: '#66646c' };
      opt.bullet = 'dash'; opt.chips = false;
      fill(A); d.rect(0, 0, W, 5, 'F');
      onPage = (p) => { if (p > 1) { fill(A); d.rect(0, 0, W, 5, 'F'); stroke(pal.rule, 0.6); d.line(M + GW + 6, M - 6, M + GW + 6, PH - M + 6); } };
      fitLine(name, M, M + 28, (W - 2 * M) * 0.6, { size: 34, c: '#16161a' });
      let y = M + 36;
      if (m.role) { tracked(caps(m.role), M, y + 9, { size: 10.5, c: A }); y += 16; }
      let cy = M + 6;
      for (const t0 of m.contact) {
        font(F, 'normal', 8.8); ink(pal.ink); const t = clean(t0);
        d.text(t, W - M - 14, cy + 8, { align: 'right' }); icon(kind(t0), W - M - 9, cy + 5, 9, A);
        link(W - M - 14 - d.getTextWidth(t), cy, d.getTextWidth(t) + 14, 11, hrefOf(t0));
        cy += 13.5;
      }
      col.y = Math.max(y, cy) + 8;
      stroke('#16161a', 0.9); d.line(M, col.y, W - M, col.y); col.y += 10;
      // Key results
      if (hl.length >= 2) {
        const bx = M, bw = W - 2 * M, lh = 13 * k;
        const bh = 20 + hl.length * lh + 6;
        fill('#faf4f5'); d.rect(bx, col.y, bw, bh, 'F'); fill(A); d.rect(bx, col.y, 3, bh, 'F');
        tracked('KEY RESULTS', bx + 14, col.y + 14, { size: 8.8, c: A, cs: 1 });
        hl.forEach((s, i) => {
          const yy = col.y + 28 + i * lh;
          font(SANS, 'bold', 10); ink(A); d.text(clean(s.value), bx + 128, yy, { align: 'right' });
          font(SANS, 'normal', 9.4); ink(pal.ink); d.text(clean(s.label), bx + 136, yy);
        });
        col.y += bh + 6;
      }
      const top = col.y;
      stroke(pal.rule, 0.6); d.line(M + GW + 6, top, M + GW + 6, PH - M + 6);
      Object.assign(col, { x: M + GW + 18, w: W - 2 * M - GW - 18 });
      let gEnd = 0, gPage = 1;
      const head = (t) => {
        need(24);
        const x0 = col.x, w0 = col.w, y0 = col.y;
        Object.assign(col, { x: M, w: GW - 6 }); put(caps(t), { size: 8.6, style: 'bold', c: A, lh: 1.3, cs: 0.6 });
        fill(A); d.rect(M + GW + 4, y0 + 1, 4, 8, 'F');
        gEnd = col.y; gPage = col.page; Object.assign(col, { x: x0, w: w0, y: y0 + 0.5 });
      };
      for (const s of m.secs) { section(s, head); if (col.page === gPage) col.y = Math.max(col.y, gEnd + 4); }
    },

    /* 9. Rangoli: kolam border down the left, pill headings, QR */
    rangoli() {
      const MAG = '#8c1d58', SAF = '#e8902a', LN = '#efb46a';
      onPage = () => {
        fill('#fff8f0'); d.rect(0, 0, 30, PH, 'F');
        stroke(LN, 0.8);
        for (let y = 12; y < PH; y += 16) d.circle(15, y + 8, 7, 'S');
        fill(MAG); for (let y = 12; y <= PH; y += 16) { d.circle(15, y, 1.2, 'F'); d.circle(8, y + 8, 1, 'F'); d.circle(22, y + 8, 1, 'F'); }
      };
      onPage(1);
      kolam(W - 20, 14, 6, 11, -1, MAG, LN);
      pal = { ...pal, ink: '#2e2630', soft: '#6e6170', strong: '#2a1421', head: MAG, rule: '#f1d9e5', bullet: SAF, date: MAG, chip: '#fdf0df', chipInk: '#7a3d07' };
      Object.assign(col, { x: 52, w: W - 52 - M });
      contTop = M;
      const hasQr = !!qrTarget(m), tw = col.w - (hasQr ? 150 : 90);
      fitLine(name, col.x, M + 26, tw, { size: 30, c: MAG });
      col.y = M + 36;
      if (m.role) { tracked(caps(m.role), col.x, col.y + 9, { size: 10.5, c: '#c66a10' }); col.y += 18; }
      if (m.contact.length) col.y = drawRows(rows(m.contact, 8.6, tw), col.x, col.y + 8, tw, { size: 8.6, c: pal.soft, ic: SAF }) - 4;
      if (hasQr) qr(W - M - 128, M + 2, 58, { dark: MAG, light: '#fff8f0', capColor: MAG });
      col.y = Math.max(col.y, hasQr ? M + 72 : 0);
      fill(MAG); for (let x2 = col.x; x2 < W - M; x2 += 9) d.circle(x2, col.y + 6, (x2 - col.x) % 18 < 9 ? 1 : 0.6, 'F');
      col.y += 12;
      const head = (t) => {
        need(24);
        font(SANS, 'bold', 9.6); const tt = caps(t); const tw2 = d.getTextWidth(tt) + tt.length * 0.6;
        fill(MAG); d.roundedRect(col.x, col.y, tw2 + 20, 16, 8, 8, 'F');
        fill(SAF); d.circle(col.x + 9, col.y + 8, 2, 'F');
        ink('#ffffff'); d.text(tt, col.x + 15, col.y + 11.3, { charSpace: 0.6 });
        stroke(pal.rule, 0.8); d.line(col.x + tw2 + 26, col.y + 8, col.x + col.w, col.y + 8);
        col.y += 21;
      };
      flow(m.secs, head);
    },

    /* 10. Ivory: serif, flourish, short sections side by side */
    ivory() {
      FH = SERIF; opt.italicSub = true;
      const GOLD = '#b8955a';
      onPage = () => { fill('#fbf7ef'); d.rect(0, 0, W, PH, 'F'); stroke('#d9c49a', 0.6); d.rect(16, 16, W - 32, PH - 32, 'S'); d.setLineWidth(0.3); d.rect(19, 19, W - 38, PH - 38, 'S'); };
      onPage(1);
      pal = { ...pal, ink: '#2f2a24', soft: '#6b6155', strong: '#241c13', head: '#7a5a28', rule: '#c9ab72', bullet: GOLD, date: '#6b6155' };
      opt.bullet = 'diamond'; opt.chips = false; opt.dateStyle = 'italic';
      Object.assign(col, { x: M + 10, w: W - 2 * M - 20, y: M + 6 });
      contTop = M + 6;
      fitLine(name, W / 2, col.y + 26, col.w, { size: 34, c: '#2a2117', align: 'center' });
      col.y += 36;
      // flourish
      const cx = W / 2, fy = col.y + 2;
      stroke(GOLD, 0.8);
      d.lines([[18, -7, 40, 7, 64, 0]], cx + 7, fy, [1, 1], 'S', false); d.lines([[-18, -7, -40, 7, -64, 0]], cx - 7, fy, [1, 1], 'S', false);
      fill(GOLD); diamond(cx, fy, 3.4); d.circle(cx + 74, fy, 1.3, 'F'); d.circle(cx - 74, fy, 1.3, 'F');
      col.y += 10;
      if (m.role) put(m.role, { size: 13, style: 'italic', c: '#8c6a34', align: 'center' });
      col.y += 2;
      if (m.contact.length) col.y = drawRows(rows(m.contact, 9, col.w), col.x, col.y + 9, col.w, { size: 9, c: pal.soft, ic: GOLD, align: 'center' }) - 6;
      col.y += 8; stroke('#c9ab72', 1.4); d.line(col.x, col.y, col.x + col.w, col.y); col.y += 2.6; d.setLineWidth(0.5); d.line(col.x, col.y, col.x + col.w, col.y); col.y += 4;
      const head = (t) => {
        need(24);
        font(SERIF, 'bold', 13.5); ink(pal.head); const tt = clean(t), tw = d.getTextWidth(tt);
        const c2 = col.x + col.w / 2; d.text(tt, c2, col.y + 12, { align: 'center' });
        stroke('#c9ab72', 0.6); d.line(col.x, col.y + 8, c2 - tw / 2 - 12, col.y + 8); d.line(c2 + tw / 2 + 12, col.y + 8, col.x + col.w, col.y + 8);
        fill(GOLD); diamond(c2 - tw / 2 - 8, col.y + 8, 2.2); diamond(c2 + tw / 2 + 8, col.y + 8, 2.2);
        col.y += 21;
      };
      flow(m.secs, head);
    },
  };

  (T[id] || T.spotlight)();
  return real;
}
