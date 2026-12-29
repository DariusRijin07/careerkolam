/**
 * The live interviewer's brain, with no page or microphone code so it can be tested:
 * plans the interview, reads each answer, picks a follow-up and writes the review.
 * It looks for the points a strong answer makes and how it was said; it can't judge meaning
 * the way a person would, and the page says so. server/live.js adds the AI coach on top.
 */
import { ROUNDS } from './questions.js';
import { LIVE, PROJECT, SKILL } from './livebank.js';
import { SK, has } from './skills.js';
import { jobIds } from './livejob.js';
import { shuffle } from './interview.js';
import { wc } from './utils.js';

export const LENGTHS = [{ id: 'quick', name: 'Quick · 3 questions', n: 3 }, { id: 'full', name: 'Full · 6 questions', n: 6 }];

/** Look a question up by id: "hr.0", "skill:Power BI", or "project" with the project's title. */
export function question(id, title = '') {
  if (id === 'project') return { id, title, q: PROJECT.q(title || 'a project'), tips: PROJECT.tips, sample: PROJECT.sample, ...LIVE.project };
  if (String(id).startsWith('skill:')) {
    const s = String(id).slice(6);
    return SK.some((x) => x[0] === s) ? { ...SKILL, id, q: SKILL.q(s), sample: SKILL.sample(s), checks: `Have you really used ${s}, or is it only on your resume?` } : null;
  }
  const [r, i] = String(id).split('.');
  const q = ROUNDS.find((x) => x.id === r)?.qs[i];
  return q && LIVE[id] ? { id, ...q, ...LIVE[id] } : null;
}

const CLOSERS = ['hr.1', 'hr.3', 'hr.5'], HR_CLOSERS = ['hr.7', 'hr.1', 'hr.5'];
/**
 * Structure of a real fresher interview: a warm-up, the round's own questions (one about the
 * visitor's project when we know one), then a closing question. Questions asked recently go last.
 * Round "job" builds its questions from `skills`, the skills found in a pasted job description.
 */
export function plan(roundId, n, { project = '', recent = [], skills = [], rnd = Math.random } = {}) {
  const fresh = (ids) => shuffle(ids, rnd).sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b));
  const close = fresh(roundId === 'hr' ? HR_CLOSERS : CLOSERS)[0];
  const own = project && n > 3 ? [{ ...question('project', project), stage: 'Your project' }] : [];
  const room = n - 2 - own.length, warm = { ...question('hr.0'), stage: 'Warm-up' }, end = { ...question(close), stage: 'Closing' };
  if (roundId === 'job') {
    // Keep the post's order of importance, but ask what they haven't had lately first.
    const ids = jobIds(skills).sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b));
    const core = [...new Set([...ids, ...fresh(['hr.2', 'hr.4', 'hr.6']), ...CLOSERS])].filter((id) => id !== close).slice(0, room);
    return [warm, ...own, ...core.map((id) => ({ ...question(id), stage: ids.includes(id) ? 'From the job post' : 'About you' })), end];
  }
  const pool = ROUNDS.find((r) => r.id === roundId).qs.map((_, i) => `${roundId}.${i}`)
    .filter((id) => !['hr.0', 'hr.7', close].includes(id) && !(project && n > 3 && id === 'analyst.2'));
  const core = fresh(pool).slice(0, room).map((id) => ({ ...question(id), stage: roundId === 'hr' ? 'About you' : 'Core skills' }));
  return [warm, ...own, ...core, end];
}

/* ---------- reading an answer ---------- */
const FILLERS = /\b(basically|actually|literally|like i said|you know|i mean|kind of|sort of|um+|uh+|hmm+|er+m)\b/gi;
const EXAMPLE = /\b(for example|for instance|such as|suppose|in my|in our|when i|when we|during|once|projects?|internships?|at college|in college)\b/i;
const NUMBER = /\d|\b(two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|fifty|hundred|thousand|lakhs?|crores?|percent|half|doubled?)\b/i;
const ORDER = /\b(first|then|next|after that|finally|because|so that|as a result|for example|in the end|which (meant|showed|is why)|to start)\b/gi;
const DUNNO = /\b(i (don't|do not|dont) (know|remember)|no idea|not sure (about|of) (this|that|it)|i('m| am) not sure|i have no answer)\b/i;

/** A short spoken request to the interviewer rather than an answer, or ''. */
export function command(text) {
  const t = String(text).trim();
  if (wc(t) <= 12 && /\b(repeat|say)\b.*\b(question|that|it)\b.*$/i.test(t) && /\b(repeat|again)\b/i.test(t)) return 'repeat';
  if (/^(please )?(skip( (it|this|that|this question|the question))?|next question|move on|pass)( please)?\.?$/i.test(t)) return 'skip';
  return '';
}

