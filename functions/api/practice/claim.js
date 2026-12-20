import { claimTest, handlePractice } from '../../../server/practice.js';
// POST /api/practice/claim {token, testId}: after buying the pass, open all questions of a free preview.
export const onRequestPost = handlePractice(claimTest);
