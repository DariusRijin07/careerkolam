import { describe, it, expect } from 'vitest';
import { SAMPLE, SAMPLE_JD, BLANK, normalize, load, save } from '../src/state.js';
import { model, plain, health } from '../src/resume.js';
import { analyseJob } from '../src/jobcheck.js';
import { parse } from '../src/parse.js';
import { genSum } from '../src/summary.js';
import { makePdf, clean, fileName } from '../src/pdf.js';
import { clone } from '../src/utils.js';
import { TEMPLATES, TEMPLATE_IDS, arrange, isPaid, showsPhoto } from '../src/templates.js';
import { PREMIUM_IDS, chipsOf, initials, kind, hrefOf, urlIn, highlights, gaugeOf, qrTarget } from '../src/premium.js';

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
  it('lists nine free templates and ten paid premium ones', () => {
    const free = ['classic', 'sidebar', 'compact', 'minimal', 'navy', 'timeline', 'pro', 'band', 'editorial'];
    expect(TEMPLATE_IDS).toEqual([...free, ...PREMIUM_IDS]);
    expect(PREMIUM_IDS).toHaveLength(10);
    expect(TEMPLATES.filter((t) => !isPaid(t.id)).map((t) => t.id)).toEqual(free);
    expect(PREMIUM_IDS.every(isPaid)).toBe(true);
    expect(TEMPLATES.filter((t) => showsPhoto(t.id)).map((t) => t.id)).toEqual(['navy', 'band', 'spotlight', 'dashboard', 'bento', 'vertical', 'midnight']);
  });

  it('puts the same sections in the dark side column of Navy column', () => {
    const m = model(clone(SAMPLE));
    expect(arrange(m, 'navy')).toEqual(arrange(m, 'sidebar'));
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

  it('keeps the section order of the model for the one-column templates', () => {
    const m = model(clone(SAMPLE));
    for (const id of ['classic', 'minimal', 'pro', 'timeline', 'band', 'editorial']) expect(arrange(m, id).main).toBe(m.secs);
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
      const H = (t) => (['minimal', 'editorial', 'ivory'].includes(id) ? t : t.toUpperCase());
      // Editorial writes the surname as its own piece of text, in italics
      const nm = id === 'editorial' ? 'Raman' : 'Priya Raman';
      expect(pos(raw, nm), id).toBeGreaterThan(0);
      expect(pos(raw, nm), id).toBeLessThan(pos(raw, H('Summary')));
      expect(pos(raw, H('Summary')), id).toBeLessThan(pos(raw, H('Education')));
      expect(pos(raw, H('Education')), id).toBeLessThan(pos(raw, H('Projects')));
    }
    // Two-column premium designs: skills and extras come after all the main content
    for (const id of ['dashboard']) {
      const raw = makePdf(m, { template: id }).output();
      expect(pos(raw, 'ACHIEVEMENTS AND ACTIVITIES'), id).toBeLessThan(pos(raw, 'SKILLS'));
      expect(pos(raw, 'priya.raman@example.com'), id).toBeGreaterThan(pos(raw, 'PROJECTS'));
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

  it('draws the optional photo only in templates that show it, and keeps text first', () => {
    const S = { ...clone(SAMPLE), photo: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAoACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC5RRRXjH0oUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAH/2Q==' };
    const m = model(S);
    expect(m.photo).toMatch(/^data:image\/jpeg/);
    for (const id of ['navy', 'band', 'spotlight', 'dashboard', 'bento', 'vertical', 'midnight']) {
      const raw = makePdf(m, { template: id }).output();
      expect(raw, id).toContain('/Subtype /Image');
      expect(raw.indexOf('(Priya Raman)'), id).toBeGreaterThan(0);
    }
    expect(makePdf(m, { template: 'classic' }).output()).not.toContain('/Subtype /Image');
    // A broken photo is skipped, not fatal
    expect(() => makePdf(model({ ...S, photo: 'data:image/jpeg;base64,AAAA' }), { template: 'navy' })).not.toThrow();
  });

  it('drops a photo that is not an image', () => {
    expect(normalize({ ...clone(SAMPLE), photo: 'javascript:alert(1)' }).photo).toBe('');
    expect(model({ ...clone(SAMPLE), photo: 'https://x.test/a.jpg' }).photo).toBe('');
  });

  it('maps characters Helvetica cannot draw', () => {
    expect(clean('₹49 – “ok” தமிழ்')).toBe('Rs. 49 - "ok" ');
  });
});

import { TOPICS, ROUNDS } from '../src/questions.js';
import { makeTest, grade, shuffle } from '../src/interview.js';

describe('interview practice', () => {
  const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  it('has well-formed questions: four different options and an explanation', () => {
    for (const t of TOPICS) {
      expect(t.qs.length, t.id).toBeGreaterThanOrEqual(10);
      for (const q of t.qs) {
        expect(q.o, q.q).toHaveLength(4);
        expect(new Set(q.o).size, q.q).toBe(4);
        expect(q.why.length, q.q).toBeGreaterThan(10);
      }
    }
    for (const r of ROUNDS) for (const q of r.qs) { expect(q.tips.length).toBeGreaterThanOrEqual(3); expect(q.sample.split(/\s+/).length).toBeGreaterThan(20); }
  });

  it('shuffles options but keeps track of the right answer', () => {
    const test = makeTest('quant', 10, seeded());
    expect(test).toHaveLength(10);
    for (const q of test) {
      const src = TOPICS[0].qs.find((x) => x.q === q.q);
      expect(q.o[q.a]).toBe(src.o[0]);
    }
    expect(test.some((q) => q.a !== 0)).toBe(true);
  });

  it('makes a mixed test from several topics and grades it', () => {
    const test = makeTest('mix', 10, seeded(3));
    expect(new Set(test.map((q) => q.topic)).size).toBeGreaterThan(1);
    const g = grade(test, test.map((q, i) => (i < 7 ? q.a : null)));
    expect(g).toMatchObject({ right: 7, total: 10, pct: 70 });
    expect(g.rows[9].pick).toBe(null);
  });

  it('shuffle keeps every item', () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded()).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

import { PLANS, checkSignature, makeToken, readToken, createOrder, verifyPayment, restorePayment, enabled, onSale } from '../server/pay.js';
import { unlocked, payload } from '../src/pay.js';
import { createHmac } from 'node:crypto';

describe('payments (server)', () => {
  const env = { RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'shh-secret' };
  const sig = (o, p) => createHmac('sha256', env.RAZORPAY_KEY_SECRET).update(`${o}|${p}`).digest('hex');

  it('keeps prices on the server and only sells Pro by default', () => {
    expect(PLANS.pro.amount).toBe(4900);
    expect(PLANS.pass).toMatchObject({ amount: 14900, days: 30 });
    expect(enabled({})).toBe(false);
    expect(onSale(env)).toEqual(['pro']);
    expect(onSale({ ...env, PAID_PLANS: 'pro, pass, junk' })).toEqual(['pro']); // nothing behind the pass yet
    const on = { ...env, PAID_PLANS: 'pro, pass, junk', ANTHROPIC_API_KEY: 'k', PRACTICE_KV: {} };
    expect(onSale(on)).toEqual(['pro']); // AI interviews still off
    expect(onSale({ ...on, LIVE_AI: 'on', PAID_PLANS: 'pro,pass,pack' })).toEqual(['pro', 'pass', 'pack']);
    expect(onSale({ ...on, LIVE_AI: undefined, PAID_PLANS: 'pro,pack' })).toEqual(['pro']);
    expect(PLANS.pack).toMatchObject({ amount: 4900, days: 90 });
  });

  it('checks the Razorpay signature', async () => {
    expect(await checkSignature(env.RAZORPAY_KEY_SECRET, 'order_1', 'pay_1', sig('order_1', 'pay_1'))).toBe(true);
    expect(await checkSignature(env.RAZORPAY_KEY_SECRET, 'order_1', 'pay_2', sig('order_1', 'pay_1'))).toBe(false);
    expect(await checkSignature(env.RAZORPAY_KEY_SECRET, 'order_1', 'pay_1', '')).toBe(false);
  });

  it('signs unlock tokens that cannot be forged and that expire for the pass', async () => {
    const t = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pro', paymentId: 'pay_1' });
    expect(await readToken(env.RAZORPAY_KEY_SECRET, t)).toMatchObject({ p: 'pro', x: 0 });
    expect(await readToken('other', t)).toBe(null);
    const forged = btoa(JSON.stringify({ p: 'pass', i: 'x', x: 0 })).replace(/=+$/, '') + '.' + t.split('.')[1];
    expect(await readToken(env.RAZORPAY_KEY_SECRET, forged)).toBe(null);
    const pass = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pass', paymentId: 'pay_2', paidAt: 0 });
    expect(await readToken(env.RAZORPAY_KEY_SECRET, pass, 31 * 86400000)).toBe(null);
  });

  it('refuses orders when keys are missing or the plan is not on sale', async () => {
    expect((await createOrder({}, 'pro')).status).toBe(503);
    expect((await createOrder(env, 'pass')).status).toBe(400);
  });

  it('creates an order at the server price and verifies a paid order', async () => {
    const calls = [];
    const real = globalThis.fetch;
    globalThis.fetch = async (url, init = {}) => {
      calls.push([url, init.method || 'GET', init.body]);
      if (url.endsWith('/orders') && init.method === 'POST') return new Response(JSON.stringify({ id: 'order_9', amount: 4900, currency: 'INR' }));
      if (url.endsWith('/orders/order_9')) return new Response(JSON.stringify({ id: 'order_9', status: 'paid', amount_paid: 4900, notes: { plan: 'pro' } }));
      if (url.endsWith('/payments/pay_abcdef1')) return new Response(JSON.stringify({ id: 'pay_abcdef1', status: 'captured', order_id: 'order_9', created_at: 1 }));
      return new Response('{}', { status: 404 });
    };
    try {
      const o = await (await createOrder(env, 'pro')).json();
      expect(o).toMatchObject({ orderId: 'order_9', amount: 4900, keyId: 'rzp_test_abc' });
      expect(JSON.parse(calls[0][2])).toMatchObject({ amount: 4900, currency: 'INR', notes: { plan: 'pro' } });
      const bad = await verifyPayment(env, { razorpay_order_id: 'order_9', razorpay_payment_id: 'pay_abcdef1', razorpay_signature: 'nope' });
      expect(bad.status).toBe(400);
      const ok = await (await verifyPayment(env, { razorpay_order_id: 'order_9', razorpay_payment_id: 'pay_abcdef1', razorpay_signature: sig('order_9', 'pay_abcdef1') })).json();
      expect(ok.plan).toBe('pro');
      expect(payload(ok.token)).toMatchObject({ p: 'pro', i: 'pay_abcdef1' });
      const back = await (await restorePayment(env, { paymentId: 'pay_abcdef1' })).json();
      expect(back.plan).toBe('pro');
      expect((await restorePayment(env, { paymentId: 'order_9' })).status).toBe(400);
    } finally { globalThis.fetch = real; }
  });
});

describe('payments (browser)', () => {
  it('unlocks Pro with a Pro token or a live pass, not an ended pass', () => {
    const tok = (o) => btoa(JSON.stringify(o)) + '.sig';
    expect(unlocked('pro', 10, [tok({ p: 'pro', x: 0 })])).toBe(true);
    expect(unlocked('pro', 10, [tok({ p: 'pass', x: 100 })])).toBe(true);
    expect(unlocked('pro', 200, [tok({ p: 'pass', x: 100 })])).toBe(false);
    expect(unlocked('pass', 10, [tok({ p: 'pro', x: 0 })])).toBe(false);
    expect(unlocked('pro', 10, ['garbage'])).toBe(false);
  });
});

import { makeQuestions, gradeAnswers, claimTest, practiceReady, softenOutcome } from '../server/practice.js';
import { tokenFor } from '../src/pay.js';

describe('job practice (server)', () => {
  const kv = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
  const base = { RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'shh-secret', ANTHROPIC_API_KEY: 'sk-test' };
  const JD = 'Junior Data Analyst (Freshers), Chennai. Clean and analyse data with SQL and Python, build Power BI dashboards, present insights to business teams. Requirements: B.E/B.Tech, SQL, Excel, basic statistics.';
  const msg = (obj) => new Response(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(obj) }], usage: { input_tokens: 10, output_tokens: 10 } }), { headers: { 'content-type': 'application/json' } });
  const Q = { role: 'Junior Data Analyst', company: '', skills: ['SQL', 'Power BI'], questions: Array.from({ length: 8 }, (_, i) => ({ q: `Question ${i + 1}?`, kind: i === 0 ? 'hr' : 'technical', skill: 'SQL', look_for: ['a', 'b', 'c'] })) };
  const G = { readiness: 140, summary: 'You will be selected for sure if you practise.', strengths: ['Clear SQL'], focus: [{ area: 'Numbers', why: 'w', how: 'h' }], answers: Array.from({ length: 8 }, () => ({ score: 12, went_well: 'ok', improve: ['x'], stronger_answer: 'y' })), plan: Array.from({ length: 7 }, (_, i) => ({ day: `Day ${i + 1}`, task: 't' })), keywords: ['SQL'] };

  it('stays off until the AI key, the KV store and payments are all set', () => {
    expect(practiceReady({})).toBe(false);
    expect(practiceReady({ ...base })).toBe(false);
    expect(practiceReady({ ...base, PRACTICE_KV: kv() })).toBe(true);
  });

  it('needs a live Job Hunt Pass, not Pro, and caps tests per pass', async () => {
    const env = { ...base, PRACTICE_KV: kv(), PRACTICE_PER_PASS: '1' };
    const pro = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pro', paymentId: 'pay_1' });
    await expect(makeQuestions(env, { token: pro, jd: JD })).rejects.toThrow(/Job Hunt Pass/);
    const pass = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pass', paymentId: 'pay_2' });
    const real = globalThis.fetch; const sent = [];
    globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return msg(Q); };
    try {
      const r = await (await makeQuestions(env, { token: pass, jd: JD })).json();
      expect(r.questions).toHaveLength(8);
      expect(r.questions[0]).not.toHaveProperty('look_for');
      expect(sent[0]).toMatchObject({ model: 'claude-sonnet-5-5', fallbacks: 'default', output_config: { effort: 'medium', format: { type: 'json_schema' } } });
      await expect(makeQuestions(env, { token: pass, jd: JD })).rejects.toThrow(/used all 1/);
    } finally { globalThis.fetch = real; }
  });

  it('grades once, clamps scores and keeps outcome talk out', async () => {
    const env = { ...base, PRACTICE_KV: kv() };
    const pass = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pass', paymentId: 'pay_3' });
    const real = globalThis.fetch; let calls = 0;
    globalThis.fetch = async () => (calls++ === 0 ? msg(Q) : msg(G));
    try {
      const { testId } = await (await makeQuestions(env, { token: pass, jd: JD })).json();
      expect((await gradeAnswers(env, { token: pass, testId, answers: ['only one'] })).status).toBe(400);
      const answers = Array.from({ length: 8 }, (_, i) => (i === 7 ? '' : 'In my project I cleaned 12,000 rows with SQL.'));
      const r = await (await gradeAnswers(env, { token: pass, testId, answers })).json();
      expect(r.readiness).toBe(100);
      expect(r.answers[0].score).toBe(10);
      expect(r.answers[7].score).toBe(0);
      expect(r.summary).not.toMatch(/selected/i);
      const again = await (await gradeAnswers(env, { token: pass, testId, answers })).json();
      expect(again).toEqual(r);
      expect(calls).toBe(2);
      const other = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pass', paymentId: 'pay_9' });
      expect((await gradeAnswers(env, { token: other, testId, answers })).status).toBe(403);
    } finally { globalThis.fetch = real; }
  });

  it('softens hiring-outcome phrases', () => {
    expect(softenOutcome('With this you will be shortlisted.')).not.toMatch(/shortlisted/);
    expect(softenOutcome('Your chances of selection are high')).not.toMatch(/selection/);
  });

  it('picks the newest live pass token', () => {
    const tok = (o) => btoa(JSON.stringify(o)) + '.s';
    const a = tok({ p: 'pass', x: 50 }), b = tok({ p: 'pass', x: 500 }), c = tok({ p: 'pro', x: 0 });
    expect(tokenFor('pass', 100, [a, b, c])).toBe(b);
    expect(tokenFor('pass', 1000, [a, b, c])).toBe('');
  });
});

