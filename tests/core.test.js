import { describe, it, expect } from 'vitest';
import { SAMPLE, SAMPLE_JD, BLANK, normalize, load, save } from '../src/state.js';
import { model, plain, health } from '../src/resume.js';
import { analyseJob } from '../src/jobcheck.js';
import { parse } from '../src/parse.js';
import { genSum } from '../src/summary.js';
import { makePdf, clean, fileName } from '../src/pdf.js';
import { clone } from '../src/utils.js';
import { TEMPLATES, TEMPLATE_IDS, arrange, isPaid } from '../src/templates.js';

const withJd = (jd, base = SAMPLE) => ({ ...clone(base), jd });

describe('resume model', () => {
  it('orders sections the way Indian recruiters expect', () => {
    const m = model(clone(SAMPLE));
    expect(m.secs.map((s) => s.t)).toEqual([
      'Summary', 'Education', 'Skills', 'Relevant coursework', 'Projects',
      'Internships and experience', 'Certifications', 'Achievements and activities', 'Languages', 'Interests',
    ]);
    expect(m.secs[1].items[0].sub).toContain('CGPA 8.4');
  });

  it('skips empty sections', () => {
    const m = model(clone(BLANK));
    expect(m.secs).toEqual([]);
  });

  it('gives the sample a high health score', () => {
    const S = clone(SAMPLE);
    expect(health(S, model(S)).score).toBeGreaterThanOrEqual(85);
  });

  it('flags weak phrases and "I"', () => {
    const S = clone(SAMPLE);
    S.proj[0].b = 'I worked on a dashboard';
    const items = health(S, model(S)).items.filter((x) => !x.ok).map((x) => x.text);
    expect(items.some((t) => /worked on/.test(t))).toBe(true);
    expect(items.some((t) => /Drop "I"/.test(t))).toBe(true);
  });
});

describe('health rules', () => {
  const run = (edit) => { const S = clone(SAMPLE); edit(S); return health(S, model(S)); };
  const failed = (h) => h.items.filter((x) => !x.ok).map((x) => x.text);

  it('gives the sample full marks and only gentle tips', () => {
    const h = run(() => {});
    expect(h.score).toBe(100);
    expect(h.tips.join(' ')).toMatch(/number or a result/);
    expect(h.tips.join(' ')).toMatch(/year you earned/);
    expect(h.tips.join(' ')).toMatch(/how well you know each language/);
  });

  it('flags a skills list that is mostly soft skills', () => {
    const h = run((S) => { S.skills = 'Communication, Teamwork, Leadership, Time management, Excel'; });
    expect(failed(h).some((t) => /Most of your skills are soft skills \(4 of 5\)/.test(t))).toBe(true);
    expect(run((S) => { S.skills = ''; }).items.find((x) => /Add your skills/.test(x.text)).ok).toBe(false);
  });

  it('does not count spoken languages as skills', () => {
    const h = run((S) => { S.skills = 'Python, SQL\nEnglish, Tamil, Hindi, Communication'; });
    expect(failed(h).some((t) => /soft skills/.test(t))).toBe(false);
  });

  it('asks for proof of soft skills that no point shows', () => {
    const h = run((S) => { S.skills = 'Python, SQL, Excel, Leadership'; S.ach = ''; });
    expect(h.tips.some((t) => /Back up Leadership/.test(t))).toBe(true);
    const shown = run((S) => { S.skills = 'Python, SQL, Excel, Leadership'; S.ach = 'Led a team of 6 in the college fest'; });
    expect(shown.tips.some((t) => /Back up/.test(t))).toBe(false);
  });

  it('asks for the issuer, then the year, of certifications', () => {
    expect(run((S) => { S.cert = 'Python for Everybody'; }).tips.some((t) => /who issued “Python for Everybody”/.test(t))).toBe(true);
    expect(run((S) => { S.cert = 'Python for Everybody (Coursera)'; }).tips.some((t) => /year you earned/.test(t))).toBe(true);
    const done = run((S) => { S.cert = 'Python for Everybody (Coursera), 2024'; }).tips;
    expect(done.some((t) => /issued|year you earned/.test(t))).toBe(false);
  });

  it('asks for a language level only when none is given', () => {
    expect(run((S) => { S.lang = 'English (fluent), Tamil (native)'; }).tips.some((t) => /how well/.test(t))).toBe(false);
    expect(run((S) => { S.lang = ''; }).tips.some((t) => /how well/.test(t))).toBe(false);
  });

  it('points to a bullet with no number or result', () => {
    const h = run((S) => { S.exp[0].b = 'Built Excel reports for the sales team\nWrote SQL queries for reviews'; });
    expect(h.tips.find((t) => /number or a result/.test(t))).toMatch(/“Built Excel reports for the sales team” and 1 more point/);
  });

  it('explains what is wrong with the summary', () => {
    expect(failed(run((S) => { S.sum = ''; })).some((t) => /^Add a 2 to 4 line summary/.test(t))).toBe(true);
    expect(failed(run((S) => { S.sum = 'Data analyst.'; })).some((t) => /^Your summary is 2 words\. Make it/.test(t))).toBe(true);
    expect(failed(run((S) => { S.sum = 'word '.repeat(90); })).some((t) => /^Your summary is 90 words\. Cut it/.test(t))).toBe(true);
  });

  it('suggests optional sections without lowering the score', () => {
    const h = run((S) => { S.ach = ''; S.int = ''; });
    expect(h.score).toBe(100);
    expect(h.tips.some((t) => /^Optional: add awards/.test(t))).toBe(true);
    expect(h.tips.some((t) => /^Optional: a short Interests/.test(t))).toBe(true);
  });
});

