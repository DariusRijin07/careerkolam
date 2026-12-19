import { describe, it, expect } from 'vitest';
import { SAMPLE, BLANK, normalize, load, save } from '../src/state.js';
import { model, plain } from '../src/resume.js';
import { makePdf, clean, fileName } from '../src/pdf.js';
import { clone } from '../src/utils.js';

// The checks, parser and summary writer are tested in Python: tests/test_checks.py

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

  it('makes the plain text the same way as the server', () => {
    const txt = plain(model(clone(SAMPLE)));
    expect(txt.startsWith('Priya Raman\nData Analyst\npriya.raman@example.com | ')).toBe(true);
    expect(txt).toContain('\nEDUCATION\n');
    expect(txt).toContain('- Cleaned 12,000 rows');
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
