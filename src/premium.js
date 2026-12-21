/**
 * Premium templates (paid). Original CareerKolam designs: every one is real, selectable
 * text written in reading order (header, main column, then any side column), with
 * standard section names, so ATS software reads it like a plain resume.
 *
 * One description per template drives both the PDF (premiumPdf) and the live preview
 * (premiumHtml + premium.css), so what people see is what they download.
 */
import { jsPDF } from 'jspdf';
import { clean } from './pdftext.js';
import { esc } from './utils.js';

/** Sections that sit in the side column of the two-column premium templates. */
export const PSIDE = new Set(['Skills', 'Languages', 'Certifications', 'Relevant coursework', 'Interests']);
/** Sections that hang on a timeline in templates that have one. */
const TL = new Set(['Education', 'Projects', 'Internships and experience']);

/*
 * layout:  single | left (side column on the left) | right | gutter (headings in a left gutter)
 * header:  how the name, role and contact are drawn
 * heading: how section headings are drawn
 */
export const PREMIUM = {
  aurora: {
    name: 'Aurora', photo: true, layout: 'single', header: 'gradient', heading: 'tick', chips: true, bullet: 'dot',
    grad: ['#262a6b', '#5b3a9c', '#c23f6e'],
    c: { name: '#ffffff', role: '#ffd2e4', bandSoft: '#e9e4ff', head: '#262a6b', accent: '#c23f6e', rule: '#e4dff0', strong: '#1b1a38', ink: '#2b2a36', soft: '#615d77', chip: '#efeaf8', chipInk: '#3b2a6a', bullet: '#c23f6e', date: '#5b3a9c' },
    note: 'A deep indigo-to-rose gradient header with your photo, skill chips and clean headings. One column, ATS-safe.',
  },
  graphite: {
    name: 'Graphite', photo: true, layout: 'left', header: 'side', heading: 'num', chips: true, bullet: 'square', sideW: 190,
    c: { name: '#23262d', role: '#c27a12', head: '#23262d', accent: '#f0a33a', rule: '#dcdfe4', strong: '#1a1c21', ink: '#2c2f36', soft: '#646a75', bullet: '#f0a33a', date: '#8a6a3a' },
    side: { fill: '#23262d', ink: '#e7e9ed', soft: '#a7adb8', strong: '#ffffff', head: '#f0a33a', rule: '#3a3f49', chip: null, chipLine: '#f0a33a', chipInk: '#f1f2f4', bullet: '#f0a33a', icon: '#f0a33a', edge: '#f0a33a' },
    note: 'Charcoal side column with amber details, your photo and skill chips. Numbered headings. ATS reads the main column first.',
  },
  ivory: {
    name: 'Ivory', photo: false, layout: 'single', header: 'center', heading: 'center', chips: false, bullet: 'diamond', serif: true, page: '#fbf7ef',
    c: { name: '#2a2117', role: '#8c6a34', head: '#7a5a28', accent: '#b8955a', rule: '#c9ab72', strong: '#241c13', ink: '#2f2a24', soft: '#6b6155', bullet: '#b8955a', date: '#6b6155' },
    note: 'Warm ivory paper, a centred serif name and gold double rules. Quiet luxury for formal roles. One column, ATS-safe.',
  },
  gutter: {
    name: 'Consultant', photo: false, layout: 'gutter', header: 'split', heading: 'gutter', chips: false, bullet: 'dash', gutterW: 112,
    c: { name: '#16161a', role: '#9e2235', head: '#9e2235', accent: '#9e2235', rule: '#d9d4d5', strong: '#16161a', ink: '#2a2a30', soft: '#66646c', bullet: '#9e2235', date: '#66646c' },
    note: 'Section names in a left margin with a fine rule, like a consulting CV. Crimson details, lots of white space.',
  },
  rangoli: {
    name: 'Rangoli', photo: false, layout: 'single', header: 'kolam', heading: 'pill', chips: true, bullet: 'dot',
    c: { name: '#8c1d58', role: '#c66a10', head: '#8c1d58', accent: '#e8902a', rule: '#f1d9e5', strong: '#2a1421', ink: '#2e2630', soft: '#6e6170', chip: '#fdf0df', chipInk: '#7a3d07', bullet: '#e8902a', date: '#8c1d58', kolamDot: '#8c1d58', kolamLine: '#efb46a' },
    note: 'A kolam corner drawn in saffron and magenta, pill headings and skill chips. Festive but professional. ATS-safe.',
  },
  emerald: {
    name: 'Emerald', photo: true, layout: 'right', header: 'side', heading: 'block', chips: true, bullet: 'dot', sideW: 186,
    c: { name: '#0b3a2c', role: '#0f7b5f', head: '#0b3a2c', accent: '#0f7b5f', rule: '#d5e6df', strong: '#0e2a21', ink: '#26302c', soft: '#5d6b65', bullet: '#0f7b5f', date: '#0f7b5f' },
    side: { fill: '#e6f3ed', ink: '#26302c', soft: '#5d6b65', strong: '#0b3a2c', head: '#0b3a2c', rule: '#bcd9cc', chip: '#ffffff', chipLine: '#7fbfa8', chipInk: '#0b3a2c', bullet: '#0f7b5f', icon: '#0f7b5f', block: '#0f7b5f' },
    note: 'Mint side column with your photo, contact and skill chips, emerald accents. ATS reads the main column first.',
  },
  midnight: {
    name: 'Midnight', photo: false, layout: 'single', header: 'diagonal', heading: 'diamond', chips: false, bullet: 'dot', timeline: true,
    c: { name: '#ffffff', role: '#e3bf5c', band: '#0f172a', head: '#0f172a', accent: '#d4a93c', rule: '#e2e5eb', strong: '#0f172a', ink: '#2a2f3a', soft: '#5f6675', bullet: '#d4a93c', date: '#8a6d1f', contact: '#2a2f3a', icon: '#d4a93c' },
    note: 'A midnight-blue header cut on a slant, gold diamonds and a timeline for education, projects and internships.',
  },
  blueprint: {
    name: 'Blueprint', photo: false, layout: 'single', header: 'grid', heading: 'code', chips: true, bullet: 'chevron',
    c: { name: '#0a1f4d', role: '#1f5eff', head: '#0a1f4d', accent: '#1f5eff', rule: '#c9d8ff', strong: '#0a1f4d', ink: '#262b38', soft: '#5a6378', chip: '#eef3ff', chipLine: '#b8cbff', chipInk: '#0a1f4d', bullet: '#1f5eff', date: '#1f5eff', band: '#f1f6ff', grid: '#dbe6ff' },
    note: 'An engineer’s blueprint: a grid header, code-style headings and skill chips. Made for tech and IT roles. ATS-safe.',
  },
  sunrise: {
    name: 'Sunrise', photo: true, layout: 'single', header: 'strip', heading: 'grad', chips: true, bullet: 'dot',
    grad: ['#ff5f6d', '#ff8a5b', '#ffc371'],
    c: { name: '#2b1d2c', last: '#ef4f5f', role: '#e0553f', head: '#2b1d2c', accent: '#ff6a5c', rule: '#f3e3df', strong: '#2b1d2c', ink: '#30282f', soft: '#6e6370', chip: '#fff0ea', chipInk: '#8a2f22', bullet: '#ff6a5c', date: '#e0553f' },
    note: 'A coral-to-gold strip down the page, a two-tone name, gradient rules and your photo. Bright and confident.',
  },
  monogram: {
    name: 'Monogram', photo: false, layout: 'single', header: 'monogram', heading: 'leader', chips: false, bullet: 'square', serifHead: true,
    c: { name: '#3b2350', role: '#8a6a9e', head: '#3b2350', accent: '#4a2c5e', rule: '#b9a5c7', strong: '#2a1a38', ink: '#2f2a34', soft: '#6b6273', bullet: '#8a6a9e', date: '#6b6273', strip: '#f3eef6', icon: '#4a2c5e' },
    note: 'Your initials in a plum badge, a tinted contact strip and serif headings with dotted leaders. Polished and personal.',
  },
};
export const PREMIUM_IDS = Object.keys(PREMIUM);
export const isPremium = (id) => Object.hasOwn(PREMIUM, id);

