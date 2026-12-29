// Browser side of payments. Razorpay's checkout opens in a popup on our page; the server
// (functions/api) sets the price, checks the payment and returns an unlock token.
const KEY = 'careerkolam.unlock.v1';
const CHECKOUT = 'https://checkout.razorpay.com/v1/checkout.js';

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ } };

/** Read a token's payload (the server signed it; here we only need the plan and end date). */
export function payload(token) {
  try { return JSON.parse(atob(String(token).split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return null; }
}
/** Has this browser unlocked a plan? The Job Hunt Pass includes the Pro templates. */
export function unlocked(plan, now = Date.now(), list = read()) {
  return list.map(payload).some((t) => t && (!t.x || t.x > now) && (t.p === plan || (plan === 'pro' && t.p === 'pass')));
}
/** The newest live token that covers a plan, to send to the server. */
export function tokenFor(plan, now = Date.now(), list = read()) {
  return [...list].reverse().find((t) => { const p = payload(t); return p && (!p.x || p.x > now) && p.p === plan; }) || '';
}
/** Every live token for these plans, for the server to count what is left. */
export function tokensFor(plans, now = Date.now(), list = read()) {
  return list.filter((t) => { const p = payload(t); return p && (!p.x || p.x > now) && plans.includes(p.p); });
}
export function keepToken(token) { const l = read().filter((t) => t !== token); l.push(token); write(l); }

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'The payment service did not answer. Please try again.');
  return j;
}

export async function payStatus() {
  try { const r = await fetch('/api/pay-status', { cache: 'no-store' }); return r.ok ? await r.json() : { enabled: false, plans: [] }; } catch { return { enabled: false, plans: [] }; }
}

let loading;
const loadCheckout = () => (loading ||= new Promise((ok, no) => {
  if (window.Razorpay) return ok();
  const s = Object.assign(document.createElement('script'), { src: CHECKOUT, async: true });
  s.onload = ok; s.onerror = () => { loading = null; no(new Error('Could not load the payment window. Check your connection and try again.')); };
  document.head.append(s);
}));

/**
 * Buy a plan. Resolves with the plan once the server has verified the payment, rejects with
 * a readable message, or with { closed: true } if the visitor closed the window.
 */
export async function buy(plan, prefill = {}) {
  await loadCheckout();
  const o = await post('/api/order', { plan });
  return new Promise((ok, no) => {
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency,
      name: 'CareerKolam', description: o.label,
      prefill: { name: prefill.name || '', email: prefill.email || '', contact: prefill.phone || '' },
      theme: { color: '#0a7f63' },
      handler: async (res) => {
        try { const v = await post('/api/verify', res); keepToken(v.token); ok(v.plan); } catch (e) { no(e); }
      },
      modal: { ondismiss: () => no({ closed: true }) },
    });
    rzp.on('payment.failed', (r) => no(new Error(r?.error?.description || 'The payment failed. No money was taken.')));
    rzp.open();
  });
}

export async function restore(paymentId) {
  const v = await post('/api/restore', { paymentId: String(paymentId).trim() });
  keepToken(v.token);
  return v.plan;
}
