/**
 * Optional AI coach for the live interview (/interview/). The interview works fully in the
 * browser without it. With it on, Claude reads each answer, asks the follow-up and writes the review.
 *
 * Off unless the site owner sets LIVE_AI=on, because every interview costs API credit. Also needs
 * ANTHROPIC_API_KEY and PRACTICE_KV (see server/practice.js). It comes with the Job Hunt Pass. Optional:
 *   LIVE_PER_PASS    AI interviews on each pass, default 5
 *   LIVE_MODEL       model for the quick replies during the interview, default claude-haiku-5-5.
 *                    The final review uses ANTHROPIC_MODEL, like job practice.
 *   LIVE_PER_DAY     free AI interviews per visitor (by hashed IP) per day without a pass, default 0
 *   LIVE_DAILY_CAP   free AI interviews for the whole site per day, default 30
 * Questions are looked up here by id, so nobody can use these endpoints for other prompts.
 */
import { ask, Coach, clamp, clip, countVisit, id, softenOutcome, json } from './practice.js';
import { readToken } from './pay.js';
import { question } from '../src/live.js';

const MAX_Q = 6, ANSWER = 3000, TTL = { expirationTtl: 7200 };
export const liveReady = (env) => env.LIVE_AI === 'on' && !!(env.ANTHROPIC_API_KEY && env.PRACTICE_KV);

export const livePerPass = (env) => Math.max(1, Number(env.LIVE_PER_PASS) || 5);
const TURN_MODEL = 'claude-haiku-5-5'; // quick and cheap: two short sentences per answer
const freeOn = (env) => Number(env.LIVE_PER_DAY ?? 0) > 0;

const usesKey = (pay) => `liveuses:${pay}`;
const usedOn = async (env, pay) => Number(await env.PRACTICE_KV.get(usesKey(pay))) || 0;
const setUsed = (env, pay, n) => env.PRACTICE_KV.put(usesKey(pay), String(Math.max(0, n)), { expirationTtl: 40 * 86400 });
const noneLeft = (cap) => new Coach(`You've used all ${cap} AI interviews on this pass.`, 429);
/** The payment ID of a live Job Hunt Pass, or null. */
async function passOf(env, token) {
  if (!env.RAZORPAY_KEY_SECRET || !token) return null;
  const t = await readToken(env.RAZORPAY_KEY_SECRET, token).catch(() => null);
  return t?.p === 'pass' ? t.i : null;
}
/** Count this interview against its pass, once, when Claude is first needed. An unanswered one is never counted. */
async function charge(env, S) {
  if (!S.pay || S.counted) return;
  const used = await usedOn(env, S.pay), cap = livePerPass(env);
  if (used >= cap) throw noneLeft(cap);
  await setUsed(env, S.pay, used + 1);
  S.counted = true;
}

/** What the page needs to know: is the coach on, and can this visitor use it. */
export async function liveStatus(env, body) {
  if (!liveReady(env)) return json({ ai: false });
  const pay = await passOf(env, body.token), cap = livePerPass(env);
  return json({ ai: true, free: freeOn(env), cap, left: pay ? Math.max(0, cap - await usedOn(env, pay)) : null });
}

const text = (v, n) => clip(v, n).trim();
async function session(env, body) {
  if (!liveReady(env)) throw new Coach('The AI coach is not switched on.', 503);
  const key = `live:${text(body.sid, 40)}`;
  const raw = await env.PRACTICE_KV.get(key);
  if (!raw) throw new Coach('This interview has expired. Start a new one.', 404);
  return { key, S: JSON.parse(raw) };
}

