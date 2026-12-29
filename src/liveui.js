// The live interview on /interview/: the interviewer speaks each question, listens, reacts, asks a
// follow-up, then shows a review. Logic is in live.js, voice in voice.js.
import './live.css';
import { esc, wc } from './utils.js';
import { ROUNDS } from './questions.js';
import { $, ring, band } from './ui.js';
import { drawKolam } from './kolam.js';
import { load as loadResume } from './state.js';
import { LENGTHS, AREAS, plan, question, analyse, followUp, command, review, shown, keyOf } from './live.js';
import { respond, react, bridge, newMemo } from './livetalk.js';
import { readJob } from './livejob.js';
import { payStatus, tokensFor, buy, restore } from './pay.js';
import { PACK_PRICE_INR, PACK_INTERVIEWS } from './config.js';
import { postBox } from './postbox.js';
import { canListen, speak, hush, prime, listen, glue, setMuted } from './voice.js';

const WAIT = 8000, COUNT = 5000; // hands-free: quiet time before the countdown, then the countdown
const HUSH = { ready: 'Getting ready…', speaking: 'Interviewer speaking', waiting: 'Take your time. Tap the mic when you\'re ready.', listening: 'Listening. Tap the mic to pause.', paused: 'Paused. Tap the mic to add more, or press Send.', typing: 'Type your answer', thinking: 'Thinking about your answer…' };
const show = (id) => { for (const v of ['lSetup', 'lRun', 'lWait', 'lDone']) $('#' + v).hidden = v !== id; $('#prepTabs').hidden = id === 'lRun' || id === 'lWait'; };
const phase = (p) => { $('#lStage').dataset.phase = p; $('#lState').textContent = HUSH[p]; };

