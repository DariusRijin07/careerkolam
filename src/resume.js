import { lines, bl, wc } from './utils.js';

export function skillLines(S) {
  return lines(S.skills).map((l) => {
    const m = l.match(/^([^:]{2,30}):\s*(.+)$/);
    return m ? { lab: m[1].trim(), text: m[2].trim() } : { text: l };
  });
}

export function skillList(S) {
  return skillLines(S).flatMap((x) => x.text.split(/\s*[,;|•]\s*/)).map((s) => s.trim()).filter(Boolean);
}

/**
 * Turn the form state into an ordered resume: name, role, contact line and sections.
 * The order follows what Indian campus recruiters expect from freshers.
 */
export function model(S) {
  const p = S.p, secs = [];
  const add = (t, items) => { items = items.filter(Boolean); if (items.length) secs.push({ t, items }); };
  add('Summary', S.sum.trim() ? [{ text: S.sum.trim() }] : []);
  add('Education', S.edu.filter((e) => e.deg || e.col).map((e) => ({ h: e.deg || e.col, r: e.yr, sub: [e.deg ? e.col : '', e.score].filter(Boolean).join(' · ') })));
  add('Skills', skillLines(S));
  add('Relevant coursework', (S.course || '').trim() ? [{ text: S.course.trim() }] : []);
  add('Projects', S.proj.filter((x) => x.t).map((x) => ({ h: x.t, sub: [x.tech, x.l].filter(Boolean).join(' · '), b: bl(x.b) })));
  add('Internships and experience', S.exp.filter((x) => x.t || x.org).map((x) => ({ h: [x.t, x.org].filter(Boolean).join(', '), r: x.dur, b: bl(x.b) })));
  add('Certifications', bl(S.cert).length ? [{ b: bl(S.cert) }] : []);
  add('Achievements and activities', bl(S.ach).length ? [{ b: bl(S.ach) }] : []);
  add('Languages', S.lang.trim() ? [{ text: S.lang.trim() }] : []);
  add('Interests', (S.int || '').trim() ? [{ text: S.int.trim() }] : []);
  return {
    name: p.name.trim(),
    role: p.role.trim(),
    contact: [p.email, p.phone, p.city, p.link, p.web].map((s) => (s || '').trim()).filter(Boolean),
    secs,
  };
}

/** Plain text version, for job portal forms and for keyword checks. */
export function plain(m) {
  const L = [m.name, m.role, m.contact.join(' | ')].filter(Boolean);
  for (const s of m.secs) {
    L.push('', s.t.toUpperCase());
    for (const it of s.items) {
      if (it.h) L.push(it.h + (it.r ? ' | ' + it.r : ''));
      if (it.sub) L.push(it.sub);
      if (it.text) L.push((it.lab ? it.lab + ': ' : '') + it.text);
      (it.b || []).forEach((x) => L.push('- ' + x));
    }
  }
  return L.join('\n');
}

const VERBS = new Set('built developed designed created analysed analyzed automated implemented led managed organised organized improved reduced increased trained deployed cleaned visualised visualized wrote researched tested coordinated presented conducted launched optimised optimized collected processed achieved won delivered streamlined mentored handled recruited screened prepared found made ran set modelled modeled scraped predicted integrated migrated configured planned hosted raised taught supported resolved surveyed interviewed drafted'.split(' '));

/** Resume health checks. Returns a 0-100 score and pass/fail items, failures first. */
export function health(S, m) {
  const all = [...S.proj, ...S.exp].flatMap((x) => bl(x.b));
  const words = wc(plain(m)), sw = wc(S.sum);
  const first = (b) => b.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, '');
  const c = [
    [!!(S.p.email.trim() && S.p.phone.trim()), 'Email and phone are on top', 'Add your email and phone number'],
    [/linkedin\.com/i.test(S.p.link), 'LinkedIn link added', 'Add your LinkedIn link, recruiters open it'],
    [sw >= 20 && sw <= 75, 'Summary is 2 to 4 lines', 'Keep the summary to 2 to 4 lines, about 20 to 75 words'],
    [S.proj.filter((x) => x.t).length >= 2, 'Two or more projects', 'Add at least 2 projects, they count most for freshers'],
    [all.length > 0 && all.filter((b) => VERBS.has(first(b))).length / all.length >= 0.6, 'Points start with action verbs', 'Start points with verbs like Built, Analysed, Automated'],
    [all.length > 0 && all.filter((b) => /\d/.test(b)).length >= Math.ceil(all.length / 3), 'Results have numbers', 'Put a number in a third of your points: rows, %, users, time saved'],
    [!/\b(responsible for|worked on|helped in|various|etc)\b/i.test(all.join(' ')), 'No weak phrases', 'Swap "worked on" or "responsible for" for what you actually did'],
    [!/(^|\s)I\s/.test(all.join(' ') + ' '), 'No "I" in the points', 'Drop "I" from your points'],
    [words >= 200 && words <= 650, 'Fits on one page', 'Aim for 200 to 650 words so it fits one page (now ' + words + ')'],
  ];
  const score = Math.round((c.filter((x) => x[0]).length / c.length) * 100);
  const items = c.map(([ok, good, bad]) => ({ ok, text: ok ? good : bad })).sort((a, b) => a.ok - b.ok);
  return { score, items };
}
