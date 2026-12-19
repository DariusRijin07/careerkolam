import { BLANK } from './state.js';
import { clone, wc } from './utils.js';

const CITY = /\b(chennai|bengaluru|bangalore|coimbatore|madurai|trichy|tiruchirappalli|salem|vellore|tirunelveli|erode|tiruppur|thanjavur|hosur|hyderabad|mumbai|pune|delhi|new delhi|noida|gurugram|gurgaon|kolkata|kochi|puducherry|pondicherry)\b/i;
const HD = [
  [/^(summary|objective|career objective|profile|professional summary|about( me)?)$/, 'sum'],
  [/^(education|academics?|academic details|academic qualifications?|qualifications?|educational qualifications?)$/, 'edu'],
  [/^(skills|technical skills|key skills|core skills|skill set|skills and tools|tools)$/, 'skills'],
  [/^(projects?|academic projects?|personal projects?|key projects?)$/, 'proj'],
  [/^(experience|work experience|internships?|internship experience|professional experience|employment)$/, 'exp'],
  [/^(certifications?|certificates|courses|online courses|certifications and courses)$/, 'cert'],
  [/^(achievements?|awards|activities|extra.?curricular( activities)?|co.?curricular( activities)?|positions? of responsibility|achievements and activities)$/, 'ach'],
  [/^(languages?( known)?)$/, 'lang'],
  [/^(relevant coursework|coursework|key courses|core subjects|subjects)$/, 'course'],
  [/^(interests|hobbies|hobbies and interests|interests and hobbies)$/, 'int'],
];
const BUL = /^[•\-*–·▪●○]\s*/;
const EDUW = /\b(b\.?\s?tech|b\.?\s?e\b|bachelor|master|m\.?\s?tech|m\.?\s?e\b|mba|mca|bca|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|ba\b|ma\b|diploma|hsc|sslc|12th|10th|class\s*(x|xii|10|12)|xii\b|higher secondary|secondary)/i;
const YR = /((?:19|20)\d{2})(\s*(?:-|–|to)\s*((?:19|20)\d{2}|present|current))?/i;
const SCORE = /(?:(?:cgpa|gpa|percentage)\s*[:-]?\s*\d{1,2}(?:\.\d{1,2})?\s*(?:%|\/\s*10)?)|(?:\d{1,2}(?:\.\d{1,2})?\s*(?:%|\/\s*10|cgpa|gpa))/i;
const DUR = /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*(?:(?:19|20)\d{2})?\s*(?:-|–|to)\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*)?(?:(?:19|20)\d{2}|present|current)?)|((?:19|20)\d{2}\s*(?:-|–|to)\s*(?:(?:19|20)\d{2}|present))|(\d+\s*(?:months?|weeks?))/i;
const splitT = (s) => s.split(/\s*\|\s*|\s+[-–—]\s+|\s*,\s*(?=[A-Z])/).map((x) => x.trim()).filter(Boolean);
const strip = (arr) => arr.filter(Boolean).map((l) => l.replace(BUL, ''));

