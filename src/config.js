/**
 * Payments switch on by themselves once the site owner adds RAZORPAY_KEY_ID and
 * RAZORPAY_KEY_SECRET in Cloudflare (see README). The prices that are charged live on the
 * server in server/pay.js; these numbers are only for the buttons.
 */
export const PRO_PRICE_INR = 49;
/** Job Hunt Pass: 30 days, no auto-renewal. Preview only while payments are off. */
export const PASS_PRICE_INR = 149;
/** AI interview pack: one payment, no auto-renewal. The server's limit is LIVE_PER_PACK. */
export const PACK_PRICE_INR = 49;
export const PACK_INTERVIEWS = 3;
export const PASS_DAYS = 30;
export const STORAGE_KEY = 'careerkolam.v1';
