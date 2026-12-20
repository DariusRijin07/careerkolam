import { TOPICS, ROUNDS } from './questions.js';

/** Fisher-Yates shuffle with an injectable random source, so tests can be repeatable. */
export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * Make a practice test: n questions from one topic (or 'mix' for all topics),
 * with options shuffled. Each question keeps the index of its correct option in `a`.
 */
export function makeTest(topic, n = 10, rnd = Math.random) {
  const pool = topic === 'mix' ? TOPICS.flatMap((t) => t.qs.map((q) => ({ ...q, topic: t.id }))) : (TOPICS.find((t) => t.id === topic)?.qs || []).map((q) => ({ ...q, topic }));
  return shuffle(pool, rnd).slice(0, n).map((q) => {
    const order = shuffle(q.o.map((_, i) => i), rnd);
    return { q: q.q, why: q.why, topic: q.topic, o: order.map((i) => q.o[i]), a: order.indexOf(0) };
  });
}

/** Score answers (array of chosen option indexes, or null for skipped). */
export function grade(test, picks) {
  const rows = test.map((q, i) => ({ ...q, pick: picks[i] ?? null, ok: picks[i] === q.a }));
  const right = rows.filter((r) => r.ok).length;
  return { right, total: test.length, pct: test.length ? Math.round((right / test.length) * 100) : 0, rows };
}

export const round = (id) => ROUNDS.find((r) => r.id === id);

const FILLERS = /\b(basically|actually|like i said|you know|kind of|sort of|um+|uh+)\b/gi;

/**
 * Quick checks on a spoken or typed interview answer. These are rough signs, not a grade:
 * length that fits about a minute of speaking, a concrete example, a number, few fillers.
 */
export function answerChecks(text) {
  const t = String(text || '').trim();
  const words = t ? t.split(/\s+/).length : 0;
  const fill = (t.match(FILLERS) || []).length;
  const checks = [
    [words >= 50 && words <= 220, words < 50 ? `Say a bit more: ${words} words. Aim for 60 to 200, about a minute.` : words > 220 ? `Keep it tighter: ${words} words. Aim for 60 to 200, about a minute.` : `Good length: ${words} words, about a minute.`],
    [/\b(for example|for instance|in my|when i|during|once|project|internship|at college|in college)\b/i.test(t), 'Gives a real example', 'Add a real example from a project, internship or college'],
    [/\d/.test(t), 'Has a number or result', 'Add a number: how many, how much faster, what changed'],
    [fill <= 1, 'Few filler words', `Cut filler words like "basically" and "actually" (${fill} found)`],
  ];
  return checks.map(([ok, good, bad]) => ({ ok, text: bad === undefined || ok ? good : bad }));
}