/* ---------------------------------------------------------------- helpers */

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** Colour at t (0..1) along a list of hex stops. */
const along = (stops, t) => {
  const cs = stops.map(rgb), n = cs.length - 1, i = Math.min(n - 1, Math.floor(t * n));
  return mix(cs[i], cs[i + 1], t * n - i);
};

/** Contact item kind, for its icon. */
export const kind = (s) => (/@/.test(s) ? 'mail' : /linkedin/i.test(s) ? 'link' : /^[+\d][\d\s()-]{6,}$/.test(s) ? 'phone' : /[./]/.test(s) ? 'web' : 'pin');
export const initials = (name) => {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] || '') + (w.length > 1 ? w.at(-1)[0] : '')).toUpperCase() || 'CV';
};
/** Skill line into chips: "Python, SQL; Excel" -> ['Python', 'SQL', 'Excel']. */
export const chipsOf = (t) => String(t || '').split(/\s*[,;|•]\s*/).map((s) => s.trim()).filter(Boolean);

/* ---------------------------------------------------------------- PDF */

/**
 * Build a premium A4 resume.
 * @returns {jsPDF}
 */
export function premiumPdf(m, id) {
  // Shrink the type a little when that keeps the resume on one page.
  let best = null;
  for (const k of [1, 0.95, 0.9]) {
    const d = draw(m, id, k);
    if (d.getNumberOfPages() === 1) return d;
    best ||= d;
  }
  return best;
}