describe('job check', () => {
  it('splits must-haves from nice-to-haves', () => {
    const S = withJd(SAMPLE_JD);
    S.skills = 'Excel';
    const r = analyseJob(S, model(S));
    const nice = r.found.filter((x) => x.nice).map((x) => x.name);
    expect(nice).toContain('Pandas');
    expect(r.mustMiss.map((x) => x.name)).toContain('Tableau');
  });

  it('scores the sample resume as a good match for the sample job', () => {
    const S = withJd(SAMPLE_JD);
    const r = analyseJob(S, model(S));
    expect(r.pct).toBe(74);
    expect(r.verdict).toBe('Good match, close the gaps first');
    expect(r.mustMiss.map((x) => x.name)).toContain('Tableau');
    expect(r.title).toBe('Junior Data Analyst');
    expect(r.notes.some(([ok, t]) => ok && /freshers/.test(t))).toBe(true);
  });

  it('checks percentage and CGPA cut-offs', () => {
    const jd = 'Software Trainee\nMinimum 60% throughout in 10th, 12th and degree.\nCGPA of 8.5 and above.\nSkills: Java, SQL';
    const S = withJd(jd);
    const notes = analyseJob(S, model(S)).notes;
    expect(notes).toContainEqual([true, 'It asks for 60% or above. Your lowest mark on the resume is 91%.']);
    expect(notes).toContainEqual([false, 'It asks for a CGPA of 8.5 or above. Yours is 8.4.']);
  });

  it('checks batch year and location', () => {
    const jd = 'Graduate Engineer Trainee\nEligible batch: 2025, 2026 pass-outs\nLocation: Coimbatore';
    const S = withJd(jd);
    const notes = analyseJob(S, model(S)).notes;
    expect(notes).toContainEqual([true, "It's for the 2025, 2026 batch. You graduate in 2026."]);
    expect(notes.find(([, t]) => t.startsWith('Location'))[0]).toBe(false);
  });

  it('returns empty when there is no job post', () => {
    expect(analyseJob(clone(SAMPLE), model(clone(SAMPLE))).empty).toBe(true);
  });
});

describe('paste parser', () => {
  const txt = `Karthik Subramanian
Software Developer | Coimbatore
karthik.s@example.com | +91 98765 43210 | linkedin.com/in/karthik-sample

Education
B.E Computer Science, PSG College of Technology, 2021 - 2025, CGPA 8.1
HSC, Govt. Hr. Sec. School, 2021, 88%

Skills
Languages: Java, Python
Tools: Git, MySQL

Projects
Bus pass app | React, Node.js
- Built a bus pass booking app used by 300 students

Internships
Web Intern, Sample Infotech, Jun - Aug 2024
- Fixed 25 UI bugs in the admin panel

Certifications
NPTEL Java Programming`;

  it('fills basics, education, projects and internships', () => {
    const o = parse(txt);
    expect(o.p.name).toBe('Karthik Subramanian');
    expect(o.p.role).toBe('Software Developer');
    expect(o.p.city).toBe('Coimbatore');
    expect(o.p.email).toBe('karthik.s@example.com');
    expect(o.p.phone).toBe('+91 98765 43210');
    expect(o.edu).toHaveLength(2);
    expect(o.edu[0]).toMatchObject({ yr: '2021 - 2025', score: 'CGPA 8.1' });
    expect(o.edu[1].score).toBe('88%');
    expect(o.proj[0]).toMatchObject({ t: 'Bus pass app', tech: 'React, Node.js' });
    expect(o.exp[0]).toMatchObject({ t: 'Web Intern', org: 'Sample Infotech', dur: 'Jun - Aug 2024' });
    expect(o.cert).toBe('NPTEL Java Programming');
    // Skill groups inside Skills stay there, with their labels
    expect(o.skills).toBe('Languages: Java, Python\nTools: Git, MySQL');
    expect(o.lang).toBe('');
  });

  it('keeps the job post the user already pasted', () => {
    expect(parse('Name', 'keep me').jd).toBe('keep me');
  });
});

describe('summary writer', () => {
  it('writes a student summary from the form', () => {
    const s = genSum(clone(SAMPLE), 2026);
    expect(s).toMatch(/^B\.Tech, Artificial Intelligence and Data Science student graduating in 2026, looking for a Data Analyst role in Chennai\./);
    expect(s).toContain('Skilled in Python, SQL, Excel and Power BI');
  });
});

