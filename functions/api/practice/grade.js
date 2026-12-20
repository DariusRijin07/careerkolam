import { gradeAnswers, handlePractice } from '../../../server/practice.js';
// POST /api/practice/grade {token, testId, answers}: readiness score and suggestions.
export const onRequestPost = handlePractice(gradeAnswers);
