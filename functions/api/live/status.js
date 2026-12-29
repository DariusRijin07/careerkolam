import { liveReady } from '../../../server/live.js';
import { json } from '../../../server/practice.js';
// GET /api/live/status: is the AI coach switched on for the live interview.
export const onRequestGet = ({ env }) => json({ ai: liveReady(env) });
