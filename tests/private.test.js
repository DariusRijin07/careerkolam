import { describe, it, expect } from 'vitest';
import { onRequest } from '../private/_middleware.js';
import { liveStatus } from '../server/live.js';

const kv = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, list: async () => ({ list_complete: true, keys: [{ metadata: { what: 'Interview ab<c', model: 'claude-sonnet-5-5', in: 1000, out: 1000 } }] }) }; };
const env = (o) => ({ SITE_PASSWORD: 'correct horse battery', RAZORPAY_KEY_SECRET: 's'.repeat(40), PRACTICE_KV: kv(), ANTHROPIC_API_KEY: 'k', LIVE_AI: 'on', ...o });
const go = (e, path, init = {}) => onRequest({ env: e, request: new Request('https://x.dev' + path, init), next: async () => new Response('SECRET PAGE') });
const enter = (e, password) => go(e, '/private/login', { method: 'POST', body: new URLSearchParams({ password }) });

describe('private test site lock', () => {
  it('serves nothing without the password, and stays shut until it is set up', async () => {
    for (const e of [env(), env({ SITE_PASSWORD: undefined }), env({ SITE_PASSWORD: 'short' }), env({ RAZORPAY_KEY_SECRET: undefined })]) for (const p of ['/', '/interview/', '/assets/a.js', '/private/', '/api/live/start']) {
      const r = await go(e, p); expect([401, 503]).toContain(r.status); expect(await r.text()).not.toMatch(/SECRET PAGE|Interview ab/);
    }
    const forged = await go(env(), '/', { headers: { Cookie: `__Host-ck_owner=${Date.now() + 1e9}.abc` } });
    expect(forged.status).toBe(401);
    expect((await enter(env({ SITE_PASSWORD: '' }), '')).status).toBe(503);
  });

  it('opens with the password, hands over a pass, and shows the costs', async () => {
    const e = env(), r = await enter(e, 'correct horse battery'), html = await r.text();
    const Cookie = r.headers.get('Set-Cookie').split(';')[0], token = html.match(/\['([^']+)'\]/)[1];
    expect(r.headers.get('Set-Cookie')).toMatch(/HttpOnly; Secure/);
    const p = await go(e, '/', { headers: { Cookie } });
    expect(await p.text()).toBe('SECRET PAGE'); expect(p.headers.get('X-Robots-Tag')).toMatch(/noindex/);
    expect((await (await liveStatus(e, { tokens: [token] })).json()).left).toBe(5);
    const c = await (await go(e, '/private/', { headers: { Cookie } })).text();
    expect(c).toContain('₹1.12'); expect(c).not.toContain('ab<c');
    expect((await go(env({ SITE_PASSWORD: 'another long password' }), '/', { headers: { Cookie } })).status).toBe(401);
  });

  it('stops guessing after 10 wrong passwords', async () => {
    const e = env();
    for (let i = 0; i < 10; i++) expect((await enter(e, 'nope')).status).toBe(401);
    expect((await enter(e, 'correct horse battery')).status).toBe(429);
  });
});