/** store: the page's saved data; keep(): save it; chips(): the shared chip picker. */
const TALK = [{ id: 'tap', name: 'Tap the mic' }, { id: 'free', name: 'Hands-free' }];
const JOB = { id: 'job', name: 'My job description' };
export function initLive({ store, keep, chips }) {
  const L = (store.live ||= { round: 'hr', len: 'quick', recent: [], scores: [], last: null });
  let ai = false;         // can this visitor use the AI coach right now
  let coach = { ai: false }, selling = false; // the coach's status, and is the pack on sale
  const AI_PLANS = ['pass', 'pack'];
  let run = 0;            // changes when an interview starts or stops, so old steps give up
  let early = false;      // they tapped the mic before the interviewer finished speaking
  let act = null;         // the open answer: { finish(cmd), mode() }
  let typing = !canListen, clock = 0;
  const myProject = () => { const S = loadResume(); return S.sample ? '' : (S.proj.find((x) => x.t)?.t || '').trim().slice(0, 80); };
  const nameOf = (id) => (id === 'job' ? L.title || 'Your job' : ROUNDS.find((r) => r.id === id).name);
  const myJd = () => { if (L.jd != null) return L.jd; const S = loadResume(); return S.sample ? '' : S.jd || ''; };
  const jobBox = postBox($('#lJd')); // takes a photo, PDF, Word file or pasted text, and fires 'input'
  /** Fill the box from code. Left alone if nothing changed, so its message and Undo stay. */
  const fillJd = (t) => { if ($('#lJd').value !== t) { $('#lJd').value = t; jobBox.refresh(); } };
  /** Say which skills we found, so they know the paste worked. */
  function drawJob() {
    const jd = $('#lJd').value.trim(), j = readJob(jd);
    $('#lJobSees').textContent = !jd ? 'Add the whole post. The more it says, the better the questions.' : j.skills.length ? `${j.title ? `${j.title}. ` : ''}We'll ask about: ${j.skills.slice(0, 6).join(', ')}.${j.duties.length ? ` And ${j.duties.length === 1 ? 'one task' : `${j.duties.length} tasks`} from the post, like "${j.duties[0]}".` : ''}` : 'We didn\'t spot any skills yet. Add the requirements too, or start anyway for general questions.';
    return j;
  }

  /* ---------- setup ---------- */
  function drawSetup() {
    chips($('#lRounds'), [...ROUNDS, JOB], L.round, (id) => { L.round = id; keep(); drawSetup(); });
    chips($('#lLens'), LENGTHS, L.len, (id) => { L.len = id; keep(); drawSetup(); });
    $('#lJob').hidden = L.round !== 'job';
    if (L.round === 'job') { if (document.activeElement !== $('#lJd')) fillJd(myJd()); drawJob(); }
    chips($('#lTalk'), TALK, L.talk || 'tap', (id) => { L.talk = id; keep(); drawSetup(); });
    $('#lTalkBox').hidden = !canListen;
    $('#lTalkNote').textContent = L.talk === 'free' ? 'The mic opens by itself, and a long pause of about 13 seconds sends your answer.' : 'Think as long as you like. Nothing is sent until you press Send.';
    const p = myProject();
    $('#lProjRow').hidden = !p || L.len !== 'full';
    $('#lProjName').textContent = p;
    $('#lAiRow').hidden = !ai;
    $('#lAiLeft').textContent = coach.left ? ` (${coach.left} of ${coach.cap} left)` : '';
    $('#lBuyBox').hidden = !selling || ai;
    $('#lRestore').hidden = !selling;
    drawOffers();
    $('#lNoMic').hidden = canListen;
    $('#lPast').hidden = !L.scores.length;
    $('#lPast').innerHTML = L.scores.length ? `Your last scores: ${L.scores.slice(-4).map((s) => `<b>${s.r}</b> ${esc(s.name || nameOf(s.id))}`).join(' · ')}. ` : '';
    if (L.last) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost'; b.textContent = 'Open last review'; b.onclick = () => drawReport(L.last);
      $('#lPast').append(b);
    }
  }

  async function micOk() {
    if (!canListen) return false;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      return true;
    } catch { return false; }
  }

  /* ---------- the interview ---------- */
  const say = async (text) => { phase('speaking'); await speak(text); };
  function setQ(q, i, n, text, follow) {
    $('#lNum').textContent = n === 1 ? 'Practising one question' : `Question ${i + 1} of ${n}`;
    $('#lKind').textContent = follow ? 'Follow-up' : q.stage;
    $('#lBar').style.width = ((i + 1) / n) * 100 + '%';
    const el = $('#lText');
    el.textContent = text; el.classList.remove('rise'); void el.offsetWidth; el.classList.add('rise');
    $('#lHeard').textContent = ''; $('#lAns').value = ''; $('#lMsg').textContent = '';
    drawMode(false);
  }
  function drawMode(open) {
    $('#lAns').hidden = !typing; $('#lHeard').hidden = typing;
    $('#lModeText').textContent = typing ? 'Speak' : 'Type';
    $('#lMode').hidden = !canListen; $('#lMic').hidden = typing;
    for (const b of ['#lNext', '#lMode', '#lRepeat', '#lSkip']) $(b).disabled = !open;
    if (!open) { $('#lAuto').hidden = true; $('#lMic').setAttribute('aria-pressed', 'false'); }
  }

  /**
   * Collect one answer. Resolves { text, voice, cmd } when they send it, or say "repeat" or "skip".
   * The mic can be paused and opened again as often as they like. Only hands-free sends by itself.
   */
  function hear(openNow) {
    return new Promise((resolve) => {
      const free = L.talk === 'free';
      let text = '', base = '', first = 0, last = 0, gap = 0, talked = 0, hold = false, typed = false, mic = null, timer = 0;
      const ready = () => { $('#lNext').disabled = !text.trim(); };
      const heard = (t) => {
        if (t === text) return;
        const now = Date.now();
        // Only time between words counts as talking, so thinking with the mic open isn't "slow".
        if (last) { gap = Math.max(gap, now - last); talked += Math.min(now - last, 2500); }
        first ||= now; last = now; text = t;
        $('#lHeard').textContent = t; $('#lHeard').scrollTop = 1e6;
        $('#lStage').classList.toggle('beat'); ready();
      };
      const pause = () => { mic?.stop(); mic = null; last = 0; $('#lMic').setAttribute('aria-pressed', 'false'); $('#lMicText').textContent = text ? 'Add more' : 'Tap to talk'; phase(text ? 'paused' : 'waiting'); };
      const talk = () => {
        base = text; phase('listening'); hold = false; last = 0;
        $('#lMic').setAttribute('aria-pressed', 'true'); $('#lMicText').textContent = 'Tap to pause';
        mic = listen({
          onText: (t) => heard(glue(base, t)),
          onError: (code) => {
            typing = true; mic = null; mode();
            $('#lMsg').textContent = code === 'network' ? 'Your browser\'s speech service isn\'t responding, so type your answers for now.' : 'The microphone is blocked. Allow it in your browser\'s site settings to speak, or type your answers.';
          },
        });
      };
      const mode = () => {
        if (mic) pause();
        drawMode(true); ready();
        if (typing) { $('#lAns').value = text; phase('typing'); $('#lAns').focus({ preventScroll: true }); } else { $('#lHeard').textContent = text; pause(); }
      };
      const finish = (cmd = '') => {
        clearInterval(timer); mic?.stop(); act = null; drawMode(false);
        const t = text.trim();
        resolve({ text: cmd ? '' : t, cmd: cmd || (typed ? '' : command(t)), voice: typed || !first ? null : { secs: talked / 1000, pause: gap / 1000 } });
      };
      $('#lAns').oninput = () => { text = $('#lAns').value; typed = true; ready(); };
      act = { finish, mode, mic: () => (mic ? pause() : talk()), text: () => text.trim(), hold: () => { hold = true; $('#lAuto').hidden = true; } };
      timer = setInterval(() => {
        if (typing || !mic || !last) { $('#lAuto').hidden = true; return; }
        const quiet = Date.now() - last;
        if (quiet > 900 && command(text)) { finish(); return; }
        if (!free || hold || document.hidden) { $('#lAuto').hidden = true; return; }
        const left = Math.ceil((WAIT + COUNT - quiet) / 1000);
        $('#lAuto').hidden = quiet < WAIT;
        if (quiet >= WAIT) $('#lCount').textContent = `Sending your answer in ${Math.max(left, 1)}`;
        if (left <= 0) finish();
      }, 200);
      mode();
      if (!typing && (openNow || free)) talk();
    });
  }

  /** Ask, listen, and repeat the question if they ask for it. */
  async function askAndHear(me, line, q) {
    for (let next = line; ; next = q) {
      early = false;
      await say(next);
      if (me !== run) return null;
      const r = await hear(early);
      if (me !== run) return null;
      if (r.cmd !== 'repeat') return r;
    }
  }

  async function start(qs, { only = -1 } = {}) {
    prime();
    const me = ++run, id = L.round, useAi = ai && only < 0 && $('#lAi').checked;
    const turns = [];
    const memo = newMemo(); // so the interviewer doesn't repeat itself
    let pending = () => {}; // where a half-given answer goes if they end the interview
    clearInterval(clock);
    const t0 = Date.now();
    const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); $('#lTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    clock = setInterval(tick, 1000); tick();
    show('lRun'); phase('ready'); $('#lMsg').textContent = '';
    setQ(qs[0], 0, qs.length, qs[0].q);
    $('#lEnd').onclick = () => { run++; hush(); const said = act?.text() || ''; if (said) pending(said); act?.finish('end'); clearInterval(clock); finishUp(turns.filter((t) => t.text), { id, only, sid: null, early: true }); };
    $('#lText').focus({ preventScroll: true });
    $('#paneLive').scrollIntoView({ behavior: 'smooth', block: 'start' });

    const [mic, sess] = await Promise.all([
      typing ? true : micOk(),
      useAi ? post('start', { tokens: tokensFor(AI_PLANS), role: nameOf(id), questions: qs.map((q) => ({ id: q.id, title: q.title })) }).catch((e) => ({ err: e.message })) : null,
    ]);
    if (me !== run) return;
    let note = '';
    if (!mic) { typing = true; note = 'The microphone is blocked. Allow it in your browser\'s site settings to speak, or type your answers.'; }
    if (sess?.err) note = `${sess.err} You'll get the instant review instead.`;
    const sid = sess?.sid || null;

    let lead = only >= 0 ? 'Let\'s try this one again.' : `Hello, and welcome to your ${id === 'hr' ? 'HR' : nameOf(id).replace(/^Your job$/, 'job')} interview. I'll ask ${qs.length} questions. Take your time to think, and talk to me the way you would in the room. Let's begin.`;
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      setQ(q, i, qs.length, q.q);
      if (note) { $('#lMsg').textContent = note; }
      const line = `${lead} ${i > 0 && i === qs.length - 1 ? 'Last question.' : i > 0 ? bridge(memo, q.stage) : ''} ${q.q}`;
      pending = (text) => turns.push({ q, text, follow: null, voice: null });
      const r = await askAndHear(me, line, q.q);
      if (!r) return;
      note = '';
      const t = { q, text: r.text && !r.cmd ? r.text : '', follow: null, voice: r.voice };
      turns.push(t);
      pending = () => {};
      const a = analyse(q, t.text, t.voice);
      let { reply, more } = respond(memo, t.text, a, followUp(q, a));
      if (t.text && sid) {
        phase('thinking');
        const x = await post('turn', { sid, i, answer: t.text }, 8000).catch(() => null);
        if (me !== run) return;
        if (x?.reply) { reply = x.reply; more = x.follow_up; }
      }
      if (more) {
        setQ(q, i, qs.length, more, true);
        pending = (text) => { t.follow = { q: more, text }; t.voice = null; };
        const f = await askAndHear(me, `${reply} ${more}`, more);
        if (!f) return;
        if (f.text && !f.cmd) {
          t.follow = { q: more, text: f.text };
          t.voice = t.voice && f.voice ? { secs: t.voice.secs + f.voice.secs, pause: Math.max(t.voice.pause, f.voice.pause) } : null;
        }
        reply = react(memo, f.cmd ? '' : f.text, analyse(q, f.cmd ? '' : f.text));
      }
      lead = reply;
    }
    run++; clearInterval(clock);
    finishUp(turns, { id, only, sid });
  }

  async function finishUp(turns, { id, only, sid, early }) {
    if (!turns.length) { if (only >= 0) drawReport(L.last, only); else { show('lSetup'); drawSetup(); } return; }
    const R = review(turns, nameOf(id));
    if (only >= 0 && L.last?.answers[only]) {
      const old = L.last.answers[only];
      L.last.answers[only] = { ...R.answers[0], before: L.last.ai || old.quick ? null : old.score, quick: L.last.ai || old.quick };
      keep(); drawReport(L.last, only); return;
    }
    if (sid) {
      show('lWait');
      const g = await post('review', { sid, turns: turns.map((t) => ({ answer: t.text, follow_q: t.follow?.q, follow_a: t.follow?.text })) }, 100000).catch(() => null);
      if (g) Object.assign(R, { ai: true, readiness: g.readiness, summary: g.summary, strengths: g.strengths, focus: g.focus, areas: { ...g.areas, delivery: R.areas.delivery }, answers: turns.map((t, i) => ({ ...shown(t), ...g.answers[i] })) });
      else R.note = 'The AI coach didn\'t answer in time, so this is the instant review.';
    }
    const prev = L.scores.filter((s) => s.id === id && (s.name || nameOf(id)) === nameOf(id) && !!s.ai === R.ai).at(-1);
    R.change = prev && !early ? R.readiness - prev.r : null;
    R.id = id;
    if (!early) L.scores = [...L.scores, { id, name: nameOf(id), r: R.readiness, ai: R.ai }].slice(-20);
    L.recent = [...L.recent, ...turns.map((t) => keyOf(t.q))].slice(-24);
    L.last = R; keep();
    drawReport(R);
    if (sid) checkCoach();
    speak(`That's the end of the interview. Well done. You scored ${R.readiness} out of 100. ${R.summary}`);
  }

  /* ---------- the review ---------- */
  function drawReport(R, openAt = 0) {
    show('lDone');
    const out = $('#lDone');
    out.innerHTML = reportHtml(R, openAt);
    drawOffers();
    out.querySelectorAll('[data-again]').forEach((b) => { b.onclick = () => { const n = +b.dataset.again, a = R.answers[n]; start([{ ...question(a.id, a.title), stage: a.stage }], { only: n }); }; });
    $('#lNew').onclick = () => { hush(); show('lSetup'); drawSetup(); $('#lSetup').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    $('#lHear').onclick = () => speak(`You scored ${R.readiness} out of 100. ${R.summary} ${R.focus.length ? `First thing to work on: ${R.focus[0].area}. ${R.focus[0].how}` : ''}`);
    const at = openAt ? out.querySelectorAll('.arow')[openAt] : out;
    at.scrollIntoView({ behavior: 'smooth', block: 'start' });
    out.querySelector('h3').focus({ preventScroll: true });
  }

  /* ---------- server ---------- */
  async function post(path, body, ms = 10000) {
    const r = await fetch(`/api/live/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'The AI coach is busy.');
    return j;
  }

  async function checkCoach() {
    const [c, p] = await Promise.all([post('status', { tokens: tokensFor(AI_PLANS) }).catch(() => ({ ai: false })), payStatus()]);
    coach = c;
    ai = !!c.ai && (c.left > 0 || (c.left == null && c.free));
    selling = p.enabled && p.plans.includes('pack');
    drawSetup();
  }

  /* ---------- the AI interview pack ---------- */
  /** Fill every offer on the page: before an interview while it's on sale, and after a review. */
  function drawOffers() {
    document.querySelectorAll('[data-offer]').forEach((el) => {
      el.hidden = ai;
      el.innerHTML = ai ? '' : `<p class="kwh">AI coach</p><h4>Get a detailed AI review of your next interview</h4><p>${coach.left === 0 ? `You've used your ${coach.cap} AI interviews. ` : ''}The coach reads what you actually said, asks about it, checks your facts and rewrites your answers. The review here stays free.</p>
<div class="row"><button class="btn acc" type="button" data-pack${selling ? '' : ' disabled'}>${selling ? `${PACK_INTERVIEWS} AI interviews, ₹${PACK_PRICE_INR}` : `${PACK_INTERVIEWS} for ₹${PACK_PRICE_INR} · Coming soon`}</button><a class="btn ghost" href="/pricing/">Compare plans</a></div><p class="status" role="status"></p>`;
      const b = el.querySelector('[data-pack]');
      if (b) b.onclick = () => buyPack(b, el.querySelector('.status'));
    });
  }
  async function buyPack(b, out) {
    b.disabled = true; out.textContent = '';
    try {
      await buy('pack', loadResume().p);
      await checkCoach();
      $('#lNew')?.click();
      $('#lPlanMsg').textContent = `Your AI interviews are ready: ${coach.left ?? PACK_INTERVIEWS} left.`;
    } catch (e) { b.disabled = false; if (!e?.closed) out.textContent = e.message; }
  }

  /* ---------- events ---------- */
  $('#lStart').onclick = () => {
    const n = LENGTHS.find((x) => x.id === L.len).n, p = $('#lProj').checked ? myProject() : '';
    let job = null;
    if (L.round === 'job') {
      const jd = $('#lJd').value.trim();
      if (!jd) { $('#lJobSees').textContent = 'Add a job description first, or pick one of the other interviews.'; $('#lJd').focus(); return; }
      const j = drawJob();
      L.jd = jd; L.title = j.title; job = j; keep();
    }
    start(plan(L.round, n, { project: p, recent: L.recent, job }));
  };
  $('#lJd').oninput = () => { L.jd = $('#lJd').value; keep(); drawJob(); };
  $('#lClear').onclick = () => { fillJd(''); $('#lJd').oninput(); $('#lJd').focus(); };
  const openJob = () => { if (!$('#prepTabs').hidden) { L.round = 'job'; keep(); show('lSetup'); drawSetup(); $('#tabLive').click(); $('#lJob').scrollIntoView({ block: 'center' }); } };
  addEventListener('hashchange', () => { if (location.hash === '#job') openJob(); });
  $('#lPromo').onclick = (e) => { e.preventDefault(); openJob(); $('#lJob [data-p=file]').focus({ preventScroll: true }); };
  $('#lPidGo').onclick = async () => {
    const out = $('#lPlanMsg'); out.textContent = 'Checking…';
    try { const plan = await restore($('#lPid').value); await checkCoach(); out.textContent = AI_PLANS.includes(plan) ? `Unlocked. You have ${coach.left ?? 0} AI interviews left.` : 'That payment unlocked premium templates, not AI interviews.'; } catch (e) { out.textContent = e.message; }
  };
  $('#lNext').onclick = () => act?.finish();
  $('#lRepeat').onclick = () => act?.finish('repeat');
  $('#lSkip').onclick = () => act?.finish('skip');
  $('#lKeep').onclick = () => act?.hold();
  $('#lMode').onclick = () => { typing = !typing; $('#lMsg').textContent = ''; act?.mode(); };
  $('#lMic').onclick = () => { if (act) act.mic(); else if ($('#lStage').dataset.phase === 'speaking') { early = true; hush(); } };
  $('#lMute').onclick = () => { const m = $('#lMute').getAttribute('aria-pressed') !== 'true'; $('#lMute').setAttribute('aria-pressed', String(m)); $('#lMute').textContent = m ? 'Voice is off' : 'Turn voice off'; setMuted(m); };
  addEventListener('pagehide', hush);

  drawKolam($('#lOrb'), { n: 5, gap: 40, off: 20 });
  drawKolam($('#lWaitKolam'), { n: 5, gap: 40, off: 20 });
  checkCoach();
  drawSetup();
  if (location.hash === '#job') openJob();
}

const meter = (k, v) => `<li><span>${esc(AREAS[k])}</span><i aria-hidden="true"><b style="width:${v}%"></b></i><em>${v}</em></li>`;
export function reportHtml(R, openAt = 0) {
  const v = R.voice;
  const facts = [v.spoken && v.wpm ? `${v.wpm} words a minute${v.wpm > 170 ? ' (fast)' : v.wpm < 105 ? ' (slow)' : ''}` : '', `${v.fillers} filler word${v.fillers === 1 ? '' : 's'}`, `${v.words} words in all`].filter(Boolean);
  return `<div class="report"><div class="rhead"><div class="rring">${ring(R.readiness, 'ready')}</div>
<div><p class="kwh">${esc(R.role)} · ${R.ai ? 'AI coach review' : 'Instant review'}</p><h3 class="rband" tabindex="-1">${esc(band(R.readiness))}<span> ${R.readiness} out of 100${R.change ? `, ${R.change > 0 ? 'up' : 'down'} ${Math.abs(R.change)} from last time` : ''}</span></h3><p class="rsum">${esc(R.summary)}</p></div></div>
${R.note ? `<p class="note">${esc(R.note)}</p>` : ''}
<div class="rgrid"><div class="rbox"><p class="kwh">Your ratings</p><ul class="lmeters">${Object.keys(AREAS).filter((k) => R.areas[k] != null).map((k) => meter(k, R.areas[k])).join('')}</ul></div>
<div class="rbox"><p class="kwh">What you did well</p>${R.strengths.length ? `<ul class="rok">${R.strengths.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="lfirst">You finished a full round out loud. Most people never practise that part.</p>'}<p class="kwh">How you sounded</p><p class="lfirst">${esc(facts.join(' · '))}</p></div></div>
${R.focus.length ? `<p class="kwh">What to work on next</p><ol class="focus">${R.focus.map((f) => `<li><b>${esc(f.area)}</b><p>${esc(f.why)}</p><p class="how">${esc(f.how)}</p></li>`).join('')}</ol>` : ''}
<div class="loffer" data-offer hidden></div>
<p class="kwh">Answer by answer</p><div class="alist">${R.answers.map((a, i) => `<details class="arow"${i === openAt ? ' open' : ''}><summary><span class="aq"><small>${esc(a.stage)}</small>${esc(a.q)}</span><span class="as"><span class="sbar" aria-hidden="true"><i style="width:${a.score * 10}%"></i></span><b>${a.score}/10</b></span></summary>
<div class="abody"><p class="mine"><b>What it checks:</b> ${esc(a.checks)}</p>${a.before != null ? `<p class="lbefore">Second try: ${a.before} before, ${a.score} now.</p>` : a.quick ? '<p class="lbefore">Second try, scored by the instant review.</p>' : ''}
<p class="mine"><b>You said:</b> ${esc(a.answer) || 'nothing this time.'}</p>${a.follow ? `<p class="mine"><b>Follow-up:</b> ${esc(a.follow.q)}<br><b>You said:</b> ${esc(a.follow.text)}</p>` : ''}
<p class="good">${esc(a.went_well)}</p><ul class="imp">${a.improve.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<div class="better"><p class="kwh">A stronger answer to make your own</p><p>${esc(a.stronger_answer)}</p></div>
<div class="row"><button class="btn line sm" type="button" data-again="${i}">Try this question again</button></div></div></details>`).join('')}</div>
<div class="row"><button class="btn acc sm" type="button" id="lNew">New interview</button><button class="btn line sm" type="button" id="lHear">Hear my review</button></div>
<p class="note">${R.ai ? 'Written by an AI coach, which can make mistakes. ' : 'The instant review listens for the points a strong answer makes and how you said it. It can\'t check every fact, so compare with the stronger answer too. '}The score shows how ready these answers are today. It isn't a prediction from any company.</p></div>`;
}
