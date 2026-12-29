/**
 * Speaking and listening with the browser's own voices and speech recognition, wrapped so the
 * interview can simply await them. Handles the usual browser quirks: long lines cut off mid-way,
 * "finished" events that never come, recognition that stops by itself, repeated words on Android.
 */
const G = globalThis;
const SR = G.SpeechRecognition || G.webkitSpeechRecognition;
export const canListen = !!SR;
const synth = G.speechSynthesis;

/* ---------- speaking ---------- */
let muted = false, silent = !synth, turn = 0;
/** Pick the most natural English voice, Indian English first. */
export function pickVoice(voices) {
  const lang = (v) => v.lang.replace('_', '-').toLowerCase();
  const rank = (v) => (lang(v) === 'en-in' ? 100 : lang(v) === 'en-gb' ? 40 : lang(v).startsWith('en') ? 30 : -1000)
    + (/natural|neural|premium|enhanced|online/i.test(v.name) ? 20 : 0) + (/google/i.test(v.name) ? 8 : 0) - (/espeak|compact|novelty/i.test(v.name) ? 25 : 0);
  return [...voices].filter((v) => rank(v) > 0).sort((a, b) => rank(b) - rank(a))[0] || null;
}
/** Call inside the click that starts the interview: phones only allow speech after a tap. */
export function prime() {
  if (!synth) return;
  synth.cancel(); synth.getVoices();
  const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u);
}
export const hush = () => { turn++; synth?.cancel(); };
export const setMuted = (m) => { muted = m; if (m) hush(); };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Say something. Resolves when it's finished, stopped by hush(), or clearly not going to play. */
export async function speak(text) {
  hush();
  const mine = turn;
  // Short pieces, because some Chrome voices stop after about 15 seconds.
  for (const part of text.match(/[^.?!]+[.?!]+["”]?|[^.?!]+$/g) || []) {
    if (mine !== turn) return;
    if (muted || silent) { await sleep(muted ? 0 : Math.min(2500, part.length * 25)); continue; }
    await new Promise((done) => {
      const u = new SpeechSynthesisUtterance(part.trim());
      const v = pickVoice(synth.getVoices());
      if (v) u.voice = v;
      u.lang = v?.lang || 'en-IN'; u.rate = 1;
      let began = false, over = false;
      const stop = () => { if (over) return; over = true; clearTimeout(t1); clearTimeout(t2); clearInterval(poll); done(); };
      const t1 = setTimeout(() => { if (!began) { silent = true; synth.cancel(); stop(); } }, 3500);
      const t2 = setTimeout(stop, 4000 + part.length * 130);
      const poll = setInterval(() => { if (mine !== turn) stop(); }, 100);
      u.onstart = () => { began = true; };
      u.onend = stop;
      // No working voice on this device: show the words at reading speed instead.
      u.onerror = (e) => { if (!began && !/interrupted|canceled/.test(e.error)) silent = true; stop(); };
      speak.last = u; // keeps the utterance alive: Chrome can drop it, and its events, otherwise
      synth.speak(u);
    });
  }
}

/* ---------- listening ---------- */
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const glue = (a, b) => [a, b].map((s) => s.trim()).filter(Boolean).join(' ');
/** Join recognition results. Android sends "I", "I am", "I am a" as separate results: keep the longest. */
export function joinResults(list) {
  const out = [];
  for (const s of list) {
    const t = s.trim(), prev = out.at(-1);
    if (!t) continue;
    if (prev && norm(t).startsWith(norm(prev)) && norm(prev)) out[out.length - 1] = t; else out.push(t);
  }
  return out.join(' ');
}

/** Keep listening until stop(). onText gets everything heard so far; onError means it can't go on. */
export function listen({ onText, onError }) {
  let on = true, done = '', rec = null, bad = 0, timer = 0;
  const android = /Android/i.test(navigator.userAgent);
  const fail = (code) => { if (on) { on = false; onError(code); } };
  const boot = () => {
    let seg = '', ended = false;
    const began = Date.now();
    rec = new SR();
    rec.lang = 'en-IN'; rec.interimResults = true; rec.continuous = !android;
    rec.onresult = (e) => { if (!on) return; bad = 0; seg = joinResults([...e.results].map((r) => r[0].transcript)); onText(glue(done, seg)); };
    rec.onerror = (e) => { if (/not-allowed|audio-capture|language-not-supported/.test(e.error)) fail(e.error); else if (e.error === 'network') bad++; };
    rec.onend = () => {
      if (ended) return;
      ended = true; done = glue(done, seg);
      if (!on) return;
      if (!seg && Date.now() - began < 400) bad++;
      if (bad >= 4) { fail('network'); return; }
      timer = setTimeout(boot, bad ? 400 * bad : 80);
    };
    try { rec.start(); } catch { bad++; rec.onend(); }
  };
  boot();
  return { stop() { on = false; clearTimeout(timer); try { rec.abort(); } catch { /* already stopped */ } } };
}
