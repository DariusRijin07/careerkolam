import { skillList } from './resume.js';

const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] || '');

/** Write a starter summary from the degree, skills and projects. No AI, no network. */
export function genSum(S, now = new Date().getFullYear()) {
  const e = S.edu.find((x) => x.deg) || { deg: '', col: '', yr: '' };
  const yrs = (e.yr || '').match(/(?:19|20)\d{2}/g);
  const y = yrs ? +yrs.at(-1) : 0;
  const sk = skillList(S).filter((s) => !/communication|teamwork|problem|english|tamil|hindi/i.test(s)).slice(0, 4);
  const pr = S.proj.filter((x) => x.t).map((x) => x.t.toLowerCase()).slice(0, 2);
  const who = e.deg
    ? (y >= now ? `${e.deg} student graduating in ${y}` : `${e.deg} graduate${y ? ` (${y})` : ''}`)
    : 'Final-year student';
  const role = S.p.role.trim() || 'first';
  const city = S.p.city.trim() ? ` in ${S.p.city.trim()}` : '';
  const skills = sk.length ? ` Skilled in ${list(sk)}` : '';
  const projects = pr.length ? `${sk.length ? ', with' : ' Hands-on'} project work on ${list(pr)}` : '';
  const end = sk.length || pr.length ? '.' : '';
  return `${who}, looking for a ${role} role${city}.${skills}${projects}${end} Quick to learn new tools and ready to deliver from the first week.`;
}
