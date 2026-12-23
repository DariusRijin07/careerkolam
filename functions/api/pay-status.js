import { enabled, onSale, mode, json } from '../../server/pay.js';
// GET /api/pay-status: are payments set up, which plans are on sale, and test or live mode.
export const onRequestGet = ({ env }) => json(enabled(env) ? { enabled: true, mode: mode(env), plans: onSale(env) } : { enabled: false, plans: [] });
