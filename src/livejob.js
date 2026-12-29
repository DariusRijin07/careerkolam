/** Turns a pasted job description into live interview questions. Runs in the browser; nothing is sent. */
import { analyseJob } from './jobcheck.js';
import { model } from './resume.js';
import { BLANK } from './state.js';
import { clone } from './utils.js';
import { SK } from './skills.js';
import { SKILLS, ALIKE } from './skillbank.js';
import { shuffle } from './interview.js';

const SOFT = new Set(['Communication', 'English', 'Tamil', 'Hindi', 'Teamwork', 'Problem solving', 'Analytical skills', 'Time management', 'Leadership', 'Presentation', 'Attention to detail', 'Stakeholder management', 'Negotiation', 'Typing speed', 'MS Office']);
/** Skills already covered by a question in questions.js. */
const BANK = { Recruitment: 'recruiter.0', 'IT recruitment': 'recruiter.0', 'Bulk hiring': 'recruiter.0', Screening: 'recruiter.1', 'Boolean search': 'recruiter.4', 'Job portals': 'recruiter.4', OOP: 'software.0', 'REST APIs': 'software.5', MongoDB: 'software.3', Teamwork: 'hr.4' };
/** Verbs that start a duty in a job post, so "Preparing weekly reports" can become "prepare weekly reports". */
const VERBS = 'analyse analyze assist build clean collect communicate conduct coordinate create deliver design develop document ensure execute generate handle help identify implement integrate maintain manage monitor optimise optimize organise organize perform plan prepare present process research resolve respond review run schedule screen solve source support test track train troubleshoot update validate verify work write'.split(' ');
const FORMS = new Map(VERBS.flatMap((v) => [[v, v], [(/[^aeiou]e$/.test(v) || /ue$/.test(v) ? v.slice(0, -1) : /^(run|plan)$/.test(v) ? v + v.at(-1) : v) + 'ing', v]]));

/** Duties in the post, as "prepare weekly sales reports": the lines and sentences that start with a verb. */
export function duties(jd) {
  const out = [];
  for (const raw of String(jd).split(/\n+|(?<=[a-z)])[.;]\s+|[•●▪]/)) {
    let l = raw.replace(/^[\s\-*–·\d.)]+/, '').replace(/^(responsibilities|duties|roles? (and|&) responsibilities)\s*:\s*/i, '').replace(/^(you will|you'll|to|responsible for|will)\s+(be\s+)?(responsible for\s+)?/i, '').trim();
    const [first, ...rest] = l.split(/\s+/), v = FORMS.get(first.toLowerCase());
    if (!v || rest.length < 2 || /@|https?:|years?|salary|plus$|preferred/i.test(l)) continue;
    const tail = first.toLowerCase() === v ? rest : rest.map((w, i) => (rest[i - 1] === 'and' && FORMS.get(w)) || w);
    l = `${v} ${tail.join(' ')}`.replace(/\b(our|your)\b/gi, 'the').replace(/[.;:,\s]+$/, '');
    if (l.length > 90) l = l.slice(0, 90).replace(/\s+\S*$/, '').replace(/[,;]?\s+(and|or|to|with|for|the|a|in|of|by|using|from)$/i, '').replace(/[,;]$/, '');
    if (!out.includes(l)) out.push(l);
  }
  return out.slice(0, 8);
}

/** The job title, its duties, and the skills to ask about: must-haves first, then in the order the post names them. */
export function readJob(jd) {
  const text = String(jd || '').trim();
  if (!text) return { title: '', skills: [], duties: [] };
  const r = analyseJob({ ...clone(BLANK), jd: text }, model(clone(BLANK)));
  const low = text.toLowerCase();
  const at = (name) => Math.min(...SK.find((s) => s[0] === name).slice(1).map((a) => low.indexOf(a)).filter((i) => i >= 0));
  // "Weekly sales reports" isn't a selling job, so Sales only counts when the post is about selling.
  const sells = /\b(sell(ing)?|cold call\w*|lead generation|sales (executive|associate|representative|officer|intern|trainee|consultant|manager|targets?|calls?|role|job))\b/.test(low);
  const skills = r.found.filter((f) => f.name !== 'Sales' || sells).map((f) => ({ name: f.name, rank: (SOFT.has(f.name) ? 2 : 0) + (f.nice ? 1 : 0), at: at(f.name) }))
    .sort((a, b) => a.rank - b.rank || a.at - b.at).map((f) => f.name);
  return { title: r.title.replace(/(\w{3})[.;|]\s.*$/, '$1').slice(0, 60), skills, duties: duties(text) };
}

/**
 * Core questions for a job as [id, title]: a practical skill question, then a duty from the post,
 * and so on. Questions about past use of a skill come after the practical ones. Anything asked in recent interviews goes to the back.
 */
export function jobCore(job, recent, rnd) {
  const old = (k) => recent.lastIndexOf(k);
  const byNew = (xs, key) => [...xs].sort((a, b) => old(key(a)) - old(key(b)));
  const soft = job.skills.filter((s) => SOFT.has(s)).slice(0, 2), hard = job.skills.filter((s) => !SOFT.has(s));
  const practical = [], used = [];
  for (const s of [...hard, ...soft]) {
    const id = BANK[s] || (SKILLS[s] || ALIKE[s] ? `skill:${SKILLS[s] ? s : ALIKE[s]}` : '');
    if (id && !practical.includes(id)) practical.push(id);
    used.push(`used:${s}`);
  }
  const first = byNew([...practical, ...used], (x) => x);
  const jobs = byNew(shuffle(job.duties, rnd), (t) => `task:${t}`);
  const out = [], turn = Math.floor(rnd() * 3); // so the duty questions aren't always worded the same
  for (let i = 0; i < Math.max(first.length, jobs.length); i++) {
    if (first[i]) out.push([first[i], '']);
    if (jobs[i]) out.push([`task.${(i + turn) % 3}`, jobs[i]]);
  }
  return out;
}
