/**
 * Razorpay payments for CareerKolam, run as Cloudflare Pages Functions.
 * Prices live here on the server, never in the browser, so a visitor can't change what they pay.
 * Keys come from Cloudflare environment variables, set by the site owner in the dashboard:
 *   RAZORPAY_KEY_ID      the Key ID from Razorpay (rzp_test_... or rzp_live_...)
 *   RAZORPAY_KEY_SECRET  the Key Secret from Razorpay, saved as an encrypted secret
 *   PAID_PLANS           optional, comma separated plans on sale, default "pro" (also: pass, pack). The pass and the
 *                        AI interview pack also need what they include to be switched on: ANTHROPIC_API_KEY, PRACTICE_KV and LIVE_AI=on
 */
export const PLANS = {
  pro: { amount: 4900, days: 0, label: 'CareerKolam Pro templates' },
  pass: { amount: 14900, days: 30, label: 'CareerKolam Job Hunt Pass, 30 days' },
  pack: { amount: 4900, days: 90, label: 'CareerKolam AI interview pack, 3 interviews' },
};
const API = 'https://api.razorpay.com/v1';

export const enabled = (env) => !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
/** Never sell the pass or the interview pack while the AI behind them is switched off. */
const aiWorks = (env) => env.LIVE_AI === 'on' && !!(env.ANTHROPIC_API_KEY && env.PRACTICE_KV);
export const onSale = (env) => String(env.PAID_PLANS || 'pro').split(',').map((s) => s.trim()).filter((p) => PLANS[p] && (p === 'pro' || aiWorks(env)));

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', key, enc.encode(msg));
}
/** Constant-time compare of two strings. */
export function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Razorpay's checkout signature: HMAC-SHA256 of "order_id|payment_id" with the key secret, in hex. */
export async function checkSignature(secret, orderId, paymentId, signature) {
  if (!orderId || !paymentId || !signature) return false;
  return same(hex(await hmac(secret, `${orderId}|${paymentId}`)), String(signature));
}

/** Unlock token: base64url(JSON payload) + "." + base64url(HMAC). Signed with a key derived from the secret. */
export async function makeToken(secret, { plan, paymentId, paidAt = Date.now() }) {
  const days = PLANS[plan].days;
  const body = b64u(enc.encode(JSON.stringify({ p: plan, i: paymentId, x: days ? paidAt + days * 86400000 : 0 })));
  return body + '.' + b64u(await hmac('unlock:' + secret, body));
}
export async function readToken(secret, token, now = Date.now()) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig || !same(b64u(await hmac('unlock:' + secret, body)), sig)) return null;
  const t = JSON.parse(new TextDecoder().decode(unb64u(body)));
  return t.x && t.x < now ? null : t;
}

const auth = (env) => 'Basic ' + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
async function rzp(env, path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: { Authorization: auth(env), 'Content-Type': 'application/json', ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.description || `Razorpay error ${r.status}`);
  return j;
}

export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export async function createOrder(env, plan) {
  if (!enabled(env)) return json({ error: 'Payments are not set up yet.' }, 503);
  if (!onSale(env).includes(plan)) return json({ error: 'This plan is not on sale yet.' }, 400);
  const P = PLANS[plan];
  const order = await rzp(env, '/orders', { method: 'POST', body: JSON.stringify({ amount: P.amount, currency: 'INR', receipt: `ck_${plan}_${Date.now()}`, notes: { plan } }) });
  return json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: env.RAZORPAY_KEY_ID, label: P.label });
}

/** After checkout: check the signature, then ask Razorpay that the order is really paid in full. */
export async function verifyPayment(env, { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s }) {
  if (!enabled(env)) return json({ error: 'Payments are not set up yet.' }, 503);
  if (!(await checkSignature(env.RAZORPAY_KEY_SECRET, o, p, s))) return json({ error: 'The payment could not be verified.' }, 400);
  const order = await rzp(env, `/orders/${encodeURIComponent(o)}`);
  const plan = order.notes?.plan;
  if (!PLANS[plan] || order.status !== 'paid' || order.amount_paid < PLANS[plan].amount) return json({ error: 'The payment is not complete yet. If money left your account, email us with your payment ID.' }, 402);
  return json({ plan, token: await makeToken(env.RAZORPAY_KEY_SECRET, { plan, paymentId: p }) });
}

/** Restore on a new device from the payment ID in Razorpay's receipt email. */
export async function restorePayment(env, { paymentId }) {
  if (!enabled(env)) return json({ error: 'Payments are not set up yet.' }, 503);
  if (!/^pay_[A-Za-z0-9]{6,30}$/.test(String(paymentId || ''))) return json({ error: 'That doesn\'t look like a payment ID. It starts with pay_.' }, 400);
  const pay = await rzp(env, `/payments/${paymentId}`);
  if (pay.status !== 'captured' || !pay.order_id) return json({ error: 'That payment is not complete.' }, 402);
  const order = await rzp(env, `/orders/${encodeURIComponent(pay.order_id)}`);
  const plan = order.notes?.plan;
  if (!PLANS[plan] || order.status !== 'paid') return json({ error: 'That payment is not for CareerKolam.' }, 400);
  const paidAt = (pay.created_at || 0) * 1000;
  if (PLANS[plan].days && paidAt + PLANS[plan].days * 86400000 < Date.now()) return json({ error: 'That plan has ended.' }, 410);
  return json({ plan, token: await makeToken(env.RAZORPAY_KEY_SECRET, { plan, paymentId, paidAt }) });
}

/** Wrap a handler: parse JSON, turn thrown errors into a plain message. */
export const handle = (fn) => async ({ request, env }) => {
  try {
    const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
    return await fn(env, body);
  } catch (e) {
    return json({ error: 'Something went wrong with the payment service. Please try again in a minute.', detail: String(e?.message || e).slice(0, 200) }, 502);
  }
};
