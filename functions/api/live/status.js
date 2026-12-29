import { liveStatus } from '../../../server/live.js';
import { handlePractice } from '../../../server/practice.js';
// POST /api/live/status {token}: is the AI coach on, and how many AI interviews this pass has left.
export const onRequestPost = handlePractice(liveStatus);
