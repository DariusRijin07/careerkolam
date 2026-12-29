// Job practice page: questions written for one job post, answered here, then a readiness
// score with suggestions for each answer and a 7-day plan. Needs the Job Hunt Pass.
import './common.js';
import { esc } from './utils.js';
import { load as loadResume } from './state.js';
import { model, skillList } from './resume.js';
import { postBox } from './postbox.js';
import { analyseJob } from './jobcheck.js';
import { $, ring } from './ui.js';
import { unlocked, tokenFor, buy, restore } from './pay.js';
import { SAMPLE_REPORT } from './practiceSample.js';
import { PASS_PRICE_INR, PASS_DAYS } from './config.js';
import { drawKolam } from './kolam.js';

const KEY = 'careerkolam.practice.v1';
const keep = (x) => { try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* storage blocked */ } };
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let P = saved();          // { test, answers, at, result, preview, mode, jd, useResume }
let status = { enabled: false, passOnSale: false, free: false };
const isFree = () => !!P.test?.free;

const KIND = { technical: 'Technical', project: 'Your project', scenario: 'On the job', hr: 'HR' };
export const band = (n) => (n >= 80 ? 'Interview ready' : n >= 60 ? 'Nearly there' : n >= 40 ? 'Building up' : 'Getting started');
const words = (s) => (String(s).trim() ? String(s).trim().split(/\s+/).length : 0);

/* ---------- views ---------- */
const views = ['vGate', 'vSetup', 'vRun', 'vWait', 'vReport'];
function show(v) { for (const x of views) $('#' + x).hidden = x !== v; }