/** Start an AI interview: checks the daily limits and remembers which questions will be asked. */
export async function startLive(env, body, request) {
  if (!liveReady(env)) return json({ error: 'The AI coach is not switched on.' }, 503);
  const qs = (Array.isArray(body.questions) ? body.questions : []).slice(0, MAX_Q).map((q) => ({ id: text(q?.id, 60), title: text(q?.title, 140) }));
  if (!qs.length || !qs.every((q) => question(q.id, q.title))) return json({ error: 'Those questions aren\'t from CareerKolam.' }, 400);
  const pay = await passOf(env, body.token);
  if (pay) {
    const cap = livePerPass(env);
    if (await usedOn(env, pay) >= cap) throw noneLeft(cap);
  } else if (!freeOn(env)) throw new Coach('The AI coach comes with the Job Hunt Pass. Your pass is missing or has ended.', 402);
  else await countVisit(env, request, 'liveai', Number(env.LIVE_PER_DAY), Number(env.LIVE_DAILY_CAP || 30), 'You\'ve used today\'s AI review.', 'AI reviews are full for today.');
  const sid = id();
  await env.PRACTICE_KV.put(`live:${sid}`, JSON.stringify({ role: text(body.role, 60), qs, pay, asked: [], result: null }), TTL);
  return json({ sid });
}

