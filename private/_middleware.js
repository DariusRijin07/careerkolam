/**
 * The lock on the owner's private test site. Only scripts/stage-private.mjs puts this file into a deployment,
 * so the live site never runs it. Nothing is served, page or API, without the password, and it stays shut
 * until its secrets are set. Signing in also hands the browser a signed Job Hunt Pass, which is what
 * unlocks the paid features; the API checks that pass itself as well.
 */
import { hmac, same, b64u, makeToken } from '../server/pay.js';

const COOKIE = '__Host-ck_owner', DAYS = 90, MAX_TRIES = 10;
const ready = (env) => String(env.SITE_PASSWORD || '').length >= 12 && String(env.RAZORPAY_KEY_SECRET || '').length >= 32 && !!env.PRACTICE_KV;
const sign = async (env, msg) => b64u(await hmac(`owner:${env.RAZORPAY_KEY_SECRET}:${env.SITE_PASSWORD}`, msg));

export async function signedIn(env, request, now = Date.now()) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([\\w-]+)`));
  return !!m && Number(m[1]) > now && same(await sign(env, m[1]), m[2]);
}

const HEAD = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff' };
function page(body, status = 200, { nonce = '', headers = {} } = {}) {
  const csp = `default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'${nonce ? `; script-src 'nonce-${nonce}'` : ''}`;
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CareerKolam private</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:17px/1.5 system-ui,sans-serif;background:#f1f1f6;color:#1d1d1f}main{box-sizing:border-box;width:min(560px,100% - 32px);margin:24px 0;padding:28px;border-radius:24px;background:#fff}h1{margin:0 0 6px;font-size:26px;line-height:1.2}p{margin:0 0 16px;color:#5f6066}label{font-weight:600}input,button{box-sizing:border-box;width:100%;min-height:50px;margin-top:8px;padding:0 16px;border-radius:14px;font:inherit}input{border:1px solid #b9bbc4}button{border:0;background:#0a7f63;color:#fff;font-weight:650}.bad{color:#b3261e}table{width:100%;border-collapse:collapse;font-size:15px}td,th{padding:8px 4px;text-align:left;border-bottom:1px solid #e3e4ea}td:not(:first-child),th:not(:first-child){text-align:right}a{color:#0a7f63}</style><main>${body}</main></html>`, { status, headers: { ...HEAD, 'Content-Security-Policy': csp, ...headers } });
}
const form = (msg = '', status = 401) => page(`<h1>Private test site</h1><p>Only the owner can open this.</p>${msg ? `<p class="bad" role="alert">${msg}</p>` : ''}
<form method="post" action="/private/login"><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" required autofocus><button>Open the site</button></form>`, status);

async function login(env, request) {
  const day = new Date().toISOString().slice(0, 10), who = b64u(await hmac(env.RAZORPAY_KEY_SECRET, `${day}:${request.headers.get('CF-Connecting-IP') || ''}`)).slice(0, 20);
  const key = `tries:${day}:${who}`, tries = Number(await env.PRACTICE_KV.get(key)) || 0;
  if (tries >= MAX_TRIES) return form('Too many wrong passwords. Try again tomorrow.', 429);
  const given = String((await request.formData().catch(() => new FormData())).get('password') || '');
  if (!same(await sign(env, `pw:${given}`), await sign(env, `pw:${env.SITE_PASSWORD}`))) {
    await env.PRACTICE_KV.put(key, String(tries + 1), { expirationTtl: 2 * 86400 });
    return form('That password isn\'t right.');
  }
  const until = Date.now() + DAYS * 86400000;
  // A pass that lasts as long as the sign-in. The same ID each time, so the limits aren't reset by signing in again.
  const token = await makeToken(env.RAZORPAY_KEY_SECRET, { plan: 'pass', paymentId: 'owner', paidAt: until - 30 * 86400000 });
  const nonce = b64u(crypto.getRandomValues(new Uint8Array(16)));
  return page(`<h1>You're in</h1><p>Everything is unlocked on this device. <a href="/">Open the site</a></p><script nonce="${nonce}">try{localStorage.setItem('careerkolam.unlock.v1',JSON.stringify(['${token}']))}catch(e){}location.replace('/')</script>`, 200, { nonce, headers: { 'Set-Cookie': `${COOKIE}=${until}.${await sign(env, String(until))}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
}

/* ---------- what the AI calls cost ---------- */
// US dollars per million tokens in and out (platform.claude.com pricing, December 2026), and rupees per dollar.
const PRICE = { 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] }, INR = 93;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
async function costs(env) {
  const rows = new Map();
  for (let cursor; ;) {
    const l = await env.PRACTICE_KV.list({ prefix: 'usage:', cursor });
    for (const { metadata: m } of l.keys) {
      if (!m) continue;
      const r = rows.get(m.what) || { calls: 0, in: 0, out: 0, usd: 0 }, p = PRICE[m.model] || PRICE['claude-sonnet-5-5'];
      r.calls++; r.in += m.in; r.out += m.out; r.usd += (m.in * p[0] + m.out * p[1]) / 1e6;
      rows.delete(m.what); rows.set(m.what, r); // newest last
    }
    if (l.list_complete) break;
    cursor = l.cursor;
  }
  const inr = (usd) => `₹${(usd * INR).toFixed(2)}`, all = [...rows.values()].reduce((s, r) => s + r.usd, 0);
  return page(`<h1>What the AI has cost</h1><p>${rows.size ? `${inr(all)} ($${all.toFixed(3)}) in the last 90 days, at ₹${INR} to the dollar and before tax. The Claude Console has the exact bill.` : 'No AI calls yet. Do an interview with the AI coach, then come back.'}</p>
${rows.size ? `<table><tr><th>What</th><th>Calls</th><th>Tokens in / out</th><th>Cost</th></tr>${[...rows].reverse().map(([k, r]) => `<tr><td>${esc(k)}</td><td>${r.calls}</td><td>${r.in} / ${r.out}</td><td>${inr(r.usd)}</td></tr>`).join('')}</table>` : ''}<p style="margin-top:16px"><a href="/">Back to the site</a></p>`);
}

export async function onRequest({ request, env, next }) {
  const path = new URL(request.url).pathname;
  if (!ready(env)) return page('<h1>Private test site</h1><p>This site is locked. Its password hasn\'t been set up yet.</p>', 503);
  if (path === '/private/login' && request.method === 'POST') return login(env, request);
  if (!(await signedIn(env, request))) return path.startsWith('/api/') ? new Response('{"error":"Sign in first."}', { status: 401, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }) : form();
  if (path === '/private' || path.startsWith('/private/')) return costs(env);
  const r = await next(), out = new Response(r.body, r);
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  out.headers.set('Cache-Control', 'private, no-cache');
  return out;
}
