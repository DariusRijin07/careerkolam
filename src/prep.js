// Interview practice page: a spoken live interview (liveui.js) and timed practice tests.
// It runs in the browser, except the optional AI coach; scores are kept in this browser only.
import './common.js';
import { esc } from './utils.js';
import { TOPICS } from './questions.js';
import { makeTest, grade } from './interview.js';
import { $, ring } from './ui.js';
import { initLive } from './liveui.js';

const KEY = 'careerkolam.prep.v1';
const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* storage blocked */ } };
store.best ||= {};

/* ---------- tabs ---------- */
const tabs = [['#tabLive', '#paneLive'], ['#tabTest', '#paneTest']];
function showTab(i) {
  tabs.forEach(([t, p], j) => { $(t).setAttribute('aria-selected', String(i === j)); $(t).tabIndex = i === j ? 0 : -1; $(p).hidden = i !== j; });
}
tabs.forEach(([t], i) => {
  $(t).onclick = () => showTab(i);
  $(t).onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = (i + 1) % 2; showTab(n); $(tabs[n][0]).focus(); } };
});

/** Radio-style chips with arrow-key movement. */
function chips(el, items, current, onPick) {
  el.innerHTML = items.map((x) => `<button type="button" role="radio" data-id="${x.id}" aria-checked="${x.id === current}" tabindex="${x.id === current ? 0 : -1}">${esc(x.name)}</button>`).join('');
  el.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) onPick(b.dataset.id); };
  el.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const bs = [...el.querySelectorAll('[data-id]')];
    const n = bs[(bs.indexOf(document.activeElement) + d + bs.length) % bs.length];
    onPick(n.dataset.id); el.querySelector(`[data-id="${n.dataset.id}"]`).focus();
  };
}

/* ---------- practice test ---------- */
const TOPIC_LIST = [...TOPICS.map((t) => ({ id: t.id, name: t.name })), { id: 'mix', name: 'Mixed test' }];
let topic = store.topic || 'quant';
let test = null, picks = [], at = 0, endsAt = 0, timer = 0;

function drawSetup() {
  chips($('#topicChips'), TOPIC_LIST, topic, (id) => { topic = id; store.topic = id; keep(); drawSetup(); });
  const best = TOPIC_LIST.filter((t) => store.best[t.id] != null).map((t) => `${t.name}: ${store.best[t.id]}%`);
  $('#bestNote').textContent = best.length ? best.join(' · ') : 'No tests yet. Each one takes about 10 minutes.';
}

function startTest() {
  test = makeTest(topic, 10); picks = Array(test.length).fill(null); at = 0;
  endsAt = Date.now() + test.length * 60_000; // one minute a question, like most fresher tests
  $('#testSetup').hidden = true; $('#testDone').hidden = true; $('#testRun').hidden = false;
  clearInterval(timer); timer = setInterval(tick, 1000); tick();
  drawQ(true);
}

function tick() {
  const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
  $('#qTime').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`;
  $('#qTime').classList.toggle('low', left <= 60);
  if (!left) finish();
}

function drawQ(focus) {
  const q = test[at];
  $('#qNum').textContent = `Question ${at + 1} of ${test.length}`;
  $('#qBar').style.width = ((at + 1) / test.length) * 100 + '%';
  $('#qText').textContent = q.q;
  if (focus) { $('#qText').classList.remove('rise'); void $('#qText').offsetWidth; $('#qText').classList.add('rise'); }
  $('#qOpts').innerHTML = q.o.map((o, i) => `<button type="button" class="opt" role="radio" data-i="${i}" aria-checked="${picks[at] === i}"><span class="ol">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('');
  $('#qPrev').disabled = at === 0;
  $('#qNext').textContent = at === test.length - 1 ? 'Finish test' : 'Next';
  if (focus) $('#qText').focus();
}

$('#qOpts').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; picks[at] = +b.dataset.i; drawQ(); };
$('#qPrev').onclick = () => { if (at > 0) { at--; drawQ(true); } };
$('#qNext').onclick = () => { if (at < test.length - 1) { at++; drawQ(true); } else finish(); };
$('#qQuit').onclick = () => { clearInterval(timer); $('#testRun').hidden = true; $('#testSetup').hidden = false; drawSetup(); };
$('#startTest').onclick = startTest;

function finish() {
  clearInterval(timer);
  const g = grade(test, picks);
  if (store.best[topic] == null || g.pct > store.best[topic]) store.best[topic] = g.pct;
  keep();
  const verdict = g.pct >= 80 ? 'Strong. You\'re ready for this section.' : g.pct >= 60 ? 'Good. Read the explanations for the ones you missed.' : 'Keep going. Read each explanation, then try again tomorrow.';
  $('#testRun').hidden = true;
  const out = $('#testDone');
  out.hidden = false;
  out.innerHTML = `<div class="score rise">${ring(g.pct, 'right')}<div><b>${g.right} of ${g.total} right</b><p class="note">${verdict}</p></div></div>
<ol class="review">${g.rows.map((r) => `<li class="${r.ok ? 'ok' : 'no'}"><p class="rq">${esc(r.q)}</p><p>${r.pick == null ? 'Skipped. ' : r.ok ? 'Right: ' : `Your answer: ${esc(r.o[r.pick])}. Right answer: `}<b>${esc(r.o[r.a])}</b></p><p class="why">${esc(r.why)}</p></li>`).join('')}</ol>
<div class="row"><button class="btn acc sm" type="button" id="again">Try another test</button><button class="btn line sm" type="button" id="toLive">Try a live interview</button></div>`;
  $('#again').onclick = () => { out.hidden = true; $('#testSetup').hidden = false; drawSetup(); };
  $('#toLive').onclick = () => { showTab(0); $('#tabLive').focus(); };
  out.querySelector('b').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ---------- live interview ---------- */
initLive({ store, keep, chips });
drawSetup();
