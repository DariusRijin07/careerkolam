import { createOrder, handle } from '../../server/pay.js';
// POST /api/order {plan}: create a Razorpay order at the server's price.
export const onRequestPost = handle((env, body) => createOrder(env, String(body.plan || '')));
