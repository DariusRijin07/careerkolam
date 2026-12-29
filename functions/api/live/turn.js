import { turnLive } from '../../../server/live.js';
import { handlePractice } from '../../../server/practice.js';
// POST /api/live/turn {sid, i, answer}: a spoken reaction and one follow-up.
export const onRequestPost = handlePractice(turnLive);