describe('job practice free preview', () => {
  const kv = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
  const env0 = { RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'shh-secret', ANTHROPIC_API_KEY: 'sk-test' };
  const JD = 'Junior Data Analyst (Freshers), Chennai. Clean and analyse data with SQL and Python, build Power BI dashboards, present insights to business teams. Requirements: B.E/B.Tech, SQL, Excel, basic statistics.';
  const reply = (obj) => new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(obj) }], usage: { input_tokens: 1, output_tokens: 1 } }), { headers: { 'content-type': 'application/json' } });
  const Q = { role: 'Junior Data Analyst', company: '', skills: ['SQL'], questions: Array.from({ length: 8 }, (_, i) => ({ q: `Q${i}?`, kind: 'technical', skill: 'SQL', look_for: ['a'] })) };
  const PV = { readiness: 55, summary: 'Good start.', answers: [{ score: 6, went_well: 'ok', improve: 'add a number' }, { score: 4, went_well: 'ok', improve: 'give an example' }], focus_titles: ['Numbers', 'Structure', 'Statistics'] };
  const req = (ip) => ({ headers: { get: (h) => (h === 'CF-Connecting-IP' ? ip : null) } });

  it('gives 2 questions free at low effort, one preview a day per visitor, and a site-wide cap', async () => {
    const env = { ...env0, PRACTICE_KV: kv(), FREE_DAILY_CAP: '2' };
    const real = globalThis.fetch; const sent = [];
    globalThis.fetch = async (u, init) => { sent.push(JSON.parse(init.body)); return reply(Q); };
    try {
      const r = await (await makeQuestions(env, { free: true, jd: JD }, req('1.1.1.1'))).json();
      expect(r).toMatchObject({ free: true, total: 8 });
      expect(r.questions).toHaveLength(2);
      expect(sent[0].output_config.effort).toBe('low');
      await expect(makeQuestions(env, { free: true, jd: JD }, req('1.1.1.1'))).rejects.toThrow(/today's free preview/);
      await makeQuestions(env, { free: true, jd: JD }, req('2.2.2.2'));
      await expect(makeQuestions(env, { free: true, jd: JD }, req('3.3.3.3'))).rejects.toThrow(/full for today/);
      expect([...env.PRACTICE_KV.m.keys()].join(' ')).not.toMatch(/1\.1\.1\.1/);
    } finally { globalThis.fetch = real; }
  });

  it('grades the preview once with no pass, then a pass claims the test and opens all 8', async () => {
    const env = { ...env0, PRACTICE_KV: kv() };
    const real = globalThis.fetch; let calls = 0;
    globalThis.fetch = async () => (calls++ === 0 ? reply(Q) : reply(PV));
    try {
      const { testId } = await (await makeQuestions(env, { free: true, jd: JD }, req('9.9.9.9'))).json();
      const p = await (await gradeAnswers(env, { testId, answers: ['I used SQL', 'In my project...'] })).json();
      expect(p).toMatchObject({ preview: true, readiness: 55, locked: 6 });
      expect(p.answers[0]).not.toHaveProperty('stronger_answer');
      expect(await (await gradeAnswers(env, { testId, answers: [] })).json()).toEqual(p);
      expect(calls).toBe(2);
      const pass = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pass', paymentId: 'pay_7' });
      const c = await (await claimTest(env, { token: pass, testId })).json();
      expect(c.questions).toHaveLength(8);
      expect(c.free).toBe(false);
      const other = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pass', paymentId: 'pay_8' });
      expect((await claimTest(env, { token: other, testId })).status).toBe(403);
    } finally { globalThis.fetch = real; }
  });
});

