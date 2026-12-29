import { TOPICS } from './questions.js';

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
