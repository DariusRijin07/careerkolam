// The box people give a job post (or an old resume) to: drop, choose, snap or paste.
// postBox(textarea) wraps an existing textarea. The words land in that textarea and fire its
// 'input' event, so a page's own code keeps working without knowing about files.
import './postbox.css';
import { ACCEPT, readFile } from './readfile.js';

const COPY = {
  job: { title: 'Show us the job', sub: 'A screenshot, a PDF, a Word file or copied text all work.', type: 'Or type or paste the job post here' },
  resume: { title: 'Bring your old resume', sub: 'A PDF, a Word file, a photo or copied text all work.', type: 'Or paste your resume, LinkedIn About or notes here' },
};
const MAX_FILES = 5;

/** `found(text)` can return a line about what was spotted in the text. */
export function postBox(ta, { kind = 'job', found } = {}) {
  const t = COPY[kind];
  const box = document.createElement('div');
  box.className = 'pbox';
  box.innerHTML = `<div class="pdrop">
<div class="pfan" aria-hidden="true"><i>JPG</i><i>PDF</i><i>Word</i><span class="pscan"></span></div>
<div class="pwords"><b>${t.title}</b><span class="psub">${t.sub}</span></div>
<div class="pbtns"><button class="btn acc" type="button" data-p="file">Choose a photo or file</button><button class="btn line" type="button" data-p="paste">Paste</button><button class="btn line" type="button" data-p="stop" hidden>Stop</button></div>
<input class="vh" type="file" accept="${ACCEPT}" multiple tabindex="-1" aria-hidden="true">
</div>
<p class="pmsg" role="status"></p><p class="pfound" hidden></p>`;
  ta.before(box);
  ta.placeholder = t.type;
  box.querySelector('.pmsg').after(ta);
  const q = (s) => box.querySelector(s);
  const input = q('input[type=file]'), msg = q('.pmsg'), sub = q('.psub'), fan = q('.pfan');
  let job = null; // the read in progress

  const state = () => {
    box.dataset.state = job ? 'reading' : ta.value.trim() ? 'full' : 'empty';
    q('[data-p=file]').textContent = box.dataset.state === 'full' ? 'Use another file' : 'Choose a photo or file';
    q('[data-p=file]').hidden = q('[data-p=paste]').hidden = !!job;
    q('[data-p=stop]').hidden = !job;
    const f = !job && found ? found(ta.value) : '';
    q('.pfound').hidden = !f; q('.pfound').textContent = f || '';
  };
  const put = (text) => { ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); state(); };
  /** Fill the box, with a way back if there was something in it. */
  function fill(text, note) {
    const old = ta.value;
    put(text);
    ta.scrollTop = 0;
    msg.textContent = note;
    if (!old.trim()) return;
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn ghost', textContent: 'Undo' });
    b.onclick = () => { put(old); msg.textContent = 'Put back.'; };
    msg.append(' ', b);
  }

  async function read(files) {
    files = [...files].slice(0, MAX_FILES);
    if (!files.length || job) return;
    const me = job = new AbortController();
    const pic = files.find((f) => /^image\//.test(f.type)), url = pic ? URL.createObjectURL(pic) : '';
    fan.style.setProperty('--pic', url ? `url("${url}")` : 'none');
    fan.classList.toggle('haspic', !!url);
    msg.textContent = '';
    state();
    const texts = [], bad = [];
    for (const [i, f] of files.entries()) {
      const step = (what, part) => {
        if (job !== me) return;
        const all = (i + part) / files.length;
        box.style.setProperty('--done', all);
        sub.textContent = `${what}, ${Math.round(all * 100)}%`;
      };
      step('Opening it', 0);
      try { texts.push(await readFile(f, { onStep: step, signal: me.signal })); }
      catch (e) { if (me.signal.aborted) break; bad.push(files.length > 1 ? `${f.name}: ${e.message}` : e.message); }
    }
    if (url) URL.revokeObjectURL(url);
    fan.classList.remove('haspic');
    if (job !== me) return; // stopped
    job = null;
    sub.textContent = t.sub;
    if (texts.length) fill(texts.join('\n\n'), `Read from ${files.length > 1 ? `${texts.length} of ${files.length} files` : files[0].name}. Check that it looks right.${bad.length ? ` ${bad[0]}` : ''}`);
    else { msg.textContent = bad[0]; state(); }
  }

  async function paste() {
    try {
      if (navigator.clipboard.read) {
        for (const it of await navigator.clipboard.read()) {
          const img = it.types.find((x) => x.startsWith('image/'));
          if (img && !it.types.includes('text/plain')) { read([new File([await it.getType(img)], 'your screenshot', { type: img })]); return; }
        }
      }
      const text = (await navigator.clipboard.readText()).trim();
      if (text) { fill(text, 'Pasted.'); return; }
      msg.textContent = 'Nothing copied yet. Copy the text first, then press Paste.';
    } catch {
      ta.focus();
      msg.textContent = 'Press and hold in the box below, then choose Paste.';
    }
  }

  q('[data-p=file]').onclick = () => input.click();
  q('[data-p=paste]').onclick = paste;
  q('[data-p=stop]').onclick = () => { job?.abort(); job = null; sub.textContent = t.sub; msg.textContent = 'Stopped.'; state(); };
  input.onchange = () => { read(input.files); input.value = ''; };
  input.addEventListener('input', (e) => e.stopPropagation());
  ta.addEventListener('input', state);
  // A copied screenshot pasted straight into the text box
  ta.addEventListener('paste', (e) => { const f = [...e.clipboardData.files]; if (f.length && !e.clipboardData.getData('text/plain')) { e.preventDefault(); read(f); } });
  const over = (on) => box.classList.toggle('over', on);
  const isFile = (e) => e.dataTransfer?.types.includes('Files');
  box.addEventListener('dragover', (e) => { if (isFile(e)) { e.preventDefault(); over(true); } });
  box.addEventListener('dragleave', (e) => { if (!box.contains(e.relatedTarget)) over(false); });
  box.addEventListener('drop', (e) => { if (isFile(e)) { e.preventDefault(); over(false); read(e.dataTransfer.files); } });
  state();
  // For pages that set the textarea themselves (sample, clear, another tab)
  return { refresh: () => { if (!job) msg.textContent = ''; state(); } };
}
