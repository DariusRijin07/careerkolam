/**
 * How the live interviewer talks back without the AI coach. It picks real details out of the answer
 * (what they did, a number, a tool, "we", a vague word), reacts to one and asks about another.
 * `memo` lives for one interview, so a line or a kind of follow-up isn't used twice.
 */
import { SK, has } from './skills.js';

const DID = /\b(i|we)\s+(?:have\s+|had\s+|also\s+|then\s+|first\s+|finally\s+|just\s+|mainly\s+)*(built|created|made|developed|designed|cleaned|wrote|led|organi[sz]ed|fixed|solved|analy[sz]ed|trained|tested|managed|handled|presented|automated|improved|reduced|increased|prepared|collected|taught|planned|launched|deployed|conducted|coordinated|set up)\s+([^.?!,;]+)/gi;
const STOP = /^(and|then|so|because|which|that|but|where|when|while|after|before|as|i|we|it|was|is|basically|actually|um|uh)$/i;
const TAIL = /^(a|an|the|in|on|at|of|for|to|with|by|from|using|my|our|your|this|some|very)$/i;
const NUM = /\b(\d[\d,.]*\s?(?:%|percent)|\d[\d,.]*\s+(?!and\b|then\b|so\b|to\b|or\b|in\b|i\b|the\b|with\b|by\b|is\b|was\b|which\b|for\b|from\b|at\b|on\b)[a-z]{3,})/i;
const VAGUE = /\b(a lot of|lots of|many|various|several|some kind of|different things|and so on|etc)\b/i;
const SKIP = /^(English|Tamil|Hindi|Sales|Cloud|Communication|R|Java)$/;
const yours = (s) => s.replace(/\b(my|our)\b/gi, 'your').replace(/\b(me|us|i|we)\b/gi, 'you').replace(/\bmyself\b/gi, 'yourself');

/** Details worth picking up on. */
export function details(text) {
  const t = String(text || '').replace(/[’‘]/g, "'");
  let did = '';
  for (const m of t.matchAll(DID)) {
    const w = [];
    for (const x of m[3].trim().split(/\s+/)) { if (STOP.test(x) || w.length === 8) break; w.push(x); }
    while (w.length && TAIL.test(w.at(-1))) w.pop();
    if (w.length >= 2 && w.join('').length > 7 && w.length > did.split(' ').length - 1) did = `${m[2].toLowerCase()} ${yours(w.join(' '))}`;
  }
  const n = t.match(NUM)?.[1] || '';
  return {
    did, num: /^(19|20)\d\d\b/.test(n) ? '' : n.trim(),
    skill: SK.find((s) => !SKIP.test(s[0]) && has(t, s))?.[0] || '',
    vague: t.match(VAGUE)?.[1].toLowerCase() || '',
    we: (t.match(/\bwe\b/gi) || []).length >= 2 && (t.match(/\bi\b/gi) || []).length < 3,
  };
}

export const newMemo = () => ({ said: new Set(), dug: new Set(), n: 0 });
/** The first line not used yet in this interview, starting at a different place each time. */
function fresh(memo, lines) {
  const at = memo.n++ % lines.length, turn = [...lines.slice(at), ...lines.slice(0, at)];
  const key = (l) => (Array.isArray(l) ? l[0] : l);
  const pick = turn.find((l) => !memo.said.has(key(l)));
  if (pick === undefined) return '';
  memo.said.add(key(pick));
  return Array.isArray(pick) ? pick[1] : pick;
}

/** React to an answer. `avoid` is the detail the next question is about, so it isn't said twice. */
export function react(memo, text, a, avoid = '') {
  if (!a.words) return fresh(memo, ['No problem, let\'s keep going.', 'That\'s okay, we\'ll leave that one.', 'Fine, on to something else.', 'Alright, we can skip that.']);
  if (a.dunno) return fresh(memo, ['Thanks for being honest.', 'Fair enough, better to say so than to guess.', 'That\'s an honest answer.']);
  const d = details(text), full = a.cover === 1 && a.words >= 45;
  const say = {
    did: d.did && [['did1', `So you ${d.did}.`], ['did2', `You ${d.did}, good to know.`], ['did3', `Okay, you ${d.did}. That gives me a picture.`], ['did4', `I can see that you ${d.did}.`]],
    num: d.num && [['num1', `${d.num}, that's clear.`], ['num2', `It helps that you said ${d.num}.`], ['num3', `Good, you gave me a figure: ${d.num}.`]],
    skill: d.skill && [['sk1', `Right, so ${d.skill} came into it.`], ['sk2', `Good to hear ${d.skill} in there.`], ['sk3', `${d.skill}, okay.`]],
    full: full && ['You covered that from start to finish.', 'That was easy to follow.', 'You kept that in a clear order.'],
    short: a.words < 20 && ['That was a short one.', 'Okay, that\'s a start.', 'Brief, but okay.'],
  };
  const kinds = Object.keys(say).filter((k) => say[k] && k !== avoid);
  // Take a kind of reaction that hasn't come up lately.
  kinds.sort((x, y) => (memo[x] || 0) - (memo[y] || 0));
  for (const k of kinds) { const line = fresh(memo, say[k]); if (line) { memo[k] = memo.n; return line; } }
  return fresh(memo, ['Okay.', 'I see.', 'Alright.', 'Understood.', 'Thanks.', 'Right.', 'Got it.']);
}

/** A question about something they said, or null. Each kind is asked once per interview. */
function dig(memo, d) {
  const asks = [
    ['num', d.num && `You said ${d.num}. How did you work that out?`],
    ['did', d.did && `What was the hardest part when you ${d.did}?`],
    ['we', d.we && 'You said "we" there. Which part was yours alone?'],
    ['skill', d.skill && `Why ${d.skill}, and not another way of doing it?`],
    ['vague', d.vague && `You said "${d.vague}". Can you be more exact?`],
  ];
  return asks.find(([k, q]) => q && !memo.dug.has(k)) || null;
}

/** Reply and follow-up for a main answer. `gap` is the bank's question about a missing point, or ''. */
export function respond(memo, text, a, gap) {
  if (!a.words) return { reply: react(memo, text, a), more: '' };
  if (a.dunno) return { reply: react(memo, text, a), more: gap };
  const d = dig(memo, details(text));
  // Missing most of the points: ask about those. Otherwise follow what they said, but not every time.
  const useDig = d && a.words >= 15 && (a.cover === 1 ? memo.dug.size < 3 : a.cover > 0.5);
  if (useDig) memo.dug.add(d[0]);
  return { reply: react(memo, text, a, useDig ? d[0] : ''), more: useDig ? d[1] : gap };
}

/** A short bridge when the interview moves to a new kind of question. */
export function bridge(memo, stage) {
  const to = { 'Your project': 'Let\'s talk about something you\'ve built.', 'Job skills': 'Let\'s get into the skills this job needs.', 'Daily work': 'Now, the day-to-day work.', 'Core skills': 'Let\'s get a bit more technical.', 'About you': 'I\'d like to know more about how you work.' }[stage];
  if (!to || memo.said.has(to)) return '';
  memo.said.add(to);
  return to;
}
