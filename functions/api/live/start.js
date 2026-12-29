import { startLive } from '../../../server/live.js';
import { handlePractice } from '../../../server/practice.js';
// POST /api/live/start {role, questions}: start an AI-coached live interview.
export const onRequestPost = handlePractice(startLive);
