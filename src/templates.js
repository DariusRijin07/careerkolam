/**
 * Resume templates. All are original CareerKolam designs and all are ATS-safe:
 * real text, standard headings, no text in images, and a reading order that puts
 * the main content first (the sidebar and navy templates only look like two columns).
 * Layout ideas (side column, header band, timeline, two-tone name) are common resume
 * patterns; the colours, kolam details and code are CareerKolam's own.
 */
import { PREMIUM } from './premiumMeta.js';
import { PRO_PRICE_INR } from './config.js';

export const TEMPLATES = [
  { id: 'classic', name: 'Classic', note: 'One column, black and white. Safe for every ATS.' },
  { id: 'sidebar', name: 'Modern sidebar', note: 'Skills and extras in a side column. ATS still reads the main column first.' },
  { id: 'compact', name: 'Compact fresher', note: 'Education and projects first, skills on one line. Fits more on one page.' },
  { id: 'minimal', name: 'Minimal', note: 'Serif headings, centred name, wide margins. Calm and formal.' },
  { id: 'navy', name: 'Navy column', photo: true, note: 'Dark side column with your contact, skills and an optional photo. ATS still reads the main column first.' },
  { id: 'timeline', name: 'Timeline', note: 'Education, projects and internships on a line of dots, newest first. One column, ATS-safe.' },
  { id: 'pro', name: 'Kolam Pro', note: 'Coloured name and headings with a kolam accent.' },
  { id: 'band', name: 'Header band', photo: true, note: 'Your name on a teal band with kolam dots and an optional photo. One column below, ATS-safe.' },
  { id: 'editorial', name: 'Editorial', note: 'Large two-tone name, a ruled contact strip and serif headings. One column, ATS-safe.' },
  // Premium designs (src/premium.js), unlocked with Pro
  ...Object.entries(PREMIUM).map(([id, t]) => ({ id, name: t.name, price: PRO_PRICE_INR, photo: t.photo, premium: true, note: t.note })),
];
export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
export const isPaid = (id) => !!TEMPLATES.find((t) => t.id === id)?.price;
/** Templates that show the optional photo. */
export const showsPhoto = (id) => !!TEMPLATES.find((t) => t.id === id)?.photo;
/** Templates with a side column: the light one on the right and the dark one on the left. */
export const hasSide = (id) => id === 'sidebar' || id === 'navy';

/** Sections that go in the side column of the sidebar template. */
const SIDE = new Set(['Skills', 'Languages', 'Certifications', 'Relevant coursework', 'Interests']);
/** Sections that hang on the timeline. */
export const ON_LINE = new Set(['Education', 'Projects', 'Internships and experience']);
/** Compact puts what freshers are hired on first. */
const COMPACT_ORDER = ['Summary', 'Education', 'Projects', 'Skills', 'Internships and experience', 'Certifications',
  'Achievements and activities', 'Relevant coursework', 'Languages', 'Interests'];

/**
 * Arrange the resume model's sections for a template.
 * Returns { main, side }: main is read (and drawn) first, side second.
 */
export function arrange(m, id) {
  if (hasSide(id)) {
    return { main: m.secs.filter((s) => !SIDE.has(s.t)), side: m.secs.filter((s) => SIDE.has(s.t)) };
  }
  if (id === 'compact') {
    const rank = (s) => { const i = COMPACT_ORDER.indexOf(s.t); return i < 0 ? 99 : i; };
    const main = [...m.secs].sort((a, b) => rank(a) - rank(b)).map((s) => (s.t === 'Skills'
      // One line of skill groups: "Languages: Python, SQL | Tools: Excel, Power BI"
      ? { t: s.t, items: [{ text: s.items.map((x) => (x.lab ? `${x.lab}: ${x.text}` : x.text)).join('  |  ') }] }
      : s));
    return { main, side: [] };
  }
  return { main: m.secs, side: [] };
}
