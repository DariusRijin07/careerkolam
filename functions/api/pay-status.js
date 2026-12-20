import { enabled, onSale, json } from '../../server/pay.js';
// GET /api/pay-status: are payments set up, and which plans are on sale.
export const onRequestGet = ({ env }) => json({ enabled: enabled(env), plans: enabled(env) ? onSale(env) : [] });
