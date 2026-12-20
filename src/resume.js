import { lines, bl, wc } from './utils.js';
import { has } from './skills.js';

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
    photo: typeof S.photo === 'string' && S.photo.startsWith('data:image/') ? S.photo : '',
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

/* Soft skills recruiters expect you to prove in a point, not just list. Matched like the skills dictionary. */
const SOFT = [
  ['Communication', 'communication', 'communication skills', 'communicating'],
  ['Teamwork', 'teamwork', 'team player', 'team work', 'collaboration'],
  ['Problem solving', 'problem solving', 'problem-solving'],
  ['Leadership', 'leadership'],
  ['Time management', 'time management'],
  ['Analytical skills', 'analytical', 'analytical skills', 'analytical thinking'],
  ['Attention to detail', 'attention to detail', 'detail-oriented', 'detail oriented'],
  ['Presentation', 'presentation', 'presentation skills', 'public speaking'],
  ['Adaptability', 'adaptability', 'adaptable', 'quick learner', 'fast learner'],
  ['Critical thinking', 'critical thinking'],
  ['Creativity', 'creativity', 'creative'],
  ['Interpersonal skills', 'interpersonal', 'interpersonal skills'],
  ['Hard working', 'hard working', 'hardworking', 'hard-working', 'self-motivated', 'self motivated'],
];
/* Spoken languages sometimes sit in Skills; they count as neither hard nor soft skills. */
const SPOKEN = /^(english|tamil|hindi|telugu|kannada|malayalam|marathi|bengali|urdu|french|german|japanese|spanish)$/i;
/* Words that show proof a soft skill was used. */
const SOFT_PROOF = {
  Communication: /present|explain|wrote|report|shared|talk|speech|pitch|demo|client|stakeholder|mentor|taught|class/i,
  Teamwork: /team|group|with \d|together|collaborat|club|hackathon|volunteer|nss|ncc/i,
  'Problem solving': /solv|fix|debug|reduc|improv|cut|automat|optimi|resolv/i,
  Leadership: /\bled\b|lead|captain|head|president|coordinat|organi[sz]|mentor|secretary/i,
  Presentation: /present|demo|pitch|speech|seminar|paper/i,
};
const isSoft = (item) => SOFT.find((s) => has(item, s));
const PROFICIENCY = /fluent|native|mother tongue|conversational|basic|beginner|intermediate|advanced|proficient|professional|read|write|speak|full|limited|working/i;
const ISSUER = /\(|\)|\s[-–|,]\s|,|\bby\b|\bfrom\b|coursera|udemy|nptel|swayam|edx|linkedin learning|google|microsoft|aws|amazon|ibm|cisco|oracle|infosys|tcs|wipro|hackerrank|freecodecamp|great learning|simplilearn|internshala|guvi|meta|salesforce/i;
const short = (t, n = 48) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);

/**
 * Resume health. Returns a 0-100 score from pass/fail checks (failures first), plus
 * gentle tips that never lower the score: proof for soft skills, certificate issuer and
 * year, language level, points without a result, and optional sections freshers can add.
 */