const TURN = {
  type: 'object', additionalProperties: false, required: ['reply', 'follow_up'],
  properties: {
    reply: { type: 'string', description: 'What you say out loud right after the answer: one short, natural sentence that picks up something specific they said. No scoring or advice.' },
    follow_up: { type: 'string', description: 'One short follow-up question about the weakest or vaguest part of this answer, or an empty string if the answer is already complete' },
  },
};
/** After each main answer: a short spoken reaction and, when useful, one follow-up question. */
export async function turnLive(env, body) {
  const { key, S } = await session(env, body);
  const i = Math.trunc(Number(body.i)), ref = S.qs[i], answer = text(body.answer, ANSWER);
  if (!ref || !answer) return json({ error: 'Nothing to read yet.' }, 400);
  if (S.asked.includes(i)) return json({ error: 'This answer was already read.' }, 409);
  await charge(env, S);
  S.asked.push(i);
  await env.PRACTICE_KV.put(key, JSON.stringify(S), TTL);
  const q = question(ref.id, ref.title);
  const out = await ask(env, `You are the interviewer in a live spoken practice interview${S.role ? ` (${S.role})` : ''} with a fresher. They just answered out loud. The text comes from speech recognition, so ignore spelling, punctuation and misheard words.
Your words will be read aloud: plain sentences, no lists or symbols, under 25 words each. If something they said is technically wrong, ask about it without giving the answer away.${S.said?.length ? `\nYou already said these, so don't start or word it the same way: ${S.said.map((x) => `"${x}"`).join(' ')}` : ''}

<question>${q.q}</question>
A strong answer covers: ${q.tips.join('; ')}
<answer>
${answer}
</answer>`, TURN, 1500, { free: true, use: env.LIVE_MODEL || TURN_MODEL, net: { timeout: 8000, maxRetries: 0 } });
  S.said = [...(S.said || []), clip(out.reply, 240)];
  await env.PRACTICE_KV.put(key, JSON.stringify(S), TTL);
  return json({ reply: softenOutcome(clip(out.reply, 240)), follow_up: softenOutcome(clip(out.follow_up, 240)) });
}

const pct = { type: 'integer', description: '0 to 100' };
const REVIEW = {
  type: 'object', additionalProperties: false, required: ['readiness', 'summary', 'areas', 'strengths', 'focus', 'answers'],
  properties: {
    readiness: { type: 'integer', description: '0 to 100: how ready these answers show them to be today' },
    summary: { type: 'string', description: 'Two spoken-style sentences: where they stand and the one change that would help most' },
    areas: { type: 'object', additionalProperties: false, required: ['content', 'examples', 'clarity'], properties: { content: pct, examples: pct, clarity: pct } },
    strengths: { type: 'array', items: { type: 'string' }, description: '1 to 3 specific things they did well' },
    focus: { type: 'array', description: 'The 3 things to work on next, most important first', items: { type: 'object', additionalProperties: false, required: ['area', 'why', 'how'], properties: { area: { type: 'string' }, why: { type: 'string' }, how: { type: 'string', description: 'Something they can do this week' } } } },
    answers: {
      type: 'array', description: 'One entry per question, same order',
      items: {
        type: 'object', additionalProperties: false, required: ['score', 'went_well', 'improve', 'stronger_answer'],
        properties: {
          score: { type: 'integer', description: '0 to 10' }, went_well: { type: 'string' },
          improve: { type: 'array', items: { type: 'string' }, description: '1 to 3 concrete fixes, one sentence each. Correct any wrong fact here.' },
          stronger_answer: { type: 'string', description: 'A spoken answer of 60 to 120 words in first person, built on what they said, with ___ for details only they know' },
        },
      },
    },
  },
};
/** The review at the end. Written once per interview, then served from the store. */
export async function reviewLive(env, body) {
  const { key, S } = await session(env, body);
  if (S.result) return json(S.result);
  const turns = S.qs.map((ref, i) => {
    const t = (Array.isArray(body.turns) ? body.turns : [])[i] || {};
    return { q: question(ref.id, ref.title), answer: text(t.answer, ANSWER), fq: text(t.follow_q, 240), fa: text(t.follow_a, ANSWER) };
  });
  if (!turns.some((t) => t.answer)) return json({ error: 'There were no answers to review.' }, 400);
  if (S.tries >= 2) return json({ error: 'The AI review isn\'t available for this interview.' }, 429);
  await charge(env, S);
  S.tries = (S.tries || 0) + 1;
  await env.PRACTICE_KV.put(key, JSON.stringify(S), TTL);
  let g;
  try { g = await ask(env, `Review this spoken practice interview${S.role ? ` (${S.role})` : ''} with a fresher.
The answers come from speech recognition: never mark down spelling, punctuation, or a word that was clearly misheard.
Score each answer from 0 to 10 at fresher level: 0 to 3 mostly missing or wrong, 4 to 6 a fair start, 7 to 8 solid, 9 to 10 excellent. A blank answer scores 0. Judge the follow-up answer together with the main one. Check technical facts carefully. Be encouraging and honest.

${turns.map((t, i) => `<question n="${i + 1}">
${t.q.q}
A strong answer covers: ${t.q.tips.join('; ')}
<answer>
${t.answer || '(left blank)'}
</answer>${t.fa ? `\n<follow_up_question>${t.fq}</follow_up_question>\n<follow_up_answer>\n${t.fa}\n</follow_up_answer>` : ''}
</question>`).join('\n\n')}`, REVIEW, 12000); } catch (e) {
    // No review, no charge: give the interview back to their pass.
    if (S.counted) { await setUsed(env, S.pay, await usedOn(env, S.pay) - 1); S.counted = false; await env.PRACTICE_KV.put(key, JSON.stringify(S), TTL); }
    throw e;
  }
  const say = (s, n) => softenOutcome(clip(s, n));
  const result = {
    readiness: clamp(g.readiness, 0, 100), summary: say(g.summary, 500),
    areas: { content: clamp(g.areas?.content, 0, 100), examples: clamp(g.areas?.examples, 0, 100), clarity: clamp(g.areas?.clarity, 0, 100) },
    strengths: (g.strengths || []).slice(0, 3).map((x) => say(x, 240)),
    focus: (g.focus || []).slice(0, 3).map((f) => ({ area: say(f.area, 80), why: say(f.why, 300), how: say(f.how, 400) })),
    answers: turns.map((t, i) => {
      const a = (g.answers || [])[i] || {};
      return { score: t.answer ? clamp(a.score, 0, 10) : 0, went_well: say(a.went_well, 400), improve: (a.improve || []).slice(0, 3).map((x) => say(x, 300)), stronger_answer: say(a.stronger_answer, 1200) };
    }),
  };
  S.result = result;
  await env.PRACTICE_KV.put(key, JSON.stringify(S), TTL);
  return json(result);
}