/** Read one answer. `voice` is { secs, pause } when it was spoken, or null when typed. */
export function analyse(q, text, voice = null) {
  const t = String(text || '').trim().replace(/[’‘]/g, "'"), words = wc(t);
  // Reading the question back earns nothing, so it is taken out before looking for points.
  const flat = (s) => s.toLowerCase().replace(/[?.,!]+(?=\s|$)/g, '');
  const low = flat(t).includes(flat(q.q)) ? flat(t).replace(flat(q.q), ' ') : t.toLowerCase();
  const uniq = new Set(low.match(/[a-z0-9']+/g) || []).size;
  const pts = q.pts.map(([tip, rx, probe]) => ({ tip: q.tips[tip], probe, ok: rx.test(low) }));
  const wpm = voice && words >= 15 && voice.secs >= 8 ? Math.round(words / (voice.secs / 60)) : null;
  return {
    words, pts, wpm, spoken: !!voice, pause: voice?.pause || 0,
    cover: pts.filter((p) => p.ok).length / pts.length,
    example: EXAMPLE.test(t), number: NUMBER.test(t),
    order: new Set((low.match(ORDER) || [])).size,
    fillers: (t.match(FILLERS) || []).map((f) => f.toLowerCase()),
    loop: words > 30 && uniq / words < 0.35,
    dunno: DUNNO.test(t) && words < 25,
  };
}

const depth = (a) => (a.loop ? 0.3 : a.words < 10 ? 0.1 : a.words < 25 ? 0.4 : a.words < 45 ? 0.75 : a.words <= 230 ? 1 : 0.75);
const flow = (a) => {
  let s = 1 - Math.min(0.5, (a.fillers.length / Math.max(a.words, 40)) * 12);
  if (a.wpm) s -= a.wpm < 85 || a.wpm > 190 ? 0.35 : a.wpm < 105 || a.wpm > 170 ? 0.15 : 0;
  if (a.pause > 6) s -= 0.15;
  return Math.max(0, s);
};
/** Four ratings, 0 to 1 (examples is null where none is needed), and a score out of 10 for one answer. */
export function rate(q, a) {
  if (!a.words) return { score: 0, content: 0, examples: q.kind === 'plan' ? null : 0, clarity: 0, delivery: 0 };
  const content = a.cover;
  const examples = q.kind === 'plan' ? null : q.kind === 'concept' ? (a.example || a.pts.at(-1).ok ? 1 : 0) : q.kind === 'story' ? (a.example ? 0.5 : 0) + (a.number ? 0.5 : 0) : (a.example ? 0.65 : 0) + (a.number ? 0.35 : 0);
  const clarity = depth(a) * (0.7 + Math.min(0.3, a.order * 0.15));
  const delivery = flow(a);
  let score = examples === null ? content * 5.5 + clarity * 3.5 + delivery : content * 4.5 + examples * 2 + clarity * 2.5 + delivery;
  if (!a.cover) score = Math.min(score, 3);
  if (a.words < 10 || a.dunno) score = Math.min(score, 2);
  return { score: Math.round(score), content, examples, clarity, delivery };
}

/* ---------- talking back ---------- */
/** The best single follow-up for this answer, or '' when it already covers enough. */
export function followUp(q, a) {
  if (!a.words) return '';
  if (a.dunno) return 'That\'s fine, nobody knows everything. How would you go about finding the answer?';
  const gap = a.pts.find((p) => !p.ok);
  if (gap) return gap.probe;
  if (a.words < 25) return 'Can you go a little deeper on that?';
  if (q.kind === 'story' && !a.number) return 'Can you put a number on the result? A rough one is fine.';
  if ((q.kind === 'talk' || q.kind === 'story') && !a.example) return 'Can you give me a real example of that, from a project or from college?';
  return '';
}

/** What the interviewer says before moving on: picks up on something real in the answer. */
export function ack(text, a, i = 0) {
  if (!a.words) return 'No problem, let\'s move on.';
  if (a.dunno) return 'Thanks for being honest.';
  const skill = SK.find((s) => s[0].length > 2 && has(text, s) && !/^(English|Tamil|Hindi|Sales|Cloud|Communication)$/.test(s[0]));
  const strong = a.cover === 1 && a.words >= 45;
  if (skill && i % 2 === 0) return strong ? `Good, and it helps that you mentioned ${skill[0]}.` : `Okay, you mentioned ${skill[0]}.`;
  return (strong ? ['That was clear, thank you.', 'Good, that covers it well.', 'Nice, a complete answer.'] : ['Okay, thank you.', 'Right, I see.', 'Alright, got it.'])[i % 3];
}

/* ---------- the review ---------- */
const avg = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
const pct = (xs) => Math.round(avg(xs) * 100);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function advice(q, a) {
  if (!a.words) return ['Say something, even if it\'s how you would find out. A blank answer gives an interviewer nothing to work with.', `Start with this: ${q.tips[0]}.`];
  const out = a.pts.filter((p) => !p.ok).map((p) => `Add this point: ${p.tip}.`);
  if (a.loop) out.unshift('You repeated the same words a lot. Make each sentence add something new.');
  if (a.words < 45) out.push(`Say more. This was ${plural(a.words, 'word')}, and 60 to 200 is about a minute of talking.`);
  if (a.words > 230) out.push(`Tighten it. This was ${a.words} words, and interviewers lose the thread after about 200.`);
  if ((q.kind === 'talk' || q.kind === 'story') && !a.example) out.push('Back it up with one real example from a project, internship or college.');
  if (q.kind === 'story' && !a.number) out.push('Give the result as a number: how many, how much faster, what changed.');
  if (a.fillers.length > 2) out.push(`Swap fillers like "${a.fillers[0]}" for a short pause. You used ${a.fillers.length}.`);
  if (a.wpm > 170) out.push(`Slow down a little. You spoke at about ${a.wpm} words a minute, and 110 to 160 is easy to follow.`);
  if (a.wpm && a.wpm < 105) out.push(`Pick up the pace a little. You spoke at about ${a.wpm} words a minute, and 110 to 160 sounds confident.`);
  return out.slice(0, 3).concat(out.length ? [] : ['Already strong. Practise it once more so it sounds natural, not memorised.']);
}
function praise(q, a) {
  if (!a.words) return 'You kept the interview going, which is what matters when one question goes badly.';
  if (a.dunno) return 'You were honest that you didn\'t know, which is better than guessing.';
  const hit = a.pts.filter((p) => p.ok);
  if (hit.length === a.pts.length) return `You covered every main point${a.number ? ', with a number to back it up' : a.example ? ', with a real example' : ''}.`;
  if (hit.length) return `You covered this: ${hit[0].tip}.`;
  return a.example ? 'You reached for a real example, which is a good habit.' : 'You had a go at it, so there is something to build on.';
}

const LIFT = {
  content: ['Cover the main points', 'Some answers stopped before the part the interviewer was waiting for.', 'Before each answer, take three seconds and pick three points. Say them in order.'],
  examples: ['Prove it with examples', 'Claims without an example or a number are easy to forget.', 'Prepare three short stories (a project, a team problem, something you learned), each with one number.'],
  clarity: ['Give fuller, ordered answers', 'Short or jumbled answers make the listener do the work.', 'Use this shape: what it was, what you did, what happened. Join them with first, then and as a result.'],
  delivery: ['Sound steadier', 'Fillers, long gaps or a rushed pace pull attention away from what you know.', 'Record one answer on your phone every day. Pause silently where you would say "basically" or "um".'],
};
const GOOD = { content: 'You make the points interviewers listen for', examples: 'You back up what you say with real examples', clarity: 'Your answers are full and easy to follow', delivery: 'You sound steady, without many fillers' };

/** Ratings that come from how it was said. Used on their own when the AI coach writes the rest. */
export function deliveryOf(turns) {
  const as = turns.map((t) => t.a).filter((a) => a.words);
  const wpms = as.map((a) => a.wpm).filter(Boolean);
  return { delivery: pct(as.map(flow)), wpm: wpms.length ? Math.round(avg(wpms)) : null, fillers: as.reduce((s, a) => s + a.fillers.length, 0), words: as.reduce((s, a) => s + a.words, 0), spoken: as.some((a) => a.spoken) };
}

/** The full review. turns: [{ q, text, follow: {q, text} | null, voice }] */
export function review(turns, name = '') {
  const rows = turns.map((t) => {
    const all = [t.text, t.follow?.text].filter(Boolean).join(' ');
    const a = analyse(t.q, all, t.voice);
    return { t, a, r: rate(t.q, a) };
  });
  const done = rows.filter((x) => x.a.words);
  const areas = { content: pct(rows.map((x) => x.r.content)), examples: pct(rows.map((x) => x.r.examples).filter((x) => x !== null)), clarity: pct(rows.map((x) => x.r.clarity)), delivery: pct(done.map((x) => x.r.delivery)) };
  const readiness = Math.round(avg(rows.map((x) => x.r.score)) * 10);
  if (rows.every((x) => x.r.examples === null)) delete areas.examples;
  const order = Object.keys(areas).sort((a, b) => areas[a] - areas[b]);
  const best = order.at(-1), low = order[0];
  return {
    ai: false, role: name, readiness, areas,
    summary: !done.length ? 'You didn\'t answer any questions this time. Try a quick round and say whatever comes to mind.'
      : `Your strongest area was ${AREAS[best].toLowerCase()}. ${areas[low] >= 80 ? 'Everything else was close behind, so keep practising with harder rounds.' : `Work on ${AREAS[low].toLowerCase()} next, since that will lift your score the most.`}`,
    strengths: order.filter((k) => areas[k] >= 65).reverse().slice(0, 3).map((k) => GOOD[k]),
    focus: order.filter((k) => areas[k] < 80).slice(0, 3).map((k) => ({ area: LIFT[k][0], why: LIFT[k][1], how: LIFT[k][2] })),
    voice: deliveryOf(rows),
    answers: rows.map(({ t, a, r }) => ({ ...shown(t), score: r.score, went_well: praise(t.q, a), improve: advice(t.q, a), stronger_answer: t.q.sample })),
  };
}
export const AREAS = { content: 'Content', examples: 'Examples and proof', clarity: 'Structure and detail', delivery: 'Delivery' };
export const shown = (t) => ({ id: t.q.id, title: t.q.title || '', q: t.q.q, stage: t.q.stage, checks: t.q.checks, answer: t.text, follow: t.follow });
