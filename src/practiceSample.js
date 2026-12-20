/** A worked example of a job practice report, shown before someone has the pass. Written for CareerKolam. */
export const SAMPLE_REPORT = {
  role: 'Junior Data Analyst', company: 'a Chennai analytics firm', readiness: 64,
  summary: 'Your SQL and project answers show real hands-on work, which is the hardest part to fake. Adding numbers and a clear structure to your scenario answers would lift you the most.',
  strengths: ['You explained the WHERE and HAVING difference correctly with your own example.', 'Your retail dashboard project shows you can clean messy data end to end.', 'Your closing question to the interviewer was thoughtful and specific.'],
  focus: [
    { area: 'Structure your scenario answers', why: 'Two answers jumped straight to tools without saying what you would check first.', how: 'Use three beats: what you would look at first, what you would do, and how you would know it worked.' },
    { area: 'Put numbers in every story', why: 'Your project answer said "a lot of data" and "faster reports".', how: 'Say "12,000 rows" and "from 2 hours to 15 minutes". Numbers make a story believable.' },
    { area: 'Statistics basics', why: 'The post lists basic statistics, and your answer on averages was unsure.', how: 'Revise mean, median, standard deviation and when an outlier changes each one.' },
  ],
  answers: [
    { q: 'Tell us about yourself and why this analyst role interests you.', kind: 'hr', skill: 'Communication', score: 7, answer: 'I am a final year AI and DS student. I like working with data and I did a dashboard project and an internship...', went_well: 'You named your degree, your project and your internship in under a minute.', improve: ['Open with the role you want, then back it up.', 'Name one tool and one result from your project.'], stronger_answer: 'I\'m a final-year B.Tech AI and Data Science student at ___. I\'m applying for the analyst role because I enjoy turning messy data into a clear answer. In my retail sales project I cleaned 12,000 rows in SQL and built a Power BI dashboard that showed three product lines brought 60% of revenue. During my internship at ___ I built weekly Excel reports for five managers. I\'d like to keep doing that kind of work here.' },
    { q: 'Sales in one region dropped 20% last month. What would you check first?', kind: 'scenario', skill: 'Problem solving', score: 5, answer: 'I would make a dashboard in Power BI and see the trend.', went_well: 'You thought of looking at the trend over time, which is the right instinct.', improve: ['Say what you would check before building anything: data errors, missing stores, returns.', 'Split the drop by product, store and week to find where it comes from.', 'End with how you would share what you found.'], stronger_answer: 'First I\'d check the data itself: are all stores reporting, and did returns or a pricing change get counted differently? Then I\'d split the drop by product, store and week to see where it sits. If one store or product explains most of it, I\'d look at what changed there. I\'d share a short summary with the one chart that shows the cause, and what we could check next.' },
  ],
  plan: [
    { day: 'Day 1', task: 'Rewrite your tell-me-about-yourself answer with one number in it, and say it out loud 3 times.' },
    { day: 'Day 2', task: 'Practise 10 SQL questions on GROUP BY, HAVING and JOINs on a free practice site.' },
    { day: 'Day 3', task: 'Revise mean, median and standard deviation with two small examples of your own.' },
    { day: 'Day 4', task: 'Write your two projects as short stories: problem, what you did, result with numbers.' },
    { day: 'Day 5', task: 'Answer two scenario questions using the check, do, measure structure.' },
    { day: 'Day 6', task: 'Read the company\'s website and note two things to ask them.' },
    { day: 'Day 7', task: 'Take a new practice test for this post and compare your score.' },
  ],
  keywords: ['SQL', 'Power BI', 'Excel', 'Data cleaning', 'Statistics', 'Stakeholders', 'Dashboards', 'Insights'],
};