/** The report, used for real results and for the sample. */
export function reportHtml(r, { sample = false } = {}) {
  const bar = (s) => `<span class="sbar" aria-hidden="true"><i style="width:${s * 10}%"></i></span>`;
  return `<div class="rhead">
  <div class="rring">${ring(r.readiness)}</div>
  <div><p class="kwh">${sample ? 'Sample report · ' : ''}${esc(r.role)}${r.company ? ` · ${esc(r.company)}` : ''}</p>
  <h3 class="rband">${esc(band(r.readiness))}<span> ${r.readiness}% ready</span></h3>
  <p class="rsum">${esc(r.summary)}</p></div></div>
<div class="rgrid">
  <div class="rbox"><p class="kwh">What you already do well</p><ul class="rok">${r.strengths.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
  <div class="rbox"><p class="kwh">Words from the post to use</p><div class="kw">${r.keywords.map((k) => `<span>${esc(k)}</span>`).join('')}</div></div>
</div>
<p class="kwh">Three things that would lift you most</p>
<ol class="focus">${r.focus.map((f) => `<li><b>${esc(f.area)}</b><p>${esc(f.why)}</p><p class="how">${esc(f.how)}</p></li>`).join('')}</ol>
<p class="kwh">Answer by answer</p>
<div class="alist">${r.answers.map((a, i) => `<details class="arow"${i === 0 ? ' open' : ''}><summary><span class="aq"><small>${esc(KIND[a.kind] || '')}${a.skill ? ` · ${esc(a.skill)}` : ''}</small>${esc(a.q)}</span><span class="as">${bar(a.score)}<b>${a.score}/10</b></span></summary>
  <div class="abody">${a.answer ? `<p class="mine"><b>You said:</b> ${esc(a.answer)}</p>` : '<p class="mine">You left this one blank.</p>'}
  <p class="good">${esc(a.went_well)}</p>
  <ul class="imp">${a.improve.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <div class="better"><p class="kwh">A stronger answer to make your own</p><p>${esc(a.stronger_answer)}</p></div></div></details>`).join('')}</div>
<p class="kwh">Your 7-day plan</p>
<ol class="plan">${r.plan.map((p) => `<li><span>${esc(p.day)}</span><p>${esc(p.task)}</p></li>`).join('')}</ol>`;
}

/** The free early read: a partial score, one fix per answer, and the rest of the report locked. */
export function previewHtml(r) {
  const bar = (s) => `<span class="sbar" aria-hidden="true"><i style="width:${s * 10}%"></i></span>`;
  return `<div class="rhead">
  <div class="rring">${ring(r.readiness)}</div>
  <div><p class="kwh">Free early read · ${esc(r.role)}${r.company ? ` · ${esc(r.company)}` : ''}</p>
  <h3 class="rband">${esc(band(r.readiness))}<span> on ${r.answers.length} of ${r.answers.length + r.locked} answers</span></h3>
  <p class="rsum">${esc(r.summary)}</p></div></div>
<div class="alist">${r.answers.map((a) => `<div class="arow open"><div class="asum"><span class="aq"><small>${esc(KIND[a.kind] || '')}${a.skill ? ` · ${esc(a.skill)}` : ''}</small>${esc(a.q)}</span><span class="as">${bar(a.score)}<b>${a.score}/10</b></span></div>
  <div class="abody"><p class="good">${esc(a.went_well)}</p><ul class="imp">${a.improve.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <div class="better locked"><p class="kwh">A stronger answer to make your own</p><p>Unlock the full report to see a stronger version of this answer, built on what you wrote.</p></div></div></div>`).join('')}</div>
<div class="lockbox">
  <p class="kwh">In your full report</p>
  <ol class="focus blurred">${r.focus_titles.map((f) => `<li><b>${esc(f)}</b><p>Why this matters for this job, and exactly how to fix it this week.</p></li>`).join('')}</ol>
  <ul class="unlock"><li>${r.locked} more questions written for this job</li><li>A stronger version of every answer</li><li>Your full readiness score across all 8 answers</li><li>A 7-day plan, an hour a day</li></ul>
  <div class="btns"><button class="btn acc" type="button" id="unlockFull">${status.passOnSale ? `Unlock the full report · ₹${PASS_PRICE_INR}` : `Full report with the Job Hunt Pass · Coming soon`}</button></div>
  <p class="status" id="unlockMsg" role="status"></p>
</div>`;
}

function drawGate() {
  $('#tryFree').hidden = !status.free;
  $('#sampleRep').innerHTML = reportHtml(SAMPLE_REPORT, { sample: true });
  const b = $('#buyPass');
  b.disabled = !status.passOnSale;
  b.textContent = status.passOnSale ? `Get the Job Hunt Pass, ₹${PASS_PRICE_INR} for ${PASS_DAYS} days` : `Job Hunt Pass, ₹${PASS_PRICE_INR} · Coming soon`;
  $('#restoreBox').hidden = !status.passOnSale;
  if (status.perPass) $('#capN').textContent = String(status.perPass);
}

/** The skills we spotted, so people can see their file was understood. */
function spotted(jd) {
  if (!jd.trim()) return '';
  const S = { ...loadResume(), jd }, f = analyseJob(S, model(S)).found || [];
  return f.length ? `Spotted: ${f.slice(0, 5).map((x) => x.name).join(', ')}${f.length > 5 ? ` and ${f.length - 5} more` : ''}` : '';
}
const box = postBox($('#jd'), { found: spotted });
function drawSetup() {
  $('#start').textContent = unlocked('pass') ? 'Write my questions' : 'Start my free preview';
  $('#freeSetup').hidden = unlocked('pass');
  $('#jd').value = P.jd ?? (loadResume().jd || '');
  box.refresh();
  $('#useResume').checked = P.useResume !== false;
  $('#resumeHint').textContent = aboutMe() ? 'Shares your target role, skills and project titles, never your contact details.' : 'Build your resume first to tailor the questions to your projects.';
  $('#resumeRow').hidden = !aboutMe();
}

/** A short, contact-free summary of the saved resume, to tailor project and scenario questions. */
function aboutMe() {
  const S = loadResume();
  if (S.sample) return '';
  const role = S.p.role.trim(), skills = skillList(S).slice(0, 15), projects = S.proj.filter((x) => x.t).map((x) => `${x.t}${x.tech ? ` (${x.tech})` : ''}`);
  const deg = S.edu.find((e) => e.deg)?.deg || '';
  const lines = [deg && `Degree: ${deg}`, role && `Target role: ${role}`, skills.length && `Skills: ${skills.join(', ')}`, projects.length && `Projects: ${projects.join('; ')}`].filter(Boolean);
  return lines.length >= 2 ? lines.join('\n') : '';
}

function drawRun(focus) {
  const t = P.test, q = t.questions[P.at];
  $('#runTitle').textContent = `${t.role}${t.company ? ` · ${t.company}` : ''}`;
  $('#rNum').textContent = `Question ${P.at + 1} of ${t.questions.length}`;
  $('#rBar').style.width = ((P.at + 1) / t.questions.length) * 100 + '%';
  $('#rKind').textContent = `${KIND[q.kind] || ''}${q.skill ? ` · ${q.skill}` : ''}`;
  $('#rText').textContent = q.q;
  $('#rAns').value = P.answers[P.at] || '';
  count();
  $('#rPrev').disabled = P.at === 0;
  const last = P.at === t.questions.length - 1;
  $('#rNext').hidden = last; $('#rDone').hidden = !last;
  $('#rDone').textContent = isFree() ? 'See my free early read' : 'Finish and get my score';
  $('#freeNote').hidden = !isFree();
  if (isFree()) $('#freeNote').textContent = `Free preview: ${t.questions.length} of ${t.total || 8} questions. The full test has ${(t.total || 8) - t.questions.length} more, written for this job.`;
  $('#rDots').innerHTML = t.questions.map((_, i) => `<button type="button" data-q="${i}" aria-label="Question ${i + 1}${P.answers[i] ? ', answered' : ''}" ${i === P.at ? 'aria-current="step"' : ''} class="${P.answers[i] ? 'done' : ''}"></button>`).join('');
  if (focus) { $('#rText').classList.remove('rise'); void $('#rText').offsetWidth; $('#rText').classList.add('rise'); $('#rAns').focus({ preventScroll: true }); }
}
function count() {
  const n = words($('#rAns').value);
  $('#rCount').textContent = n ? `${n} words${n < 40 ? ' · aim for 60 to 200, about a minute spoken' : n > 220 ? ' · try to keep it under 200' : ''}` : 'Aim for 60 to 200 words, about a minute spoken';
}

function drawReport() {
  $('#report').innerHTML = P.result ? reportHtml(P.result) : previewHtml(P.preview);
  $('#repBtns').hidden = !P.result;
  const u = $('#unlockFull');
  if (u) { u.disabled = !status.passOnSale; u.onclick = unlockFull; }
  $('#report').classList.remove('rise'); void $('#report').offsetWidth; $('#report').classList.add('rise');
}

function route() {
  const paid = unlocked('pass');
  // Bought the pass after a free preview: carry the preview's answers into the full test.
  if (claiming) return;
  if (paid && isFree()) { claim(); return; }
  if (P.result || (!paid && P.preview)) { drawReport(); show('vReport'); return; }
  if (!paid && !P.test && P.mode !== 'free') { drawGate(); show('vGate'); return; }
  if (P.test) { drawRun(); show('vRun'); return; }
  drawSetup(); show('vSetup');
}

/* ---------- server ---------- */
async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
  return j;
}
const msg = (id, t) => { $(id).textContent = t; };

let waitTimer = 0;
function wait(lines) {
  show('vWait');
  let i = 0;
  $('#waitLine').textContent = lines[0];
  clearInterval(waitTimer);
  waitTimer = setInterval(() => { i = Math.min(i + 1, lines.length - 1); $('#waitLine').textContent = lines[i]; }, 3500);
}

/* ---------- events ---------- */
$('#buyPass').onclick = async () => {
  msg('#gateMsg', 'Opening the payment window…');
  try { await buy('pass', loadResume().p); msg('#gateMsg', ''); route(); }
  catch (e) { msg('#gateMsg', e?.closed ? 'Payment window closed. Nothing was charged.' : e.message); }
};
$('#restoreGo').onclick = async () => {
  msg('#gateMsg', 'Checking your payment…');
  try { const plan = await restore($('#pid').value); msg('#gateMsg', plan === 'pass' ? '' : 'That payment unlocked Pro templates, not the Job Hunt Pass.'); route(); }
  catch (e) { msg('#gateMsg', e.message); }
};

$('#jd').addEventListener('input', () => { P.jd = $('#jd').value; keep(P); });
$('#useResume').addEventListener('change', () => { P.useResume = $('#useResume').checked; keep(P); });
$('#start').onclick = async () => {
  const jd = $('#jd').value.trim();
  if (jd.length < 150) { msg('#setupMsg', 'Paste the full job post, with the responsibilities and requirements, so the questions fit it.'); return; }
  msg('#setupMsg', '');
  wait(['Reading the job post…', 'Picking the skills that matter most…', 'Writing your questions…']);
  try {
    const free = !unlocked('pass');
    const t = await post('/api/practice/questions', { token: tokenFor('pass'), free, jd, about: $('#useResume').checked ? aboutMe() : '' });
    P = { ...P, jd, test: t, answers: Array(t.total || t.questions.length).fill(''), at: 0, result: null, preview: null };
    keep(P); clearInterval(waitTimer); drawRun(true); show('vRun');
  } catch (e) { clearInterval(waitTimer); drawSetup(); show('vSetup'); msg('#setupMsg', e.message); }
};

$('#rAns').addEventListener('input', () => { P.answers[P.at] = $('#rAns').value; keep(P); count(); $('#rDots').children[P.at]?.classList.toggle('done', !!$('#rAns').value.trim()); });
$('#rPrev').onclick = () => { if (P.at > 0) { P.at--; keep(P); drawRun(true); } };
$('#rNext').onclick = () => { if (P.at < P.test.questions.length - 1) { P.at++; keep(P); drawRun(true); } };
$('#rDots').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) { P.at = +b.dataset.q; keep(P); drawRun(true); } };
$('#rQuit').onclick = () => { P = { jd: P.jd, useResume: P.useResume, mode: P.mode }; keep(P); route(); };
$('#rDone').onclick = async () => {
  const answered = P.answers.slice(0, P.test.questions.length).filter((a) => a.trim()).length;
  if (isFree() ? answered < 1 : answered < Math.ceil(P.test.questions.length / 2)) { msg('#runMsg', isFree() ? 'Answer at least one question to see your early read.' : `Answer at least ${Math.ceil(P.test.questions.length / 2)} questions so the feedback means something. You've answered ${answered}.`); return; }
  msg('#runMsg', '');
  wait(['Reading your answers…', 'Comparing them with what this job asks for…', 'Writing suggestions for each answer…', 'Building your 7-day plan…']);
  try {
    const r = await post('/api/practice/grade', { token: tokenFor('pass'), testId: P.test.testId, answers: P.answers });
    if (r.preview) P.preview = r; else P.result = r;
    keep(P); clearInterval(waitTimer); drawReport(); show('vReport'); scrollTo({ top: $('#prepCard').offsetTop - 80, behavior: 'smooth' });
  } catch (e) { clearInterval(waitTimer); show('vRun'); msg('#runMsg', e.message); }
};
$('#again').onclick = () => { P = { jd: P.jd, useResume: P.useResume }; keep(P); route(); };
$('#tryFree').onclick = () => { P = { ...P, mode: 'free' }; keep(P); route(); $('#jd').focus(); };

