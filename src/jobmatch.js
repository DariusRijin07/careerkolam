// Job match page: compare the saved resume with a pasted job post.
import './common.js';
import { esc, lines } from './utils.js';
import { SAMPLE_JD, load, save as persist } from './state.js';
import { model } from './resume.js';
import { analyseJob } from './jobcheck.js';
import { STORAGE_KEY } from './config.js';
import { postBox } from './postbox.js';
import { $, dotLi, ring, msg, onOtherTabSave } from './ui.js';

let S = load();
const save = () => persist(S);

function who() {
  const name = S.p.name.trim();
  const whose = S.sample ? 'the sample resume' : name ? `${name}'s resume` : 'your resume';
  $('#ckWho').innerHTML = `Checking ${esc(whose)}. <a href="/build/">Edit it in the builder</a>.`;
}

function drawCheck() {
  const o = $('#ckOut');
  const r = analyseJob(S, model(S));
  if (r.empty) {
    o.innerHTML = `<div class="score">${ring(0)}<div><h3>Your match shows here</h3><p class="mini">You'll get a match score, the must-have and nice-to-have skills, what your resume is missing, and checks on marks, batch and location.</p></div></div>`;
    return;
  }
  const chips = (a) => a.map((x) => `<button type="button" data-addsk="${esc(x.name)}">+ ${esc(x.name)}</button>`).join('');
  const showTitle = r.title && r.title.toLowerCase() !== S.p.role.trim().toLowerCase();
  o.innerHTML = `<div class="score">${ring(r.pct)}<div><h3>${esc(r.verdict)}</h3><p class="mini">${r.hit.length} of ${r.found.length} skills in this post show on your resume. Must-haves count double.</p>${showTitle ? `<button class="btn ghost" type="button" id="useTitle" data-t="${esc(r.title)}">Use “${esc(r.title)}” as my target role</button>` : ''}</div></div>
 ${r.mustMiss.length ? `<p class="kwh">Must-haves missing. Add only the ones you really have.</p><div class="kw">${chips(r.mustMiss)}</div>` : ''}
 ${r.niceMiss.length ? `<p class="kwh">Nice to have, missing</p><div class="kw">${chips(r.niceMiss)}</div>` : ''}
 ${r.hit.length ? `<p class="kwh">Already on your resume</p><div class="kw">${r.hit.map((x) => `<span class="ok">${esc(x.name)}</span>`).join('')}</div>` : ''}
 ${r.repeated.length ? `<p class="kwh">Words the post repeats that your resume doesn't use</p><div class="kw">${r.repeated.map(([k, c]) => `<span>${esc(k)} ×${c}</span>`).join('')}</div>` : ''}
 ${r.notes.length ? `<div class="notes"><ul>${r.notes.map(([y, t]) => dotLi(y, t)).join('')}</ul></div>` : ''}
 ${r.mustMiss.length ? `<p class="note">Tip: if you have ${esc(r.mustMiss.slice(0, 2).map((x) => x.name).join(' or '))}, show it in a project point too, not just in Skills.</p>` : ''}
 <p class="status" id="ckMsg" role="status"></p>`;
}

const box = postBox($('#jd'));
function draw() { who(); drawCheck(); }

$('#jd').addEventListener('input', (e) => { S.jd = e.target.value; save(); drawCheck(); });

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.id === 'useTitle') {
    S.p.role = t.dataset.t; S.sample = false; save(); draw();
    msg('#ckMsg', 'Target role set to ' + S.p.role + '. It shows on your resume in the builder.');
    return;
  }
  if (t.dataset.addsk) {
    const s = t.dataset.addsk, ls = lines(S.skills);
    if (ls.length) ls[ls.length - 1] += /[:,]\s*$/.test(ls.at(-1)) ? ' ' + s : ', ' + s;
    else ls.push(s);
    S.skills = ls.join('\n'); S.sample = false; save(); draw();
    msg('#ckMsg', s + ' added to your Skills.');
  }
});

$('#sampleJd').onclick = () => { S.jd = SAMPLE_JD; $('#jd').value = S.jd; box.refresh(); save(); drawCheck(); };
$('#clearJd').onclick = () => { S.jd = ''; $('#jd').value = ''; box.refresh(); save(); drawCheck(); };

// The builder may change the resume in another tab.
onOtherTabSave(STORAGE_KEY, () => { S = load(); $('#jd').value = S.jd || ''; box.refresh(); draw(); });
$('#jd').value = S.jd || '';
box.refresh();
draw();
