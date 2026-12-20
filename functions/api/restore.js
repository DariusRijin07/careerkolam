import { restorePayment, handle } from '../../server/pay.js';
// POST /api/restore {paymentId}: unlock again on another device.
export const onRequestPost = handle(restorePayment);
