/**
 * Resume templates. All are original CareerKolam designs and all are ATS-safe:
 * real text, standard headings, no text in images, and a reading order that puts
 * the main content first (the sidebar template only looks like two columns).
 */
export const TEMPLATES = [
  { id: 'classic', name: 'Classic', note: 'One column, black and white. Safe for every ATS.' },
  { id: 'sidebar', name: 'Modern sidebar', note: 'Skills and extras in a side column. ATS still reads the main column first.' },
  { id: 'compact', name: 'Compact fresher', note: 'Education and projects first, skills on one line. Fits more on one page.' },
  { id: 'minimal', name: 'Minimal', note: 'Serif headings, centred name, wide margins. Calm and formal.' },
  { id: 'pro', name: 'Kolam Pro', price: 49, note: 'Coloured name and headings with a kolam accent.' },
];
export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
export const isPaid = (id) => !!TEMPLATES.find((t) => t.id === id)?.price;

/** Sections that go in the side column of the sidebar template. */
const SIDE = new Set(['Skills', 'Languages', 'Certifications', 'Relevant coursework', 'Interests']);
/** Compact puts what freshers are hired on first. */
const COMPACT_ORDER = ['Summary', 'Education', 'Projects', 'Skills', 'Internships and experience', 'Certifications',
  'Achievements and activities', 'Relevant coursework', 'Languages', 'Interests'];

/**
 * Arrange the resume model's sections for a template.
 * Returns { main, side }: main is read (and drawn) first, side second.
 */
export function arrange(m, id) {
  if (id === 'sidebar') {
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