describe('storage', () => {
  it('round-trips and repairs partial saves', () => {
    const mem = new Map();
    const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
    save({ p: { name: 'Anu' }, tpl: 'weird' }, store);
    const S = load(store);
    expect(S.p.name).toBe('Anu');
    expect(S.p.email).toBe('');
    expect(S.tpl).toBe('classic');
    expect(Array.isArray(S.edu)).toBe(true);
    expect(normalize(null).sample).toBe(true);
  });
});

describe('templates', () => {
  it('lists four free templates and Kolam Pro as the paid one', () => {
    expect(TEMPLATE_IDS).toEqual(['classic', 'sidebar', 'compact', 'minimal', 'pro']);
    expect(TEMPLATES.filter((t) => !isPaid(t.id)).length).toBe(4);
    expect(isPaid('pro')).toBe(true);
  });

  it('remembers a chosen template and resets an unknown one', () => {
    expect(normalize({ ...clone(SAMPLE), tpl: 'sidebar' }).tpl).toBe('sidebar');
    expect(normalize({ ...clone(SAMPLE), tpl: 'fancy' }).tpl).toBe('classic');
  });

  it('puts skills and extras in the side column, main content first', () => {
    const { main, side } = arrange(model(clone(SAMPLE)), 'sidebar');
    expect(main.map((s) => s.t)).toEqual(['Summary', 'Education', 'Projects', 'Internships and experience', 'Achievements and activities']);
    expect(side.map((s) => s.t)).toEqual(['Skills', 'Relevant coursework', 'Certifications', 'Languages', 'Interests']);
  });

  it('puts education and projects first in Compact, with skills on one line', () => {
    const { main, side } = arrange(model(clone(SAMPLE)), 'compact');
    expect(side).toEqual([]);
    expect(main.slice(0, 4).map((s) => s.t)).toEqual(['Summary', 'Education', 'Projects', 'Skills']);
    expect(main[3].items).toHaveLength(1);
    expect(main[3].items[0].text).toMatch(/^Languages: Python, SQL {2}\| {2}Tools:/);
  });

  it('keeps the section order of the model for Classic, Minimal and Pro', () => {
    const m = model(clone(SAMPLE));
    for (const id of ['classic', 'minimal', 'pro']) expect(arrange(m, id).main).toBe(m.secs);
  });
});

describe('pdf', () => {
  it('makes a PDF with real, selectable text', () => {
    const m = model(clone(SAMPLE));
    const raw = makePdf(m).output();
    expect(raw.startsWith('%PDF-')).toBe(true);
    expect(raw).toContain('Priya Raman');
    expect(raw).toContain('EDUCATION');
    expect(fileName(m)).toBe('Priya_Raman_Resume.pdf');
  });

  it('writes every template in reading order, main column first', () => {
    const m = model(clone(SAMPLE));
    const pos = (raw, t) => raw.indexOf(`(${t})`);
    for (const id of TEMPLATE_IDS) {
      const raw = makePdf(m, { template: id }).output();
      const H = (t) => (id === 'minimal' ? t : t.toUpperCase());
      expect(pos(raw, 'Priya Raman'), id).toBeGreaterThan(0);
      expect(pos(raw, 'Priya Raman'), id).toBeLessThan(pos(raw, H('Summary')));
      expect(pos(raw, H('Summary')), id).toBeLessThan(pos(raw, H('Education')));
      expect(pos(raw, H('Education')), id).toBeLessThan(pos(raw, H('Projects')));
    }
    // Sidebar: the side column is written after all the main content
    const side = makePdf(m, { template: 'sidebar' }).output();
    expect(pos(side, 'ACHIEVEMENTS AND ACTIVITIES')).toBeLessThan(pos(side, 'SKILLS'));
    expect(pos(side, 'INTERNSHIPS AND EXPERIENCE')).toBeLessThan(pos(side, 'CERTIFICATIONS'));
    // Compact: projects before skills, skills on one line of labelled groups
    const comp = makePdf(m, { template: 'compact' }).output();
    expect(pos(comp, 'PROJECTS')).toBeLessThan(pos(comp, 'SKILLS'));
    expect(comp).toMatch(/Languages: Python, SQL {2}\| {2}Tools: Excel/);
  });

  it('keeps a long resume readable over several pages', () => {
    const S = clone(SAMPLE);
    for (let i = 0; i < 4; i++) S.proj.push(...clone(SAMPLE.proj));
    for (const id of TEMPLATE_IDS) {
      const d = makePdf(model(S), { template: id });
      expect(d.getNumberOfPages(), id).toBeGreaterThan(1);
      expect(d.getNumberOfPages(), id).toBeLessThan(4);
    }
  });

  it('maps characters Helvetica cannot draw', () => {
    expect(clean('₹49 – “ok” தமிழ்')).toBe('Rs. 49 - "ok" ');
  });
});