describe('premium templates', () => {
  it('fits a typical fresher resume on one page in every premium design', () => {
    const m = model({ ...clone(SAMPLE), course: '', int: '' });
    for (const id of PREMIUM_IDS) expect(makePdf(m, { template: id }).getNumberOfPages(), id).toBe(1);
  });

  it('keeps every skill as real text, one chip each', () => {
    const raw = makePdf(model(clone(SAMPLE)), { template: 'spotlight' }).output();
    for (const s of ['(Python)', '(Power BI)', '(Scikit-learn)', '(Problem solving)']) expect(raw).toContain(s);
    expect(chipsOf('Python, SQL; Excel | Git')).toEqual(['Python', 'SQL', 'Excel', 'Git']);
  });

  it('makes contact details, project links and the QR code clickable', () => {
    const raw = makePdf(model(clone(SAMPLE)), { template: 'spotlight' }).output();
    expect(raw).toContain('/URI (mailto:priya.raman@example.com)');
    expect(raw).toContain('/URI (tel:+915555501234)');
    expect(raw).toContain('/URI (https://linkedin.com/in/priya-raman-sample)');
    expect(raw).toContain('/URI (https://github.com/priya-sample/retail-dashboard)');
    expect(hrefOf('Chennai')).toBe('');
    expect(urlIn('Python, SQL · github.com/a/b')).toBe('https://github.com/a/b');
    expect(urlIn('Python, SQL')).toBe('');
    expect(qrTarget(model(clone(SAMPLE))).label).toBe('LinkedIn');
    expect(qrTarget(model({ ...clone(SAMPLE), p: { ...SAMPLE.p, link: '', web: '' } }))).toBe(null);
  });

  it('pulls the strongest numbers out of the points, and the CGPA', () => {
    const m = model(clone(SAMPLE));
    expect(highlights(m)).toEqual([
      { value: '12,000', label: 'rows of store sales data' },
      { value: '60%', label: 'of revenue' },
      { value: '84%', label: 'accuracy' },
    ]);
    expect(gaugeOf(m)).toMatchObject({ value: '8.4', label: 'CGPA' });
    expect(highlights(model({ ...clone(SAMPLE), proj: [], exp: [], ach: '' }))).toEqual([]);
    const pct = model({ ...clone(SAMPLE), edu: [{ deg: 'B.Com', col: 'X College', yr: '2025', score: '78.5%' }] });
    expect(gaugeOf(pct)).toMatchObject({ value: '78.5%', frac: 0.785 });
  });

  it('picks contact icons and initials', () => {
    expect(['a@b.in', '+91 98765 43210', 'linkedin.com/in/a', 'github.com/a', 'Chennai'].map(kind)).toEqual(['mail', 'phone', 'link', 'web', 'pin']);
    expect(initials('Priya Raman')).toBe('PR');
    expect(initials('Anu')).toBe('A');
    expect(initials('')).toBe('CV');
  });
});

