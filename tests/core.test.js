import { describe, it, expect } from 'vitest';
import { SAMPLE, SAMPLE_JD, BLANK, normalize, load, save } from '../src/state.js';
import { model, plain, health } from '../src/resume.js';
import { analyseJob } from '../src/jobcheck.js';
import { parse } from '../src/parse.js';
import { genSum } from '../src/summary.js';
import { makePdf, clean, fileName } from '../src/pdf.js';
import { clone } from '../src/utils.js';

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

describe('pdf', () => {
  it('makes a PDF with real, selectable text', () => {
    const m = model(clone(SAMPLE));
    const raw = makePdf(m).output();
    expect(raw.startsWith('%PDF-')).toBe(true);
    expect(raw).toContain('Priya Raman');
    expect(raw).toContain('EDUCATION');
    expect(fileName(m)).toBe('Priya_Raman_Resume.pdf');
  });

  it('maps characters Helvetica cannot draw', () => {
    expect(clean('₹49 – “ok” தமிழ்')).toBe('Rs. 49 - "ok" ');
  });
});
