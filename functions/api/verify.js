import { verifyPayment, handle } from '../../server/pay.js';
// POST /api/verify {razorpay_order_id, razorpay_payment_id, razorpay_signature}: check and unlock.
export const onRequestPost = handle(verifyPayment);
