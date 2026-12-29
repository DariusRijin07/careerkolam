/** Turns a pasted job description into live interview questions. Runs in the browser; nothing is sent. */
import { analyseJob } from './jobcheck.js';
import { model } from './resume.js';
import { BLANK } from './state.js';
import { clone } from './utils.js';
import { SK } from './skills.js';

const SOFT = new Set(['Communication', 'English', 'Tamil', 'Hindi', 'Teamwork', 'Problem solving', 'Analytical skills', 'Time management', 'Leadership', 'Presentation', 'Attention to detail', 'Stakeholder management', 'Negotiation', 'Typing speed', 'MS Office']);
/** Questions already in the bank that test one of these skills directly. */
const BANK = { SQL: ['analyst.0', 'analyst.3'], MySQL: ['analyst.3'], PostgreSQL: ['analyst.3'], Statistics: ['analyst.5'], 'Data cleaning': ['analyst.1'], Dashboards: ['analyst.4'], Python: ['software.1'], OOP: ['software.0'], Java: ['software.0'], 'REST APIs': ['software.5'], MongoDB: ['software.3'], HTML: ['software.2'], Recruitment: ['recruiter.0'], Screening: ['recruiter.1'], 'Boolean search': ['recruiter.4'], Teamwork: ['hr.4'] };

/** The job title and the skills to ask about: must-haves first, then in the order the post names them. */
export function readJob(jd) {
  const text = String(jd || '').trim();
  if (!text) return { title: '', skills: [] };
  const r = analyseJob({ ...clone(BLANK), jd: text }, model(clone(BLANK)));
  const low = text.toLowerCase();
  const at = (name) => Math.min(...SK.find((s) => s[0] === name).slice(1).map((a) => low.indexOf(a)).filter((i) => i >= 0));
  const skills = r.found.map((f) => ({ name: f.name, rank: (SOFT.has(f.name) ? 2 : 0) + (f.nice ? 1 : 0), at: at(f.name) }))
    .sort((a, b) => a.rank - b.rank || a.at - b.at).map((f) => f.name);
  return { title: r.title.slice(0, 60), skills };
}

/** Question ids for a job's skills, most important first: one about using each skill, then the bank's own. */
export function jobIds(skills) {
  const soft = skills.filter((s) => SOFT.has(s)).slice(0, 1), hard = skills.filter((s) => !SOFT.has(s));
  const use = [...hard, ...soft].map((s) => `skill:${s}`), know = [...new Set(hard.flatMap((s) => BANK[s] || []))];
  const out = [];
  for (let i = 0; i < Math.max(use.length, know.length); i++) out.push(...[use[i], know[i]].filter(Boolean));
  return out;
}