function draw(m, id, k) {
  const P = PREMIUM[id];
  const C = P.c;
  const d = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight();
  const M = 38;
  const bodyFont = P.serif ? 'times' : 'helvetica';
  const headFont = P.serif || P.serifHead ? 'times' : 'helvetica';
  const fill = (h) => d.setFillColor(...rgb(h));
  const stroke = (h, w) => { d.setDrawColor(...rgb(h)); if (w) d.setLineWidth(w); };
  const ink = (h) => d.setTextColor(...rgb(h));
  const font = (f, s, size) => { d.setFont(f, s); d.setFontSize(size * k); };

  /* geometry */
  const SW = P.sideW || 0;
  const side = P.side;
  const sideBox = P.layout === 'left' ? { x: 22, w: SW - 44 } : P.layout === 'right' ? { x: W - SW + 20, w: SW - 40 } : null;
  const mainBox = P.layout === 'left' ? { x: SW + 26, w: W - SW - 26 - M }
    : P.layout === 'right' ? { x: M, w: W - SW - M - 24 }
      : P.layout === 'gutter' ? { x: M + P.gutterW + 16, w: W - 2 * M - P.gutterW - 16 }
        : { x: M, w: W - 2 * M };

  /* page furniture, drawn first on every page */
  function paint(p) {
    if (P.page) { fill(P.page); d.rect(0, 0, W, H, 'F'); }
    if (P.layout === 'left' || P.layout === 'right') {
      fill(side.fill); d.rect(P.layout === 'left' ? 0 : W - SW, 0, SW, H, 'F');
      if (side.edge) { fill(side.edge); d.rect(SW - 3, 0, 3, H, 'F'); }
    }
    if (P.layout === 'gutter') { stroke(C.rule, 0.6); d.line(M + P.gutterW + 6, p === 1 ? headerBottom : M - 6, M + P.gutterW + 6, H - M + 6); }
    if (P.header === 'strip') {
      const n = 60;
      for (let i = 0; i < n; i++) { d.setFillColor(...along(P.grad, i / (n - 1))); d.rect(0, (H / n) * i, 12, H / n + 0.6, 'F'); }
    }
    if (P.header === 'kolam' && p > 1) kolam(W - 20, 20, 4, 9, -1);
    if (p > 1 && P.header === 'gradient') gradRect(0, 0, W, 6);
    if (p > 1 && P.header === 'diagonal') { fill(C.band); d.rect(0, 0, W, 6, 'F'); }
    if (p > 1 && P.header === 'split') { fill(C.accent); d.rect(0, 0, W, 4, 'F'); }
  }
  function gradRect(x, y, w, h, stops = P.grad, vertical = false) {
    const n = Math.max(8, Math.round((vertical ? h : w) / 5));
    for (let i = 0; i < n; i++) {
      d.setFillColor(...along(stops, i / (n - 1)));
      if (vertical) d.rect(x, y + (h / n) * i, w, h / n + 0.6, 'F'); else d.rect(x + (w / n) * i, y, w / n + 0.6, h, 'F');
    }
  }
  /** A pulli kolam: a lattice of dots with interlaced loops, fading into a corner. */
  function kolam(x0, y0, n, s, dir = -1, dot = C.kolamDot, line = C.kolamLine) {
    stroke(line, 0.8);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (i + j > n) continue;
      const cx = x0 + dir * (i * s + s / 2), cy = y0 + j * s + s / 2;
      if ((i + j) % 2 === 0) d.circle(cx, cy, s * 0.62, 'S');
    }
    fill(dot);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (i + j <= n + 1) d.circle(x0 + dir * i * s, y0 + j * s, 1.1, 'F');
  }

  /* writing cursor: the column being written */
  const col = { x: mainBox.x, w: mainBox.w, y: M, page: 1, top: M };
  let pal = C;
  let headerBottom = M;
  const goPage = (p) => {
    while (d.getNumberOfPages() < p) { d.addPage(); paint(d.getNumberOfPages()); }
    d.setPage(p); col.page = p; col.y = col.top = M;
  };
  const need = (h) => { if (col.y + h > H - M + 6) goPage(col.page + 1); };
  /** Wrapped text in the current column. */
  const put = (s, { size = 9.6, style = 'normal', f = bodyFont, lh = 1.34, c = pal.ink, align = 'left', indent = 0, cs = 0 } = {}) => {
    size *= k; d.setFont(f, style); d.setFontSize(size); ink(c);
    for (const l of d.splitTextToSize(clean(s), col.w - indent)) {
      need(size * lh);
      const x = align === 'center' ? col.x + col.w / 2 : align === 'right' ? col.x + col.w : col.x + indent;
      d.text(l, x, col.y + size * 0.9, { align, charSpace: cs });
      col.y += size * lh;
    }
  };
  /** One line of text, shrunk to fit the width. Returns the size used. */
  const fitLine = (s, x, y, w, { size, min = 16, style = 'bold', f = headFont, c, align = 'left' }) => {
    s = clean(s);
    d.setFont(f, style); d.setFontSize(size);
    while (size > min && d.getTextWidth(s) > w) { size -= 0.5; d.setFontSize(size); }
    ink(c); d.text(s, x, y, { align });
    return size;
  };

  /* icons for contact lines: small vector marks, never text */
  function icon(k, x, y, s, c) {
    stroke(c, 0.7); fill(c);
    if (k === 'mail') { d.rect(x, y - s * 0.36, s, s * 0.72, 'S'); d.line(x, y - s * 0.36, x + s / 2, y + s * 0.05); d.line(x + s, y - s * 0.36, x + s / 2, y + s * 0.05); }
    else if (k === 'phone') { d.roundedRect(x + s * 0.22, y - s * 0.5, s * 0.56, s, 1.2, 1.2, 'S'); d.line(x + s * 0.4, y + s * 0.3, x + s * 0.6, y + s * 0.3); }
    else if (k === 'pin') { d.circle(x + s / 2, y - s * 0.12, s * 0.34, 'F'); d.triangle(x + s * 0.2, y + s * 0.02, x + s * 0.8, y + s * 0.02, x + s / 2, y + s * 0.52, 'F'); fill('#ffffff'); d.circle(x + s / 2, y - s * 0.12, s * 0.12, 'F'); }
    else if (k === 'link') { d.roundedRect(x, y - s * 0.5, s, s, 1.6, 1.6, 'F'); fill('#ffffff'); d.rect(x + s * 0.2, y - s * 0.12, s * 0.14, s * 0.44, 'F'); d.circle(x + s * 0.27, y - s * 0.28, s * 0.08, 'F'); d.rect(x + s * 0.45, y - s * 0.12, s * 0.13, s * 0.44, 'F'); d.rect(x + s * 0.58, y - s * 0.06, s * 0.2, s * 0.38, 'F'); }
    else { d.circle(x + s / 2, y, s / 2, 'S'); d.ellipse(x + s / 2, y, s * 0.2, s / 2, 'S'); d.line(x, y, x + s, y); }
  }
  /** Lay contact items in rows that wrap. Returns rows of { k, t, w }. */
  function rows(items, size, w, gap = 14, is = 9) {
    font(bodyFont, 'normal', size);
    const out = [[]]; let used = 0;
    for (const t0 of items) {
      const t = clean(t0), iw = is + 4 + d.getTextWidth(t);
      if (used && used + gap + iw > w) { out.push([]); used = 0; }
      out.at(-1).push({ k: kind(t0), t, w: iw }); used += (used ? gap : 0) + iw;
    }
    return out.filter((r) => r.length);
  }
  function drawRows(rs, x, y, w, { size, c, ic, align = 'left', lh = 1.55, gap = 14, is = 9 }) {
    for (const r of rs) {
      const tot = r.reduce((a, b) => a + b.w, 0) + gap * (r.length - 1);
      let cx = align === 'center' ? x + (w - tot) / 2 : x;
      for (const it of r) {
        icon(it.k, cx, y - size * 0.32, is, ic);
        font(bodyFont, 'normal', size); ink(c); d.text(it.t, cx + is + 4, y);
        cx += it.w + gap;
      }
      y += size * lh;
    }
    return y;
  }
  /** The optional photo, cut to a circle. A photo that cannot be drawn is skipped. */
  const photo = (cx, cy, r, ring) => {
    if (!m.photo || !P.photo) return false;
    try {
      const fmt = /^data:image\/png/i.test(m.photo) ? 'PNG' : 'JPEG';
      if (ring) { fill(ring); d.circle(cx, cy, r + 3, 'F'); }
      d.saveGraphicsState(); d.circle(cx, cy, r, null); d.clip(); d.discardPath();
      d.addImage(m.photo, fmt, cx - r, cy - r, 2 * r, 2 * r);
      d.restoreGraphicsState();
      return true;
    } catch { try { d.restoreGraphicsState(); } catch { /* nothing to restore */ } return false; }
  };

  d.setProperties({ title: clean(m.name || 'Resume') + ' - Resume', creator: 'CareerKolam' });
  const name = m.name || 'Your name';
  const contact = m.contact;

  /* ---------------------------------------------------------- headers */
  const headers = {
    gradient() {
      const hasPh = !!(m.photo && P.photo);
      const tw = W - 2 * M - (hasPh ? 104 : 0);
      const rs = rows(contact, 8.8, tw);
      const h = Math.max(hasPh ? 124 : 0, 34 + 34 + (m.role ? 18 : 0) + rs.length * 13.6 + 18);
      gradRect(0, 0, W, h);
      // soft rings in the band, for depth
      d.setGState(new d.GState({ opacity: 0.1, 'stroke-opacity': 0.1 })); stroke('#ffffff', 14); d.circle(W - 40, 18, 74, 'S'); d.setLineWidth(6); d.circle(W * 0.5, -20, 46, 'S'); d.setGState(new d.GState({ opacity: 1, 'stroke-opacity': 1 }));
      if (hasPh) photo(W - M - 44, h / 2, 42, '#ffffff');
      fitLine(name, M, 58, tw, { size: 30, c: C.name });
      let y = 58;
      if (m.role) { font('helvetica', 'bold', 10.5); ink(C.role); d.text(clean(m.role).toUpperCase(), M, y + 20, { charSpace: 0.9 }); y += 20; }
      drawRows(rs, M, y + 20, tw, { size: 8.8, c: C.bandSoft, ic: C.role });
      col.y = h + 14;
    },
    side() {
      fitLine(name, col.x, M + 24, col.w, { size: 28, c: C.name });
      col.y = M + 34;
      if (m.role) { font('helvetica', 'bold', 10.5); ink(C.role); d.text(clean(m.role).toUpperCase(), col.x, col.y + 9, { charSpace: 0.9 }); col.y += 16; }
      fill(side.block || C.accent); d.rect(col.x, col.y + 2, 38, 3, 'F'); col.y += 12;
    },
    center() {
      col.y = M + 4;
      fitLine(name, W / 2, col.y + 26, col.w, { size: 32, c: C.name, f: 'times', align: 'center' });
      col.y += 36;
      if (m.role) put(m.role, { size: 12.5, style: 'italic', f: 'times', c: C.role, align: 'center' });
      col.y += 4;
      if (contact.length) col.y = drawRows(rows(contact, 9, col.w), col.x, col.y + 9, col.w, { size: 9, c: C.soft, ic: C.accent, align: 'center' }) - 6;
      col.y += 8; stroke(C.rule, 1.4); d.line(col.x, col.y, col.x + col.w, col.y);
      col.y += 2.6; d.setLineWidth(0.5); d.line(col.x, col.y, col.x + col.w, col.y); col.y += 6;
    },
    split() {
      fill(C.accent); d.rect(0, 0, W, 5, 'F');
      const lw = (W - 2 * M) * 0.6, x = M;
      fitLine(name, x, M + 26, lw, { size: 30, c: C.name });
      let y = M + 36;
      if (m.role) { font('helvetica', 'bold', 10.5); ink(C.role); d.text(clean(m.role).toUpperCase(), x, y + 9, { charSpace: 0.9 }); y += 16; }
      // contact stacked on the right, icon after the text
      let cy = M + 6;
      font(bodyFont, 'normal', 8.8);
      for (const t0 of contact) {
        const t = clean(t0);
        ink(C.ink); font(bodyFont, 'normal', 8.8); d.text(t, W - M - 14, cy + 8, { align: 'right' });
        icon(kind(t0), W - M - 9, cy + 5, 9, C.accent);
        cy += 13.5;
      }
      col.y = Math.max(y, cy) + 10;
      stroke(C.strong, 0.9); d.line(M, col.y, W - M, col.y); col.y += 10;
      headerBottom = col.y - 4;
    },
    kolam() {
      kolam(W - 22, 18, 6, 11, -1);
      fitLine(name, M, M + 26, col.w - 110, { size: 30, c: C.name });
      col.y = M + 36;
      if (m.role) { font('helvetica', 'bold', 10.5); ink(C.role); d.text(clean(m.role).toUpperCase(), M, col.y + 9, { charSpace: 0.9 }); col.y += 18; }
      if (contact.length) col.y = drawRows(rows(contact, 8.8, col.w - 80), M, col.y + 8, col.w - 80, { size: 8.8, c: C.soft, ic: C.accent }) - 4;
      // a row of kolam dots under the header
      fill(C.kolamDot); for (let x = M; x < W - M; x += 9) d.circle(x, col.y + 6, x % 18 < 9 ? 1 : 0.6, 'F');
      col.y += 12;
    },
    diagonal() {
      const rs = contact.map((t) => clean(t));
      const h = Math.max(116, 30 + rs.length * 14.5 + 18);
      const cut = W * 0.62;
      fill(C.band); d.lines([[cut, 0], [-40, h], [-(cut - 40), 0]], 0, 0, [1, 1], 'F', true);
      fill(C.accent); d.lines([[8, 0], [-40, h], [-8, 0]], cut + 6, 0, [1, 1], 'F', true);
      fitLine(name, M, h / 2 - 2, cut - M - 52, { size: 28, c: C.name });
      if (m.role) { font('helvetica', 'bold', 10.5); ink(C.role); d.text(clean(m.role).toUpperCase(), M, h / 2 + 18, { charSpace: 1 }); }
      let y = h / 2 - (rs.length * 14.5) / 2 + 9;
      const x = cut + 22;
      for (const [i, t] of rs.entries()) {
        icon(kind(contact[i]), x, y - 3, 9, C.icon);
        font(bodyFont, 'normal', 8.6); ink(C.contact);
        d.text(d.splitTextToSize(t, W - M - x - 14)[0], x + 14, y);
        y += 14.5;
      }
      col.y = h + 16;
    },
    grid() {
      const rs = rows(contact, 8.6, W - 2 * M, 16);
      const h = 36 + 30 + (m.role ? 18 : 0) + rs.length * 13 + 16;
      fill(C.band); d.rect(0, 0, W, h, 'F');
      stroke(C.grid, 0.4);
      for (let x = 12; x < W; x += 12) d.line(x, 0, x, h);
      for (let y = 12; y < h; y += 12) d.line(0, y, W, y);
      stroke(C.accent, 1.2); d.line(0, h, W, h);
      // corner crop marks, like a drawing sheet
      stroke(C.accent, 0.8); [[M - 14, 14], [W - M + 14, 14]].forEach(([x, y], i) => { const s = i ? -1 : 1; d.line(x, y, x + s * 10, y); d.line(x, y, x, y + 10); });
      fitLine(name, M, 60, W - 2 * M, { size: 28, f: 'courier', c: C.name });
      let y = 60;
      if (m.role) { font('helvetica', 'bold', 11); ink(C.role); d.text(clean(m.role), M, y + 19); y += 19; }
      drawRows(rs, M, y + 19, W - 2 * M, { size: 8.6, c: C.ink, ic: C.accent, gap: 16 });
      col.y = h + 14;
    },
    strip() {
      const hasPh = !!(m.photo && P.photo);
      const tw = col.w - (hasPh ? 100 : 0);
      if (hasPh) photo(W - M - 40, M + 36, 38, C.accent);
      const parts = name.trim().split(/\s+/);
      const first = parts.length > 1 ? parts.slice(0, -1).join(' ') + ' ' : parts[0], last = parts.length > 1 ? parts.at(-1) : '';
      let size = 32;
      const width = () => { font('helvetica', 'bold', size); return d.getTextWidth(clean(first + last)); };
      while (size > 18 && width() > tw) size -= 0.5;
      font('helvetica', 'bold', size); ink(C.name);
      d.text(clean(first), M, M + 28);
      if (last) { ink(C.last); d.text(clean(last), M + d.getTextWidth(clean(first)), M + 28); }
      col.y = M + 38;
      if (m.role) { font('helvetica', 'bold', 10.5); ink(C.role); d.text(clean(m.role).toUpperCase(), M, col.y + 9, { charSpace: 0.9 }); col.y += 18; }
      if (contact.length) col.y = drawRows(rows(contact, 8.8, tw), M, col.y + 8, tw, { size: 8.8, c: C.soft, ic: C.accent }) - 6;
      col.y = Math.max(col.y, hasPh ? M + 82 : 0) + 6;
      gradRect(M, col.y, col.w, 2.2); col.y += 8;
    },
    monogram() {
      const r = 30, cx = M + r, cy = M + r;
      fill(C.accent); d.circle(cx, cy, r, 'F');
      stroke('#ffffff', 0.7); d.circle(cx, cy, r - 4, 'S');
      font('times', 'bold', 22); ink('#ffffff'); d.text(initials(name), cx, cy + 7.6, { align: 'center' });
      const x = M + 2 * r + 16, w = W - M - x;
      fitLine(name, x, M + 28, w, { size: 28, f: 'times', c: C.name });
      if (m.role) { font('helvetica', 'bold', 10); ink(C.role); d.text(clean(m.role).toUpperCase(), x, M + 46, { charSpace: 1 }); }
      col.y = M + 2 * r + 12;
      if (contact.length) {
        const rs = rows(contact, 8.8, col.w - 24);
        const h = rs.length * 13.6 + 10;
        fill(C.strip); d.roundedRect(M, col.y, col.w, h, 4, 4, 'F');
        fill(C.accent); d.rect(M, col.y, 3, h, 'F');
        drawRows(rs, M + 14, col.y + 15.5, col.w - 24, { size: 8.8, c: C.ink, ic: C.icon });
        col.y += h + 4;
      }
    },
  };

  /* ---------------------------------------------------------- headings */
  let num = 0;
  const caps = (t) => clean(t).toUpperCase();
  const headings = {
    tick(t) { put(caps(t), { size: 10.5, style: 'bold', c: pal.head, cs: 0.7 }); gradRect(col.x, col.y + 1, 36, 2.4); stroke(pal.rule, 0.5); d.line(col.x + 40, col.y + 2.2, col.x + col.w, col.y + 2.2); col.y += 9; },
    num(t) {
      need(24); num++;
      font('helvetica', 'bold', 12); ink(C.accent); const n = String(num).padStart(2, '0'); d.text(n, col.x, col.y + 11);
      const nw = d.getTextWidth(n) + 8;
      font('helvetica', 'bold', 10.5); ink(pal.head); const tt = caps(t); d.text(tt, col.x + nw, col.y + 11, { charSpace: 0.7 });
      const tw = d.getTextWidth(tt) + tt.length * 0.7;
      stroke(pal.rule, 0.6); d.line(col.x + nw + tw + 8, col.y + 7.5, col.x + col.w, col.y + 7.5);
      col.y += 20;
    },
    center(t) {
      need(24);
      font('times', 'bold', 13.5); ink(pal.head); const tt = clean(t); const tw = d.getTextWidth(tt);
      const cx = col.x + col.w / 2; d.text(tt, cx, col.y + 12, { align: 'center' });
      stroke(C.rule, 0.6); d.line(col.x, col.y + 8, cx - tw / 2 - 12, col.y + 8); d.line(cx + tw / 2 + 12, col.y + 8, col.x + col.w, col.y + 8);
      fill(C.accent); [cx - tw / 2 - 8, cx + tw / 2 + 8].forEach((x) => diamond(x, col.y + 8, 2.2));
      col.y += 21;
    },
    gutter(t) {
      const x0 = col.x, w0 = col.w;
      col.x = M; col.w = P.gutterW;
      need(24); const y0 = col.y;
      put(caps(t), { size: 8.8, style: 'bold', c: pal.head, lh: 1.3, cs: 0.6 });
      fill(C.accent); d.rect(M + P.gutterW + 4, y0 + 1, 4, 8, 'F');
      gutterEnd = col.y; gutterPage = col.page; col.x = x0; col.w = w0; col.y = y0 + 0.5;
    },
    pill(t) {
      need(24);
      font('helvetica', 'bold', 9.6); const tt = caps(t); const tw = d.getTextWidth(tt) + tt.length * 0.6;
      fill(pal.head); d.roundedRect(col.x, col.y, tw + 20, 16, 8, 8, 'F');
      fill(C.accent); d.circle(col.x + 9, col.y + 8, 2, 'F');
      ink('#ffffff'); d.text(tt, col.x + 15, col.y + 11.3, { charSpace: 0.6 });
      stroke(C.rule, 0.8); d.line(col.x + tw + 26, col.y + 8, col.x + col.w, col.y + 8);
      col.y += 21;
    },
    block(t) {
      need(22);
      fill(pal.block || C.accent); d.rect(col.x, col.y + 1, 4, 12, 'F');
      font('helvetica', 'bold', 10.5); ink(pal.head); d.text(caps(t), col.x + 11, col.y + 10.8, { charSpace: 0.7 });
      col.y += 16; stroke(pal.rule, 0.6); d.line(col.x, col.y, col.x + col.w, col.y); col.y += 7;
    },
    diamond(t) {
      need(22);
      fill(C.accent); diamond(col.x + 3.5, col.y + 7, 3.5);
      font('helvetica', 'bold', 10.5); ink(pal.head); const tt = caps(t); d.text(tt, col.x + 13, col.y + 10.8, { charSpace: 0.8 });
      const tw = d.getTextWidth(tt) + tt.length * 0.8;
      stroke(C.accent, 0.6); d.line(col.x + tw + 20, col.y + 7, col.x + col.w, col.y + 7);
      col.y += 19;
    },
    code(t) {
      need(22);
      font('courier', 'bold', 11); ink(C.rule); d.text('//', col.x, col.y + 11);
      const sw = d.getTextWidth('// ');
      ink(pal.head); d.text(caps(t), col.x + sw, col.y + 11);
      col.y += 16; stroke(C.rule, 0.7); d.setLineDashPattern([2, 2], 0); d.line(col.x, col.y, col.x + col.w, col.y); d.setLineDashPattern([], 0);
      col.y += 7;
    },
    grad(t) { put(caps(t), { size: 11, style: 'bold', c: pal.head, cs: 0.8 }); gradRect(col.x, col.y + 1, col.w, 1.6); col.y += 9; },
    leader(t) {
      need(24);
      font('times', 'bold', 14); ink(pal.head); const tt = clean(t); d.text(tt, col.x, col.y + 13);
      const tw = d.getTextWidth(tt);
      fill(C.rule); for (let x = col.x + tw + 8; x < col.x + col.w; x += 3.6) d.circle(x, col.y + 10, 0.55, 'F');
      col.y += 21;
    },
    side(t) {
      need(24);
      font('helvetica', 'bold', 9.4); ink(pal.head); d.text(caps(t), col.x, col.y + 9.5, { charSpace: 1 });
      col.y += 14; stroke(pal.rule, 0.6); d.line(col.x, col.y, col.x + col.w, col.y); col.y += 7;
    },
  };
  let gutterEnd = 0, gutterPage = 1;
  function diamond(x, y, r) { d.lines([[r, r], [-r, r], [-r, -r], [r, -r]], x, y - r, [1, 1], 'F', true); }
  function bullet(x, y) {
    fill(pal.bullet); stroke(pal.bullet, 0.9);
    if (P.bullet === 'square') d.rect(x - 1.3, y - 1.3, 2.6, 2.6, 'F');
    else if (P.bullet === 'diamond') diamond(x, y, 1.9);
    else if (P.bullet === 'dash') d.line(x - 2.5, y, x + 2, y);
    else if (P.bullet === 'chevron') { d.line(x - 1.6, y - 2, x + 0.8, y); d.line(x + 0.8, y, x - 1.6, y + 2); }
    else d.circle(x, y, 1.4, 'F');
  }

  /* ---------------------------------------------------------- items */
  const narrow = () => col.w < 230;
  function chips(list, x0 = col.x) {
    const size = 8.6, h = 14 * k, pad = 6.5, gap = 3.5 * k;
    font('helvetica', 'normal', size);
    let x = x0;
    need(h + 3);
    for (const c0 of list) {
      const t = clean(c0), w = Math.min(col.w, d.getTextWidth(t) + pad * 2);
      if (x > x0 && x + w > col.x + col.w) { x = x0; col.y += h + gap; need(h + 3); }
      if (pal.chip) { fill(pal.chip); d.roundedRect(x, col.y, w, h, h / 2, h / 2, 'F'); }
      if (pal.chipLine) { stroke(pal.chipLine, 0.6); d.roundedRect(x, col.y, w, h, h / 2, h / 2, 'S'); }
      font('helvetica', 'normal', size); ink(pal.chipInk || pal.ink);
      d.text(w < col.w ? t : d.splitTextToSize(t, w - pad * 2)[0], x + pad, col.y + h / 2 + size * 0.34);
      x += w + gap;
    }
    col.y += h + 4;
  }
  function item(it, sec) {
    if (it.h) {
      need(15);
      if (it.r && narrow()) { put(it.h, { size: 10, style: 'bold', c: pal.strong }); put(it.r, { size: 8.8, c: pal.date || pal.soft }); } else {
        let rw = 0;
        if (it.r) { font(bodyFont, P.serif ? 'italic' : 'bold', 8.8); rw = d.getTextWidth(clean(it.r)) + 14; }
        const y0 = col.y, w0 = col.w, p0 = col.page;
        col.w -= rw; put(it.h, { size: P.serif ? 11.2 : 10.4, style: 'bold', c: pal.strong, f: P.serif ? 'times' : bodyFont }); col.w = w0;
        if (it.r) { d.setPage(p0); font(bodyFont, P.serif ? 'italic' : 'bold', 8.8); ink(pal.date || pal.soft); d.text(clean(it.r), col.x + col.w, y0 + 9.6, { align: 'right' }); d.setPage(col.page); }
      }
    }
    if (it.sub) put(it.sub, { size: 9.2, c: pal.soft, style: P.serif ? 'italic' : 'normal' });
    if (it.text) {
      if (sec.t === 'Skills' && P.chips) {
        if (it.lab && narrow()) { put(it.lab.toUpperCase(), { size: 7.8, style: 'bold', c: pal.soft, cs: 0.6 }); col.y += 2; chips(chipsOf(it.text)); } else if (it.lab) {
          need(19); font('helvetica', 'bold', 8.4); ink(pal.strong); d.text(clean(it.lab), col.x, col.y + 10.2);
          chips(chipsOf(it.text), col.x + 82);
        } else chips(chipsOf(it.text));
      } else if (it.lab && narrow()) { put(it.lab, { size: 9.2, style: 'bold', c: pal.strong }); put(it.text, { size: 9.2 }); } else if (it.lab) {
        const size = 9.6, lh = 13 * k;
        font(bodyFont, 'bold', size);
        const lw = d.getTextWidth(clean(it.lab) + ': ');
        need(lh); ink(pal.strong); d.text(clean(it.lab) + ':', col.x, col.y + size * k * 0.9);
        const ls = d.splitTextToSize(clean(it.text), col.w - lw);
        font(bodyFont, 'normal', size); ink(pal.ink);
        ls.forEach((l, i) => { if (i) need(lh); d.text(l, col.x + lw, col.y + size * k * 0.9); col.y += lh; });
      } else put(it.text, { size: narrow() ? 9.2 : 9.6 });
    }
    for (const b of it.b || []) {
      const size = narrow() ? 9.2 : 9.6, lh = size * 1.34 * k;
      font(bodyFont, 'normal', size);
      d.splitTextToSize(clean(b), col.w - 13).forEach((l, i) => {
        need(lh);
        if (!i) bullet(col.x + 4, col.y + size * 0.58);
        font(bodyFont, 'normal', size); ink(pal.ink); d.text(l, col.x + 13, col.y + size * k * 0.9); col.y += lh;
      });
    }
  }
  function section(s, inSide) {
    col.y += 6 * k; need(40);
    (inSide ? headings.side : headings[P.heading])(s.t);
    const onLine = P.timeline && !inSide && TL.has(s.t);
    for (const it of s.items) {
      const x0 = col.x, w0 = col.w, p0 = col.page;
      if (onLine) { need(28); col.x += 16; col.w -= 16; }
      const y0 = col.y;
      item(it, s);
      if (onLine) {
        col.x = x0; col.w = w0;
        if (col.page === p0) { stroke(C.accent, 0.8); d.line(x0 + 4, y0 + 7, x0 + 4, col.y - 1); }
        d.setPage(p0); fill('#ffffff'); stroke(C.accent, 1.4); d.circle(x0 + 4, y0 + 6, 3, 'FD');
        d.setPage(col.page);
      }
      col.y += 3 * k;
    }
    if (P.heading === 'gutter' && !inSide && col.page === gutterPage) col.y = Math.max(col.y, gutterEnd + 4);
  }

  /* ---------------------------------------------------------- write */
  if (P.header !== 'split') paint(1);
  headers[P.header]();
  if (P.header === 'split') {
    // the gutter rule starts under the header, so paint after it is known
    const y = col.y; paint(1); col.y = y;
  }
  const main = P.layout === 'left' || P.layout === 'right' ? m.secs.filter((s) => !PSIDE.has(s.t)) : m.secs;
  const sideSecs = P.layout === 'left' || P.layout === 'right' ? m.secs.filter((s) => PSIDE.has(s.t)) : [];
  if (!sideBox) { main.forEach((s) => section(s)); return d; }

  main.forEach((s) => section(s));
  const lastMain = col.page;
  /* side column: photo, contact, then side sections, written after the main content */
  pal = { ...C, ...side };
  d.setPage(1); Object.assign(col, { x: sideBox.x, w: sideBox.w, y: M - 6, page: 1, top: M });
  if (m.photo && P.photo && photo(sideBox.x + sideBox.w / 2, M + 44, 44, side.icon)) col.y = M + 100;
  if (contact.length) {
    col.y += 8; headings.side('Contact');
    for (const t0 of contact) {
      const t = clean(t0), size = t.length > 28 ? 8.2 : 8.8;
      const ls = (font(bodyFont, 'normal', size), d.splitTextToSize(t, col.w - 15));
      need(ls.length * size * 1.35 + 4);
      icon(kind(t0), col.x, col.y + size * 0.6, 9, side.icon);
      ink(pal.ink); ls.forEach((l, i) => d.text(l, col.x + 15, col.y + size * 0.9 + i * size * 1.35));
      col.y += ls.length * size * 1.35 + 5;
    }
  }
  sideSecs.forEach((s) => section(s, true));
  d.setPage(Math.max(lastMain, col.page));
  return d;
}