export function health(S, m) {
  const all = [...S.proj, ...S.exp].flatMap((x) => bl(x.b));
  const words = wc(plain(m)), sw = wc(S.sum);
  const first = (b) => b.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, '');

  const sk = skillList(S).filter((x) => !SPOKEN.test(x));
  const soft = sk.filter(isSoft), hard = sk.filter((x) => !isSoft(x));
  const summary = !sw ? 'Add a 2 to 4 line summary at the top: your degree, the role you want and your strongest skills'
    : sw < 20 ? `Your summary is ${sw} words. Make it 2 to 4 lines, about 20 to 75 words`
      : `Your summary is ${sw} words. Cut it to 2 to 4 lines, about 20 to 75 words`;
  const skills = !sk.length ? 'Add your skills, starting with the tools and technical skills you have used'
    : `Most of your skills are soft skills (${soft.length} of ${sk.length}). List the tools and technical skills you have used first`;

  const c = [
    [!!(S.p.email.trim() && S.p.phone.trim()), 'Email and phone are on top', 'Add your email and phone number'],
    [/linkedin\.com/i.test(S.p.link), 'LinkedIn link added', 'Add your LinkedIn link, recruiters open it'],
    [sw >= 20 && sw <= 75, 'Summary is 2 to 4 lines', summary],
    [hard.length > 0 && hard.length >= soft.length, 'Skills are mostly tools and technical skills', skills],
    [S.proj.filter((x) => x.t).length >= 2, 'Two or more projects', 'Add at least 2 projects, they count most for freshers'],
    [all.length > 0 && all.filter((b) => VERBS.has(first(b))).length / all.length >= 0.6, 'Points start with action verbs', 'Start points with verbs like Built, Analysed, Automated'],
    [all.length > 0 && all.filter((b) => /\d/.test(b)).length >= Math.ceil(all.length / 3), 'Results have numbers', 'Put a number in a third of your points: rows, %, users, time saved'],
    [!/\b(responsible for|worked on|helped in|various|etc)\b/i.test(all.join(' ')), 'No weak phrases', 'Swap "worked on" or "responsible for" for what you actually did'],
    [!/(^|\s)I\s/.test(all.join(' ') + ' '), 'No "I" in the points', 'Drop "I" from your points'],
    [words >= 200 && words <= 650, 'Fits on one page', 'Aim for 200 to 650 words so it fits one page (now ' + words + ')'],
  ];
  const score = Math.round((c.filter((x) => x[0]).length / c.length) * 100);
  const items = c.map(([ok, good, bad]) => ({ ok, text: ok ? good : bad })).sort((a, b) => a.ok - b.ok);

  const tips = [];
  // Soft skills listed but never shown in a point
  const proofText = [...all, ...bl(S.ach), S.sum].join(' ');
  const unproved = [...new Set(soft.map((x) => isSoft(x)[0]))].filter((n) => !(SOFT_PROOF[n] || new RegExp(n, 'i')).test(proofText));
  if (unproved.length) {
    const ex = { Communication: 'presenting results to a class or team', Teamwork: 'a group project or hackathon', 'Problem solving': 'a bug you fixed or a task you sped up', Leadership: 'leading a team, club or event', Presentation: 'a seminar or demo you gave' }[unproved[0]] || 'a project, internship or activity';
    tips.push(`Back up ${unproved.slice(0, 2).join(' and ')} with a point that shows it, like ${ex}. Listed soft skills alone don't convince recruiters.`);
  }
  // Points with no number or result
  const flat = all.filter((b) => !/\d/.test(b));
  if (all.length && flat.length) tips.push(`Add a number or a result to “${short(flat[0])}”${flat.length > 1 ? ` and ${flat.length - 1} more point${flat.length > 2 ? 's' : ''}` : ''}: how many, how much faster, what changed.`);
  // Certifications: issuer and year
  const certs = bl(S.cert);
  const noYear = certs.filter((x) => !/(19|20)\d{2}|in progress|ongoing|pursuing/i.test(x));
  const noIssuer = certs.filter((x) => !ISSUER.test(x));
  if (noIssuer.length) tips.push(`Add who issued “${short(noIssuer[0])}”, like (Coursera) or (NPTEL), and the year.`);
  else if (noYear.length) tips.push(noYear[0].length <= 60 ? `Add the year you earned each certificate, like “${noYear[0]}, 2025”.` : 'Add the year you earned each certificate, like “…(Coursera), 2025”.');
  // Languages: proficiency
  if (S.lang.trim() && !PROFICIENCY.test(S.lang)) tips.push('Say how well you know each language, like English (fluent), Tamil (native), Hindi (conversational).');
  // Optional sections, never a penalty
  if (!bl(S.ach).length) tips.push('Optional: add awards, hackathons, NSS or NCC, volunteering or club roles if you have them. They help freshers stand out.');
  if (!S.int.trim()) tips.push('Optional: a short Interests line gives interviewers an easy first question.');
  return { score, items, tips };
}