/** Buy the pass from the early read, then open the full test with the same job. */
async function unlockFull() {
  msg('#unlockMsg', 'Opening the payment window…');
  try { await buy('pass', loadResume().p); msg('#unlockMsg', ''); route(); }
  catch (e) { msg('#unlockMsg', e?.closed ? 'Payment window closed. Nothing was charged.' : e.message); }
}
let claiming = false;
async function claim() {
  if (claiming) return;
  claiming = true;
  wait(['Opening your full test…']);
  try {
    const t = await post('/api/practice/claim', { token: tokenFor('pass'), testId: P.test.testId });
    const answers = Array(t.questions.length).fill('').map((_, i) => P.answers[i] || '');
    P = { ...P, test: t, answers, at: Math.min(P.test.questions.length, t.questions.length - 1), preview: null, result: null };
    keep(P); clearInterval(waitTimer); drawRun(true); show('vRun');
  } catch (e) {
    clearInterval(waitTimer);
    P = { jd: P.jd, useResume: P.useResume }; keep(P); drawSetup(); show('vSetup'); msg('#setupMsg', e.message);
  } finally { claiming = false; }
}
$('#samePost').onclick = () => { P = { jd: P.jd, useResume: P.useResume }; keep(P); route(); if (!$('#vSetup').hidden) $('#start').click(); };
$('#copyPlan').onclick = async () => {
  const r = P.result;
  const text = `My ${r.role} interview plan (CareerKolam)\n\n` + r.plan.map((p) => `${p.day}: ${p.task}`).join('\n');
  try { await navigator.clipboard.writeText(text); msg('#repMsg', 'Plan copied.'); } catch { msg('#repMsg', 'Copying is blocked here. Select the plan and copy it instead.'); }
};

/* ---------- start ---------- */
drawKolam($('#waitKolam'), { n: 5, gap: 40, off: 20 });
fetch('/api/practice/status', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : status)).catch(() => status).then((s) => { status = s; route(); });
route();