/** Best-effort parse of a pasted resume / LinkedIn About / notes into form state. */
export function parse(txt, keepJd = '') {
  const o = clone(BLANK);
  o.edu = []; o.proj = []; o.exp = []; o.jd = keepJd;

  const em = txt.match(/[\w.+-]+@[\w-]+\.[\w.-]+/); if (em) o.p.email = em[0];
  const ph = txt.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/); if (ph) o.p.phone = ph[0].trim();
  const li = txt.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/[^\s,|]+/i); if (li) o.p.link = li[0];
  const gh = txt.match(/(?:https?:\/\/)?(?:www\.)?(?:github\.com\/[^\s,|]+|[\w-]+\.(?:netlify|vercel|github)\.(?:app|io)[^\s,|]*)/i); if (gh) o.p.web = gh[0];

  const buf = { sum: [], edu: [], skills: [], proj: [], exp: [], cert: [], ach: [], lang: [], course: [], int: [] };
  let cur = 'top';
  const top = [];
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l) { if (cur !== 'top') buf[cur].push(''); continue; }
    const h = l.replace(BUL, '').replace(/[:\-–—\s]+$/, '').trim().toLowerCase();
    const hit = HD.find(([r]) => r.test(h));
    if (hit && l.length < 45) { cur = hit[1]; continue; }
    const inl = l.match(/^([A-Za-z ]{3,30}):\s*(.+)$/);
    if (inl) {
      const hh = HD.find(([r]) => r.test(inl[1].trim().toLowerCase()));
      // Inside Skills, "Languages: Java" or "Tools: Git" is a skill group, not a new section.
      if (hh && cur === 'skills' && (hh[1] === 'skills' || hh[1] === 'lang')) { buf.skills.push(l); continue; }
      if (hh) { cur = hh[1]; buf[cur].push(inl[2]); continue; }
    }
    (cur === 'top' ? top : buf[cur]).push(l);
  }

  // Header block: name, role and city
  const toks = top.flatMap((l) => l.split(/\s*[|,·•]\s*/)).map((t) => t.trim()).filter(Boolean);
  const keep = toks.filter((t) => !/@|linkedin|github|https?:|www\.|\.app\b/i.test(t) && !/\d{5}/.test(t) && !/^(phone|mobile|email|e-mail|address)\b/i.test(t));
  const cityT = keep.find((t) => CITY.test(t));
  if (cityT) { const c = cityT.match(CITY)[0]; o.p.city = c[0].toUpperCase() + c.slice(1).toLowerCase(); }
  const rest = keep.filter((t) => !CITY.test(t) || t.split(/\s+/).length > 3);
  if (rest[0]) o.p.name = rest[0];
  if (rest[1] && wc(rest[1]) <= 6) o.p.role = rest[1];

  o.sum = buf.sum.filter(Boolean).join(' ');
  o.skills = strip(buf.skills).join('\n');

  // Education: group lines into entries, then pull out years and scores
  let g = null;
  const eg = [];
  for (const l of buf.edu) {
    if (!l) { g = null; continue; }
    if (!g || (EDUW.test(l) && g.some((x) => EDUW.test(x)))) { g = []; eg.push(g); }
    g.push(l.replace(BUL, ''));
  }
  for (const gr of eg) {
    let t = gr.join('\n');
    const y = t.match(YR), s = t.match(SCORE);
    if (y) t = t.replace(y[0], '');
    if (s) t = t.replace(s[0], '');
    const parts = t.split(/\s*[|·\n]\s*|\s*,\s*|\s+[-–]\s+/)
      .map((x) => x.replace(/^[,:\-–()\s]+|[,:\-–()\s]+$/g, ''))
      .filter((x) => x && !/^(cgpa|gpa|percentage|year)$/i.test(x));
    o.edu.push({ deg: parts[0] || '', col: parts.slice(1).join(', '), yr: y ? y[0].trim() : '', score: s ? s[0].trim() : '' });
  }

  const ents = (arr, isExp) => {
    const out = [];
    let e = null;
    for (const l of arr) {
      if (!l) continue;
      const b = BUL.test(l);
      const tl = l.match(/^(tech|tools|technologies|tech stack)\s*:\s*(.+)$/i);
      if (e && tl && !isExp) { e.tech = tl[2]; continue; }
      const lk = l.replace(BUL, '').match(/^(?:link|github|demo|live)?\s*:?\s*((?:https?:\/\/)?(?:www\.)?(?:github\.com|[\w-]+\.(?:netlify|vercel|github)\.(?:app|io))\/?\S*)$/i);
      if (e && lk && !isExp) { e.l = lk[1]; continue; }
      if (b || (e && l.length > 70)) {
        if (!e) { e = { t: '', tech: '', org: '', dur: '', b: '' }; out.push(e); }
        e.b += (e.b ? '\n' : '') + l.replace(BUL, '');
        continue;
      }
      e = { t: '', tech: '', org: '', dur: '', b: '' };
      out.push(e);
      let s = l;
      const d = s.match(DUR);
      if (d && isExp) { e.dur = d[0].trim(); s = s.replace(d[0], '').replace(/[(\s|,–-]+$/, '').replace(/\(\s*\)/, ''); }
      const p = splitT(s);
      e.t = p[0] || s;
      if (isExp) e.org = p.slice(1).join(', ');
      else e.tech = p.slice(1).join(', ').replace(/^(tech|tools)\s*:\s*/i, '');
    }
    return out.map((x) => (isExp ? { t: x.t, org: x.org, dur: x.dur, b: x.b } : { t: x.t, tech: x.tech, l: x.l || '', b: x.b }));
  };
  o.proj = ents(buf.proj, false);
  o.exp = ents(buf.exp, true);

  o.cert = strip(buf.cert).join('\n');
  o.ach = strip(buf.ach).join('\n');
  o.lang = strip(buf.lang).join(', ');
  o.course = strip(buf.course).join(', ');
  o.int = strip(buf.int).join(', ');

  if (!o.edu.length) o.edu.push(clone(BLANK.edu[0]));
  if (!o.proj.length) o.proj.push(clone(BLANK.proj[0]));
  if (!o.exp.length) o.exp.push(clone(BLANK.exp[0]));
  return o;
}