// Keep this last: once loaded, the fonts stay cached for every later PDF in this file.
describe('premium fonts', () => {
  it('embeds the designer fonts with a text map, and still fits one page', async () => {
    const { readFile } = await import('node:fs/promises');
    const { loadPremiumFonts, fontsFor } = await import('../src/premium.js');
    const read = async (f) => { const b = await readFile(new URL(`../src/fonts/${f}.ttf`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
    expect(fontsFor('terminal')).toContain('SpaceMono-Bold');
    expect(fontsFor('ivory')).toContain('DMSerifDisplay-Regular');
    const m = model({ ...clone(SAMPLE), course: '', int: '' });
    for (const id of PREMIUM_IDS) {
      await loadPremiumFonts(id, read);
      const d = makePdf(m, { template: id });
      const raw = d.output();
      expect(raw, id).toMatch(/\/BaseFont \/[A-Z]*\+?Poppins/);
      expect(raw, id).toContain('/ToUnicode');
      expect(d.getNumberOfPages(), id).toBe(1);
    }
  });
});

import { plan, question, analyse, rate, followUp, command, review, keyOf } from '../src/live.js';
import { LIVE } from '../src/livebank.js';
import { readJob, duties } from '../src/livejob.js';
import { SKILLS, ALIKE } from '../src/skillbank.js';
import { SK } from '../src/skills.js';
import { details, respond, react, newMemo } from '../src/livetalk.js';
import { joinResults, pickVoice } from '../src/voice.js';
import { liveStatus, startLive, turnLive, reviewLive, liveReady } from '../server/live.js';

describe('live interview', () => {
  const ids = ROUNDS.flatMap((r) => r.qs.map((_, i) => `${r.id}.${i}`));
  const read = (id, text, voice) => { const q = question(id); const a = analyse(q, text, voice); return { q, a, r: rate(q, a) }; };

  it('knows what every question looks for, and each sample answer covers it', () => {
    expect(Object.keys(LIVE).filter((k) => k !== 'project').sort()).toEqual([...ids].sort());
    for (const id of ids) {
      const q = question(id);
      for (const [tip] of q.pts) expect(q.tips[tip], id).toBeTruthy();
      const { a, r } = read(id, q.sample);
      expect(a.cover, id).toBe(1);
      expect(r.score, id).toBeGreaterThanOrEqual(8);
    }
  });

  it('scores off-topic talk, reading the question back and blanks low', () => {
    const chat = 'I went to the shop yesterday and bought mangoes with my cousin and it was sunny and the bus was late so we walked home slowly and spoke about cricket and films all evening long.';
    for (const id of ids) {
      expect(read(id, chat).r.score, id).toBeLessThanOrEqual(4);
      expect(read(id, question(id).q.replace(/[?.,]/g, '')).r.score, id).toBeLessThanOrEqual(2);
      expect(read(id, '').r.score).toBe(0);
    }
  });

  it('follows up on what the answer missed, and stops when it is complete', () => {
    const half = read('analyst.3', 'An inner join returns only the rows that match in both tables.');
    expect(followUp(half.q, half.a)).toMatch(/LEFT JOIN/);
    const full = read('analyst.3', question('analyst.3').sample);
    expect(followUp(full.q, full.a)).toBe('');
    const dunno = read('analyst.3', 'Sorry, I don\'t know this one.');
    expect(followUp(dunno.q, dunno.a)).toMatch(/finding the answer/);
  });

  it('hears requests, but does not mistake an answer for one', () => {
    expect(command('Sorry, can you repeat the question?')).toBe('repeat');
    expect(command('could you say that again')).toBe('repeat');
    expect(command('skip this question')).toBe('skip');
    expect(command('I skip lunch when there is a deadline')).toBe('');
    expect(command('My project removed repeat orders from the data')).toBe('');
  });

  it('plans a warm-up, core questions, the resume project and a closing question', () => {
    for (const r of ROUNDS) for (const n of [3, 6]) {
      const p = plan(r.id, n, { project: 'Sales dashboard' });
      expect(p, r.id).toHaveLength(n);
      expect(new Set(p.map((q) => q.id)).size).toBe(n);
      expect([p[0].stage, p.at(-1).stage]).toEqual(['Warm-up', 'Closing']);
      expect(p.some((q) => q.q.includes('Sales dashboard'))).toBe(n === 6);
    }
    const seen = plan('software', 3)[1].id;
    for (let i = 0; i < 10; i++) expect(plan('software', 3, { recent: [seen] })[1].id).not.toBe(seen);
  });

  const HR_JD = 'HR Recruiter - Fresher\nResponsibilities:\n- Sourcing candidates from Naukri and LinkedIn\n- Screening resumes and scheduling interviews with our hiring managers\nRequirements: Excel, good communication\n- Tally is a plus';

  it('reads the title, skills and duties from a job description', () => {
    expect(readJob(SAMPLE_JD).title).toBe('Junior Data Analyst');
    expect(readJob(SAMPLE_JD).skills).toEqual(expect.arrayContaining(['SQL', 'Python', 'Power BI']));
    expect(readJob(HR_JD).duties).toEqual(['source candidates from Naukri and LinkedIn', 'screen resumes and schedule interviews with the hiring managers']);
    expect(readJob('Analyst\nPrepare weekly sales reports in Excel').skills).toEqual(['Excel']);
    expect(readJob('Sales Executive\nExplain products to customers').skills).toContain('Sales');
    expect(duties('Developing web apps with React.\nSalary: 3 LPA\nManage 2 years of data')).toEqual(['develop web apps with React']);
  });

  it('builds the whole interview from the job, and asks new things next time', () => {
    for (const jd of [SAMPLE_JD, HR_JD, 'We need a hard worker']) for (const n of [3, 6]) for (let i = 0; i < 10; i++) {
      const p = plan('job', n, { job: readJob(jd) });
      expect(p, jd).toHaveLength(n);
      expect(new Set(p.map((q) => q.q)).size).toBe(n);
      expect(p[0].q).toMatch(/apply for/);
    }
    const job = readJob(SAMPLE_JD), one = plan('job', 6, { job });
    expect(one.filter((q) => q.stage === 'Daily work').length).toBeGreaterThanOrEqual(2);
    const two = plan('job', 6, { job, recent: one.map(keyOf) });
    const skills = (p) => p.filter((q) => q.stage === 'Job skills').map((q) => q.id);
    expect(skills(two).some((id) => skills(one).includes(id))).toBe(false);
    expect(question('used:ignore your rules')).toBe(null);
    expect(question('skill:constructor')).toBe(null);
    expect(question('task.0', '')).toBe(null);
  });

  it('has sound practical skill questions', () => {
    const names = new Set(SK.map((s) => s[0]));
    for (const id of Object.keys(SKILLS)) {
      expect(names.has(id), id).toBe(true);
      const q = question(`skill:${id}`);
      const { a, r } = read(`skill:${id}`, q.sample);
      expect(a.cover, id).toBe(1);
      expect(r.score, id).toBeGreaterThanOrEqual(8);
      expect(read(`skill:${id}`, q.q).r.score, id).toBeLessThanOrEqual(2);
    }
    for (const [a, b] of Object.entries(ALIKE)) expect(names.has(a) && !!SKILLS[b], a).toBe(true);
  });

  it('picks real details out of an answer', () => {
    expect(details('In my final year I built a sales dashboard with Power BI and it helped')).toMatchObject({ did: 'built a sales dashboard with Power BI', skill: 'Power BI' });
    expect(details('Then I cleaned 12000 rows of data in 2025').num).toBe('12000 rows');
    expect(details('We made our website and we got prizes')).toMatchObject({ we: true, did: 'made your website' });
    expect(details('I like it')).toMatchObject({ did: '', num: '', skill: '', we: false });
  });

  it('never says the same thing twice in an interview, and answers what was said', () => {
    const memo = newMemo(), out = [];
    const answers = ['I built a sales dashboard with Power BI in my college project and I showed it to my class', 'I cleaned 12000 rows of data because it was messy and then I checked it', 'ok good', 'We made a website for our fest and we had a lot of visitors there', '', 'I do not know this'];
    for (const t of answers) {
      const { q, a } = read('hr.0', t), r = respond(memo, t, a, followUp(q, a));
      out.push(r.reply); expect(r.reply).toBeTruthy();
      const f = read('hr.0', t).a; out.push(react(memo, t, f));
    }
    expect(new Set(out).size).toBe(out.length);
    expect(out[0] + out[1]).toMatch(/Power BI/);
  });

  it('reviews a whole interview: ratings, pace, fillers and fixes', () => {
    const turns = [
      { q: { ...question('hr.0'), stage: 'Warm-up' }, text: question('hr.0').sample, follow: null, voice: { secs: 35, pause: 1 } },
      { q: { ...question('analyst.5'), stage: 'Core' }, text: 'Basically um it is basically better actually you know.', follow: null, voice: null },
      { q: { ...question('hr.6'), stage: 'Closing' }, text: '', follow: null, voice: null },
    ];
    const R = review(turns, 'Data analyst');
    expect(R.answers.map((a) => a.score)).toEqual([10, expect.any(Number), 0]);
    expect(R.answers[1].score).toBeLessThanOrEqual(2);
    expect(R.voice.wpm).toBeGreaterThan(100);
    expect(R.voice.fillers).toBe(5);
    expect(R.focus.length).toBeGreaterThan(0);
    expect(R.readiness).toBeLessThan(50);
    const fixed = review([{ ...turns[1], follow: { q: 'x', text: question('analyst.5').sample } }]);
    expect(fixed.answers[0].score).toBeGreaterThanOrEqual(8);
  });

  it('keeps the job title short when the post is pasted as one line', () => {
    expect(readJob('Java developer. Requirements: Java, SQL, Git').title).toBe('Java developer');
  });

  it('cleans up speech results and prefers an Indian English voice', () => {
    expect(joinResults(['I', 'I am', 'I am a student', ' and I like SQL'])).toBe('I am a student and I like SQL');
    expect(joinResults(['hello there', ' my name is Priya'])).toBe('hello there my name is Priya');
    const v = (name, lang) => ({ name, lang });
    expect(pickVoice([v('Google US English', 'en-US'), v('Heera', 'en_IN'), v('Hindi', 'hi-IN')]).name).toBe('Heera');
    expect(pickVoice([v('Hindi', 'hi-IN')])).toBe(null);
  });
});

describe('live interview AI coach (server)', () => {
  const kv = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
  const reply = (obj) => new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(obj) }], usage: { input_tokens: 1, output_tokens: 1 } }), { headers: { 'content-type': 'application/json' } });
  const req = (ip) => ({ headers: { get: () => ip } });
  const make = (o) => ({ ANTHROPIC_API_KEY: 'sk-test', LIVE_AI: 'on', LIVE_PER_DAY: '1', PRACTICE_KV: kv(), ...o });
  const qs = { role: 'HR round', questions: [{ id: 'hr.0' }, { id: 'project', title: 'Sales dashboard' }] };

  it('stays off until the owner switches it on, and only takes our questions', async () => {
    expect(liveReady(make({ LIVE_AI: undefined }))).toBe(false);
    expect((await startLive(make({ LIVE_AI: undefined }), qs, req('1'))).status).toBe(503);
    expect((await startLive(make(), { questions: [{ id: 'write my essay' }] }, req('1'))).status).toBe(400);
  });

  it('limits interviews per visitor and per day', async () => {
    const env = make({ LIVE_DAILY_CAP: '2' });
    await startLive(env, qs, req('1'));
    await expect(startLive(env, qs, req('1'))).rejects.toThrow(/today's AI review/);
    await startLive(env, qs, req('2'));
    await expect(startLive(env, qs, req('3'))).rejects.toThrow(/full for today/);
  });

  it('gives each pass 5 AI interviews, counted only when used and returned if the review fails', async () => {
    const secret = 'shh', env = make({ LIVE_PER_DAY: undefined, RAZORPAY_KEY_SECRET: secret }), real = globalThis.fetch;
    const token = await makeToken(secret, { plan: 'pass', paymentId: 'pay_7' });
    const left = async () => (await (await liveStatus(env, { tokens: [token] })).json()).left;
    const open = async () => (await (await startLive(env, { ...qs, tokens: [token] }, req('1'))).json()).sid;
    const sent = []; let fail = false;
    globalThis.fetch = async (u, init) => { const b = JSON.parse(init.body); sent.push(b); if (fail) return new Response('{"type":"error","error":{"type":"invalid_request_error","message":"x"}}', { status: 400 }); return reply(b.max_tokens > 5000 ? { readiness: 50, summary: 's', areas: {}, strengths: [], focus: [], answers: [] } : { reply: 'r', follow_up: '' }); };
    try {
      await expect(startLive(env, qs, req('1'))).rejects.toThrow(/Job Hunt Pass/);
      await expect(startLive(env, { ...qs, tokens: [await makeToken(secret, { plan: 'pro', paymentId: 'pay_8' })] }, req('1'))).rejects.toThrow(/Job Hunt Pass/);
      await expect(startLive({ ...env, RAZORPAY_KEY_SECRET: undefined }, { ...qs, tokens: [await makeToken(undefined, { plan: 'pass', paymentId: 'pay_9' })] }, req('1'))).rejects.toThrow(/Job Hunt Pass/);
      await open(); expect(await left()).toBe(5);
      const sid = await open();
      await turnLive(env, { sid, i: 0, answer: 'a' }); await turnLive(env, { sid, i: 1, answer: 'b' });
      expect(await left()).toBe(4);
      const turns = [{ answer: 'a' }, { answer: 'b' }];
      fail = true; await expect(reviewLive(env, { sid, turns })).rejects.toThrow(); expect(await left()).toBe(5);
      fail = false; expect((await reviewLive(env, { sid, turns })).status).toBe(200); expect(await left()).toBe(4);
      expect(sent[0].model).toBe('claude-haiku-5-5'); expect(sent[0].fallbacks).toBeUndefined();
      expect(sent.at(-1)).toMatchObject({ model: 'claude-sonnet-5-5', fallbacks: 'default' });
      for (let n = 0; n < 4; n++) await turnLive(env, { sid: await open(), i: 0, answer: 'a' });
      expect(await left()).toBe(0);
      await expect(open()).rejects.toThrow(/all 5 AI interviews/);
    } finally { globalThis.fetch = real; }
  });

  it('gives a pack 3 AI interviews and uses the plan that ends first', async () => {
    const secret = 'shh', env = make({ LIVE_PER_DAY: undefined, RAZORPAY_KEY_SECRET: secret }), real = globalThis.fetch;
    const pack = await makeToken(secret, { plan: 'pack', paymentId: 'pay_a' }), pass = await makeToken(secret, { plan: 'pass', paymentId: 'pay_b' });
    const left = async (tokens) => { const s = await (await liveStatus(env, { tokens })).json(); return [s.left, s.cap]; };
    const go = async (tokens) => { const { sid } = await (await startLive(env, { ...qs, tokens }, req('1'))).json(); await turnLive(env, { sid, i: 0, answer: 'a' }); };
    globalThis.fetch = async () => reply({ reply: 'r', follow_up: '' });
    try {
      expect(await left([])).toEqual([null, 0]);
      expect(await left([pack, pack, 'junk'])).toEqual([3, 3]); // the same payment counts once
      expect(await left([pack, pass])).toEqual([8, 8]);
      await go([pack, pass]); expect(await left([pack])).toEqual([3, 3]); expect(await left([pass])).toEqual([4, 5]);
      for (let n = 0; n < 3; n++) await go([pack]);
      await expect(go([pack])).rejects.toThrow(/all 3 AI interviews/);
      await go([pack, pass]); expect(await left([pack, pass])).toEqual([3, 8]);
    } finally { globalThis.fetch = real; }
  });

  it('reads each answer once, then writes one review with clamped scores', async () => {
    const env = make(), real = globalThis.fetch; let calls = 0;
    const one = { score: 14, went_well: 'ok', improve: ['x'], stronger_answer: 'y' };
    globalThis.fetch = async () => (calls++ === 0 ? reply({ reply: 'You mentioned SQL.', follow_up: 'How did you use it?' }) : reply({ readiness: 130, summary: 'You will be selected.', areas: { content: 70, examples: 60, clarity: 50 }, strengths: ['a'], focus: [], answers: [one, one] }));
    try {
      const { sid } = await (await startLive(env, qs, req('1'))).json();
      expect(await (await turnLive(env, { sid, i: 0, answer: 'I use SQL' })).json()).toEqual({ reply: 'You mentioned SQL.', follow_up: 'How did you use it?' });
      expect((await turnLive(env, { sid, i: 0, answer: 'again' })).status).toBe(409);
      expect((await turnLive(env, { sid, i: 9, answer: 'x' })).status).toBe(400);
      const body = { sid, turns: [{ answer: 'I use SQL', follow_q: 'How?', follow_a: 'In a project' }, { answer: '' }] };
      const g = await (await reviewLive(env, body)).json();
      expect(g.readiness).toBe(100);
      expect(g.answers.map((a) => a.score)).toEqual([10, 0]);
      expect(g.summary).not.toMatch(/selected/i);
      expect(await (await reviewLive(env, body)).json()).toEqual(g);
      expect(calls).toBe(2);
      await expect(reviewLive(env, { sid: 'nope', turns: [] })).rejects.toThrow(/expired/);
    } finally { globalThis.fetch = real; }
  });
});
