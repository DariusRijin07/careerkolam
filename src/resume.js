import { lines, bl } from './utils.js';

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

// Resume health, the job post check, the paste parser and the summary writer run on the
// Python server (careerkolam/ and app.py). model() and plain() also exist there: keep them in step.
