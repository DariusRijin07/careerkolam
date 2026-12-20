/**
 * Starter question bank for interview practice. Every question and answer here was written
 * for CareerKolam. Topics follow the common sections of campus and off-campus fresher tests
 * (aptitude, reasoning, verbal), plus basics for data and software roles.
 * Each question: q = question, o = four options with the correct one FIRST, why = explanation.
 * Options are shuffled when a test is made, so the order here never shows.
 */
export const TOPICS = [
  {
    id: 'quant', name: 'Quantitative aptitude', ta: 'கணிதம்',
    qs: [
      { q: 'A shirt marked ₹800 is sold at a 15% discount. What is the selling price?', o: ['₹680', '₹665', '₹700', '₹720'], why: '15% of 800 is 120, and 800 − 120 = 680.' },
      { q: 'A 240 m long train passes a pole in 12 seconds. What is its speed in km/h?', o: ['72 km/h', '60 km/h', '80 km/h', '20 km/h'], why: '240 ÷ 12 = 20 m/s, and 20 × 18/5 = 72 km/h.' },
      { q: 'The ages of A and B are in the ratio 3 : 5 and add up to 48. How old is B?', o: ['30', '18', '24', '32'], why: '3 + 5 = 8 parts, so one part is 48 ÷ 8 = 6. B is 5 × 6 = 30.' },
      { q: 'What is the simple interest on ₹5,000 at 8% a year for 3 years?', o: ['₹1,200', '₹1,000', '₹1,250', '₹400'], why: 'Simple interest = P × R × T ÷ 100 = 5000 × 8 × 3 ÷ 100 = 1,200.' },
      { q: '12 workers finish a job in 10 days. How many days will 15 workers take?', o: ['8 days', '12 days', '9 days', '7.5 days'], why: 'The job is 12 × 10 = 120 worker-days, and 120 ÷ 15 = 8.' },
      { q: 'The average of 5 numbers is 24. After one is removed, the average of the other 4 is 22. Which number was removed?', o: ['32', '30', '28', '26'], why: 'Total before: 5 × 24 = 120. Total after: 4 × 22 = 88. Removed: 120 − 88 = 32.' },
      { q: 'An item bought for ₹400 is sold for ₹460. What is the profit percentage?', o: ['15%', '12%', '60%', '13%'], why: 'Profit is 60, and 60 ÷ 400 × 100 = 15%.' },
      { q: 'Pipe A fills a tank in 6 hours and pipe B in 3 hours. How long do both take together?', o: ['2 hours', '4.5 hours', '3 hours', '1.5 hours'], why: 'Together they fill 1/6 + 1/3 = 1/2 of the tank each hour, so 2 hours.' },
      { q: 'What is 35% of 240?', o: ['84', '76', '96', '72'], why: '10% of 240 is 24, so 35% is 24 × 3.5 = 84.' },
      { q: 'Two dice are thrown. What is the probability that the numbers add up to 7?', o: ['1/6', '1/12', '7/36', '1/9'], why: '6 of the 36 outcomes add to 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). 6/36 = 1/6.' },
    ],
  },
  {
    id: 'logic', name: 'Logical reasoning', ta: 'தர்க்கம்',
    qs: [
      { q: 'What comes next: 3, 6, 12, 24, ?', o: ['48', '36', '30', '42'], why: 'Each number is double the one before.' },
      { q: 'What comes next: 2, 5, 10, 17, 26, ?', o: ['37', '35', '36', '39'], why: 'The numbers are n² + 1: 1+1, 4+1, 9+1, 16+1, 25+1, then 36+1 = 37.' },
      { q: 'If CAT is written as DBU, how is DOG written?', o: ['EPH', 'ENF', 'DPH', 'EOH'], why: 'Each letter moves one step forward: D→E, O→P, G→H.' },
      { q: 'All roses are flowers. Some flowers fade quickly. Does it follow that some roses fade quickly?', o: ['Cannot be determined', 'Yes, definitely', 'No, definitely not', 'Only if all flowers fade'], why: 'The flowers that fade quickly may or may not include roses, so it cannot be decided.' },
      { q: 'Ravi walks 4 km north, turns right and walks 3 km. How far is he from where he started?', o: ['5 km', '7 km', '1 km', '6 km'], why: 'The two walks form a right angle, so the distance is √(4² + 3²) = 5 km.' },
      { q: 'Pointing to a man, Meena says, "He is the son of my mother\'s only brother." How is the man related to Meena?', o: ['Cousin', 'Brother', 'Uncle', 'Nephew'], why: 'Her mother\'s brother is her uncle, and his son is her cousin.' },
      { q: 'Which is the odd one out: 3, 5, 7, 9, 11?', o: ['9', '5', '11', '7'], why: 'All the others are prime numbers. 9 = 3 × 3.' },
      { q: 'Today is Monday. What day will it be 45 days from today?', o: ['Thursday', 'Wednesday', 'Friday', 'Tuesday'], why: '45 days is 6 weeks and 3 days. Monday + 3 days = Thursday.' },
      { q: 'In a row, Arun is 7th from the left and 12th from the right. How many people are in the row?', o: ['18', '19', '17', '20'], why: '7 + 12 − 1 = 18, because Arun is counted from both ends.' },
      { q: 'What is the angle between the hands of a clock at 3:30?', o: ['75°', '90°', '60°', '80°'], why: 'The hour hand is at 105° (halfway between 3 and 4) and the minute hand at 180°. 180 − 105 = 75°.' },
    ],
  },
  {
    id: 'verbal', name: 'Verbal English', ta: 'ஆங்கிலம்',
    qs: [
      { q: 'Choose the word closest in meaning to "diligent".', o: ['Hard-working', 'Lazy', 'Clever', 'Careless'], why: 'Diligent means careful and hard-working.' },
      { q: 'Choose the opposite of "expand".', o: ['Shrink', 'Grow', 'Extend', 'Spread'], why: 'Expand means to get bigger; shrink means to get smaller.' },
      { q: 'Fill in the blank: "She ___ to college every day."', o: ['goes', 'go', 'going', 'gone'], why: 'A singular subject in the simple present takes "goes".' },
      { q: 'Which part has the error: "Each of the students / have submitted / the form / on time."', o: ['have submitted', 'Each of the students', 'the form', 'on time'], why: '"Each" is singular, so it should be "has submitted".' },
      { q: 'Fill in the blank: "He is good ___ mathematics."', o: ['at', 'in', 'on', 'with'], why: 'We say "good at" a subject or skill.' },
      { q: 'Which spelling is correct?', o: ['Accommodation', 'Acommodation', 'Accomodation', 'Acomodation'], why: 'Accommodation has a double c and a double m.' },
      { q: 'One word for "a person who speaks many languages":', o: ['Polyglot', 'Philanthropist', 'Pedestrian', 'Optimist'], why: 'Poly means many, glot means tongue.' },
      { q: 'Fill in the blank: "I look forward to ___ from you."', o: ['hearing', 'hear', 'heard', 'be hearing'], why: 'In "look forward to", the "to" is a preposition, so it takes the -ing form.' },
      { q: 'Choose the passive form of "The manager approved the report."', o: ['The report was approved by the manager.', 'The report is approved by the manager.', 'The report had approved the manager.', 'The manager was approved by the report.'], why: 'Past simple active becomes "was + past participle" in the passive.' },
      { q: 'What does "break the ice" mean?', o: ['Start a conversation when people feel awkward', 'Cause a fight', 'Finish a task quickly', 'Make a mistake'], why: 'It means doing or saying something to make people feel relaxed together.' },
    ],
  },
  {
    id: 'data', name: 'SQL, Excel and data', ta: 'தரவு',
    qs: [
      { q: 'Which SQL clause filters groups after GROUP BY?', o: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'], why: 'WHERE filters rows before grouping; HAVING filters the groups after.' },
      { q: 'Which join keeps every row of the left table, with matching rows from the right?', o: ['LEFT JOIN', 'INNER JOIN', 'RIGHT JOIN', 'CROSS JOIN'], why: 'A LEFT JOIN keeps all left rows and fills NULL where the right table has no match.' },
      { q: 'What does COUNT(email) leave out?', o: ['Rows where email is NULL', 'Duplicate emails', 'Rows with long emails', 'Nothing, it counts every row'], why: 'COUNT(column) skips NULLs. COUNT(*) counts every row.' },
      { q: 'What does SELECT DISTINCT city FROM users return?', o: ['Each city once', 'Every row with its city', 'The number of cities', 'Only the first city'], why: 'DISTINCT removes repeated values from the result.' },
      { q: 'What must be true of a primary key?', o: ['Unique and never NULL', 'Always a number', 'Can repeat but not be NULL', 'Must be the first column'], why: 'A primary key identifies each row, so it must be unique and not NULL.' },
      { q: 'Which Excel function looks up a value in the first column of a range and returns a value from another column?', o: ['VLOOKUP', 'SUMIF', 'CONCAT', 'COUNTA'], why: 'VLOOKUP searches the first column and returns the value from the column number you give.' },
      { q: 'What is the median of 3, 8, 1, 9, 5?', o: ['5', '5.2', '8', '3'], why: 'Sorted: 1, 3, 5, 8, 9. The middle value is 5. (5.2 is the mean.)' },
      { q: 'Which chart best shows how sales changed over 12 months?', o: ['Line chart', 'Pie chart', 'Donut chart', 'A table only'], why: 'A line chart shows change over time most clearly.' },
      { q: 'What does ORDER BY salary DESC LIMIT 3 give?', o: ['The 3 highest salaries', 'The 3 lowest salaries', 'Any 3 salaries', 'Salaries above 3'], why: 'DESC sorts from highest to lowest, and LIMIT 3 keeps the first three.' },
      { q: 'Which of these measures how spread out the data is?', o: ['Standard deviation', 'Mean', 'Median', 'Mode'], why: 'Mean, median and mode describe the centre; standard deviation describes the spread.' },
    ],
  },
  {
    id: 'python', name: 'Python basics', ta: 'பைதான்',
    qs: [
      { q: 'What does print(len("Chennai")) show?', o: ['7', '6', '8', 'An error'], why: '"Chennai" has 7 letters.' },
      { q: 'Which of these can be changed after it is created?', o: ['A list', 'A tuple', 'A string', 'An integer'], why: 'Lists are mutable. Tuples, strings and integers are not.' },
      { q: 'What does print(10 // 3) show?', o: ['3', '3.33', '4', '1'], why: '// is floor division: it drops the decimal part.' },
      { q: 'What does print(2 ** 3) show?', o: ['8', '6', '9', '5'], why: '** is the power operator: 2 × 2 × 2 = 8.' },
      { q: 'x = [1, 2, 3]; x.append(4). What is x[-1]?', o: ['4', '3', '1', 'An error'], why: 'append adds 4 at the end, and index -1 is the last item.' },
      { q: 'Which keyword starts a function definition?', o: ['def', 'func', 'function', 'lambda only'], why: 'Functions are defined with def name():' },
      { q: 'What does print("a" * 3) show?', o: ['aaa', 'a3', 'An error', '3a'], why: 'Multiplying a string repeats it.' },
      { q: 'd = {"a": 1}. What does d.get("b", 0) return?', o: ['0', 'None', '1', 'A KeyError'], why: 'get returns the default you give when the key is missing.' },
      { q: 'What is [i * i for i in range(3)]?', o: ['[0, 1, 4]', '[1, 4, 9]', '[0, 1, 2]', '[0, 2, 4]'], why: 'range(3) gives 0, 1, 2, and their squares are 0, 1, 4.' },
      { q: 'What does print(bool("")) show?', o: ['False', 'True', 'None', 'An error'], why: 'An empty string counts as False.' },
    ],
  },
];

/**
 * Mock interview rounds. Each question has a short checklist of what a strong answer covers
 * and a sample answer to adapt. Blanks (___) are for the student's own details.
 */
export const ROUNDS = [
  {
    id: 'hr', name: 'HR round',
    qs: [
      { q: 'Tell me about yourself.', tips: ['Start with your degree and college', 'Name two skills and one project that used them', 'Say the role you want and why', 'Keep it to about one minute'], sample: 'I\'m a final-year B.Tech AI and Data Science student at ___ in Chennai. I work mostly with SQL, Python and Power BI. In my retail sales project I cleaned 12,000 rows of data and built a dashboard that showed three product lines brought 60% of revenue. I also did a two-month analytics internship, building weekly Excel reports for regional managers. I\'m looking for a data analyst role where I can work on real business data, which is why I applied here.' },
      { q: 'Why should we hire you?', tips: ['Match two of your skills to what the job asks for', 'Give one example with a result', 'Show you learn quickly and want this role'], sample: 'The role needs SQL, dashboards and clear communication. I\'ve used SQL and Power BI in two projects, including one where I cut a weekly report from 2 hours to 15 minutes. In my internship I explained numbers to managers who weren\'t technical. I pick up new tools fast, and I\'m keen to grow in this exact kind of work.' },
      { q: 'What are your strengths and weaknesses?', tips: ['One strength with a short example', 'A real weakness that won\'t stop you doing the job', 'What you are doing to improve it'], sample: 'A strength is staying with a problem until it works. In my attendance project the model was stuck at 70% accuracy, and after two days of trying new features I got it to 84%. A weakness is that I used to hesitate to speak up in big groups. I joined the college Tamil literary club and now present at least once a month, and it\'s much easier.' },
      { q: 'Where do you see yourself in five years?', tips: ['Show you want to grow in this field', 'Mention skills you want to build', 'Keep it linked to this company'], sample: 'I\'d like to be a strong analyst who owns a business area end to end, from the data to the decisions. That means getting much better at SQL, statistics and storytelling with data. I\'d like to grow here and, in time, help guide new joiners the way seniors helped me.' },
      { q: 'Tell me about a time you worked in a team and something went wrong.', tips: ['Situation: the project and the problem', 'Task: what you had to do', 'Action: what you did, in steps', 'Result: what changed, with a number if you can'], sample: 'In our final-year project, two teammates had built parts that didn\'t work together, a week before the review. I set up a short daily call, listed every mismatch in a shared sheet and took the data cleaning part myself. We fixed all 9 issues in four days and our project got the second-highest marks in the batch.' },
      { q: 'Why do you want to join our company?', tips: ['Name something specific about the company', 'Link it to what you want to learn', 'Avoid only talking about salary or location'], sample: 'I read that your team builds analytics for ___, and I like that the work goes straight into business decisions. Your training programme for freshers is also a big reason. It fits where I want to start: real data, good mentors and room to learn.' },
      { q: 'Are you willing to relocate or work in shifts?', tips: ['Answer honestly and clearly', 'If there is a limit, say it politely', 'Show flexibility where you can'], sample: 'Yes, I\'m open to relocating for the right role, and I\'m comfortable with shifts during training or project deadlines. Chennai would be my first choice, but it won\'t stop me from joining.' },
      { q: 'Do you have any questions for us?', tips: ['Always ask one or two', 'Ask about the work, training or team', 'Don\'t ask what you could read on their website'], sample: 'Yes, two. What does a typical first month look like for a fresher in this team? And what would make someone stand out in their first six months here?' },
    ],
  },
  {
    id: 'analyst', name: 'Data analyst technical',
    qs: [
      { q: 'What is the difference between WHERE and HAVING?', tips: ['WHERE filters rows before grouping', 'HAVING filters groups after GROUP BY', 'Give a one-line example'], sample: 'WHERE filters individual rows before grouping, and HAVING filters the groups after GROUP BY. For example, to find cities with more than 100 orders in 2025, I\'d use WHERE year = 2025, then GROUP BY city, then HAVING COUNT(*) > 100.' },
      { q: 'How would you handle missing values in a dataset?', tips: ['First find how many and why', 'Options: drop, fill with mean or median, or flag', 'Say how you decide'], sample: 'First I check how many values are missing and why. If it\'s a few rows, I may drop them. For numbers with outliers I fill with the median, and for categories I use the most common value or an "Unknown" group. If the missing part is large, I add a flag column so the analysis shows it. In my sales project, 3% of prices were missing and I filled them with the product\'s median price.' },
      { q: 'Walk me through one of your projects.', tips: ['The problem and the data', 'What you did, step by step', 'Tools you used', 'The result and what you learned'], sample: 'In my retail sales project the question was which products drove revenue. The data was 12,000 rows of store sales in CSV. I cleaned it in SQL, fixed dates and duplicates, then built a 4-page Power BI dashboard. It showed three product lines brought 60% of revenue. I learned how much time cleaning takes, about half the project.' },
      { q: 'What is the difference between INNER JOIN and LEFT JOIN?', tips: ['INNER keeps only matching rows', 'LEFT keeps all left rows, NULL where no match', 'Give a use case'], sample: 'INNER JOIN returns only rows that match in both tables. LEFT JOIN returns every row from the left table, with NULLs where the right table has no match. To list all customers including those with no orders, I\'d use customers LEFT JOIN orders.' },
      { q: 'How would you explain a dashboard to a manager who isn\'t technical?', tips: ['Start with the one key finding', 'Use plain words, no jargon', 'End with what they could do next'], sample: 'I\'d start with the headline: "Three products bring 60% of our revenue." Then I\'d show the one chart that proves it and skip the technical steps. I\'d finish with a suggestion, like checking stock for those three products first, and ask what they\'d like to see next.' },
      { q: 'When is the median better than the mean?', tips: ['Mean is pulled by outliers', 'Median is the middle value', 'Example: salaries or house prices'], sample: 'The mean adds everything and divides, so a few very large values pull it up. The median is the middle value, so it isn\'t affected by outliers. For salaries in a company, a few very high salaries make the mean misleading, so the median shows a typical salary better.' },
    ],
  },
  {
    id: 'software', name: 'Software and IT technical',
    qs: [
      { q: 'Explain the four pillars of object-oriented programming.', tips: ['Encapsulation, abstraction, inheritance, polymorphism', 'One line each', 'A simple example'], sample: 'Encapsulation keeps data and the methods that use it together and hides the details. Abstraction shows only what\'s needed, like a car\'s steering without the engine parts. Inheritance lets a class reuse another, like Car from Vehicle. Polymorphism lets the same method act differently, like draw() for a Circle and a Square.' },
      { q: 'What is the difference between a list and a tuple in Python?', tips: ['Lists can change, tuples cannot', 'Syntax: [ ] vs ( )', 'When you would use each'], sample: 'A list is mutable, so you can add, remove or change items, and it uses square brackets. A tuple is immutable and uses round brackets. I use a list for data that changes, like a shopping cart, and a tuple for fixed data, like a pair of coordinates.' },
      { q: 'What happens when you type a website address into a browser?', tips: ['DNS finds the IP address', 'The browser connects and sends a request', 'The server replies and the browser shows the page'], sample: 'The browser first asks DNS for the site\'s IP address. It then opens a secure connection to that server and sends an HTTP request. The server sends back HTML, CSS and JavaScript, and the browser builds and shows the page, loading images and scripts as it goes.' },
      { q: 'What is the difference between SQL and NoSQL databases?', tips: ['SQL: tables with a fixed schema', 'NoSQL: flexible documents, key-value and more', 'An example of each'], sample: 'SQL databases like MySQL store data in tables with a fixed structure and use SQL to query it, which suits banking or orders. NoSQL databases like MongoDB store flexible documents or key-value data and scale out easily, which suits things like user activity feeds.' },
      { q: 'Tell me about a bug you fixed. How did you find it?', tips: ['What was going wrong', 'How you narrowed it down', 'The fix and what you learned'], sample: 'In my college project the login sometimes failed for no clear reason. I added logs and found it only failed when emails had capital letters. The database stored emails in lowercase but the login didn\'t convert them. I lowercased the email before checking, and learned to test unusual inputs early.' },
      { q: 'What is an API?', tips: ['A way for programs to talk to each other', 'Request and response', 'A real example'], sample: 'An API is a set of rules that lets one program ask another for data or actions. The app sends a request and gets a response, usually in JSON. For example, a weather app calls a weather service\'s API with a city name and gets back the temperature.' },
    ],
  },
  {
    id: 'recruiter', name: 'HR and recruiter role',
    qs: [
      { q: 'How would you find candidates for a hard-to-fill role?', tips: ['Use more than one source', 'Boolean search on job portals and LinkedIn', 'Referrals and communities', 'Track what works'], sample: 'I\'d start by asking the hiring manager which skills are must-haves. Then I\'d search Naukri and LinkedIn with Boolean strings, ask the team for referrals and look in communities like college alumni groups. I\'d track response rates by source each week and put more time into the ones that work.' },
      { q: 'How do you screen a resume quickly?', tips: ['Check must-have skills first', 'Look for proof in projects or work', 'Check location, notice period, eligibility'], sample: 'I first check the must-have skills from the job description, then look for proof in projects or past roles, not just the skills list. Then I check location, notice period and eligibility like batch year. That takes under a minute, and I shortlist anyone who meets the must-haves.' },
      { q: 'A candidate accepts the offer but doesn\'t join. What would you do?', tips: ['Call them to understand why', 'Keep a backup candidate warm', 'Learn from it to reduce drop-offs'], sample: 'I\'d call them first to understand why, since sometimes it\'s a fixable issue like a joining date. Meanwhile I\'d reach out to the backup candidates I kept warm. To prevent it, I stay in touch every week between offer and joining, and share small updates so they feel part of the team.' },
      { q: 'A hiring manager keeps rejecting every candidate. How would you handle it?', tips: ['Ask for specific feedback on each', 'Re-check the job requirements together', 'Show market data if needed'], sample: 'I\'d sit with the manager and go through two or three rejected profiles to understand exactly what was missing. Often the job description needs updating. If the expectations are hard to find at that salary, I\'d share what the market looks like so we can agree on what to adjust.' },
      { q: 'What is Boolean search? Give an example.', tips: ['Using AND, OR, NOT and quotes', 'Narrows or widens a search', 'A real example string'], sample: 'Boolean search uses AND, OR, NOT and quotes to control search results. For a fresher data analyst in Chennai I might search: ("data analyst" OR "business analyst") AND (SQL AND "Power BI") AND Chennai NOT senior.' },
    ],
  },
];