/* ---------------------------------------------------------------- HTML preview */

const ICONS = {
  mail: '<path d="M3 6h18v12H3z"/><path d="M3 6l9 7 9-7"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.5 18h3"/>',
  pin: '<path d="M12 21s-6-6.2-6-11a6 6 0 1 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  link: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-7M12 13.5c0-2 1.2-3.5 3-3.5s2 1.5 2 3.5V17"/>',
  web: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="3.8" ry="9"/><path d="M3 12h18"/>',
};
const ic = (k) => `<svg class="zci" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
const KOLAM_SVG = (() => {
  // the same pulli kolam as the PDF corner, as an SVG
  const n = 6, s = 11, parts = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i + j <= n && (i + j) % 2 === 0) parts.push(`<circle cx="${(n - i) * s - s / 2 + 2}" cy="${j * s + s / 2 + 2}" r="${(s * 0.62).toFixed(2)}" class="zkl"/>`);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (i + j <= n + 1) parts.push(`<circle cx="${(n - i) * s + 2}" cy="${j * s + 2}" r="1.1" class="zkd"/>`);
  return `<svg class="zkolam" viewBox="0 0 ${n * s + 4} ${n * s + 4}" aria-hidden="true">${parts.join('')}</svg>`;
})();

/** Resume HTML for a premium template, in the same order as its PDF. */
export function premiumHtml(m, id) {
  const P = PREMIUM[id];
  let n = 0;
  const item = (it, s) => {
    let body = '';
    if (it.text) {
      body = s.t === 'Skills' && P.chips
        ? `${it.lab ? `<div class="zcl">${esc(it.lab)}</div>` : ''}<div class="zchips">${chipsOf(it.text).map((c) => `<span>${esc(c)}</span>`).join('')}</div>`
        : `<p>${it.lab ? `<b>${esc(it.lab)}:</b> ` : ''}${esc(it.text)}</p>`;
    }
    return `<div class="it">${it.h ? `<div class="ht"><b>${esc(it.h)}</b>${it.r ? `<span>${esc(it.r)}</span>` : ''}</div>` : ''}${it.sub ? `<div class="sb">${esc(it.sub)}</div>` : ''}${body}${it.b?.length ? `<ul>${it.b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
  };
  const sec = (s, inSide) => {
    const tl = P.timeline && !inSide && TL.has(s.t) ? ' class="tl"' : '';
    const num = P.heading === 'num' && !inSide ? `<i>${String(++n).padStart(2, '0')}</i>` : '';
    return `<section${tl}><h4>${num}<span>${esc(s.t)}</span></h4><div class="zsc">${s.items.map((it) => item(it, s)).join('')}</div></section>`;
  };
  const nm = m.name || 'Your name';
  let nameHtml = esc(nm);
  if (P.header === 'strip') {
    const parts = nm.trim().split(/\s+/);
    if (parts.length > 1) nameHtml = `${esc(parts.slice(0, -1).join(' '))} <em>${esc(parts.at(-1))}</em>`;
  }
  const pic = m.photo && P.photo ? `<img class="ph" src="${esc(m.photo)}" alt="">` : '';
  const items = m.contact.length ? m.contact.map((c) => `<span>${ic(kind(c))}${esc(c)}</span>`).join('') : '<span class="empty">Email · Phone · City · LinkedIn</span>';
  const role = m.role ? `<div class="rr">${esc(m.role)}</div>` : '';
  const empty = '<p class="empty" style="margin-top:20px">Your sections appear here as you fill the form.</p>';
  const two = P.layout === 'left' || P.layout === 'right';
  const main = two ? m.secs.filter((s) => !PSIDE.has(s.t)) : m.secs;
  const body = m.secs.length ? main.map((s) => sec(s)).join('') : empty;
  if (two) {
    const side = m.secs.filter((s) => PSIDE.has(s.t)).map((s) => sec(s, true)).join('');
    return `<div class="cols"><div class="mainc"><header><h3 class="rn">${nameHtml}</h3>${role}<span class="zbar"></span></header>${body}</div>`
      + `<aside class="sidec">${pic}<section><h4><span>Contact</span></h4><div class="rc">${items}</div></section>${side}</aside></div>`;
  }
  const mono = P.header === 'monogram' ? `<span class="zmono">${esc(initials(nm))}</span>` : '';
  const deco = P.header === 'kolam' ? KOLAM_SVG : '';
  return `<header>${deco}${mono}${pic}<div class="zhd"><h3 class="rn">${nameHtml}</h3>${role}<div class="rc">${items}</div></div></header><div class="zbd">${body}</div>`;
}
