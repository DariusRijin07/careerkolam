import { makeQuestions, handlePractice } from '../../../server/practice.js';
// POST /api/practice/questions {token, jd, about?}: questions written for this job post.
export const onRequestPost = handlePractice(makeQuestions);
