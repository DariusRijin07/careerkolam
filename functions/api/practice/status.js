import { practiceReady, freeReady, perPass, json } from '../../../server/practice.js';
import { onSale } from '../../../server/pay.js';
// GET /api/practice/status: is job practice switched on, and is the pass on sale.
export const onRequestGet = ({ env }) => json({ enabled: practiceReady(env), passOnSale: practiceReady(env) && onSale(env).includes('pass'), perPass: perPass(env), free: freeReady(env) });
