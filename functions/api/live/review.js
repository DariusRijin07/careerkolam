import { reviewLive } from '../../../server/live.js';
import { handlePractice } from '../../../server/practice.js';
// POST /api/live/review {sid, turns}: ratings and suggestions.
export const onRequestPost = handlePractice(reviewLive);
