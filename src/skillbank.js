/**
 * Practical fresher-level questions for skills that job posts ask for, used when a job description
 * is pasted. Each: [question, [[point, words that show it was covered, follow-up if not], ...], strong answer].
 * Skills without an entry get a question about using the skill (SKILL in livebank.js).
 */
export const SKILLS = {
  SQL: ['You have a customers table and an orders table. How would you find the customers who have never placed an order?', [
    ['Use a LEFT JOIN, NOT IN or NOT EXISTS', /\bleft\b|\bnot (in|exists?)\b|\bexcept\b/, 'Which join would keep the customers with no orders?'],
    ['Filter for rows where the order is NULL or missing', /\bnulls?\b|\bnot (in|exists?)\b|\bno match|\bmissing\b/, 'After the join, how do you spot the customers with no orders?'],
    ['Say how you would check the result', /\b(check|count|verify|test|compare|sample|duplicate)\w*/, 'How would you check that your query is right?']],
  'First I\'d start from the customers table and LEFT JOIN orders on customer id, because that keeps every customer. Then I\'d filter WHERE the order id IS NULL, so only customers with no match are left. To check it, I\'d count all customers, count those with orders, and see that the two groups add up.'],
  Excel: ['You get two Excel sheets, one with employee names and one with salaries, both with employee IDs. How do you bring them together and summarise by department?', [
    ['Match the sheets on employee ID with a lookup', /\b([vx] ?-?look ?up|look ?up|index|match|power query|merge)\b/, 'Which function would you use to match the two sheets?'],
    ['Summarise with a pivot table or SUMIFS', /\b(pivot|sum ?ifs?|average ?ifs?|group|subtotal)\w*/, 'Once they are together, how would you get totals for each department?'],
    ['Handle duplicates or missing IDs', /\b(duplicates?|missing|error|n\/a|blank|if ?error|clean|trim|check)\w*/, 'What if some IDs are missing or repeated?']],
  'First I\'d check both sheets for duplicate or blank IDs, because they break the match. Then I\'d use XLOOKUP on the employee ID to bring the salary into the first sheet, and look at any N/A errors. Finally I\'d insert a pivot table with department in rows and the sum and average of salary in values.'],
  Python: ['You\'re given a messy CSV file with a hundred thousand rows. How would you clean it in Python?', [
    ['Load it and look at it first', /\b(pandas|read|load|head|info|describe|csv module|data ?frame|look at)\b/, 'What would you use to load it, and what would you look at first?'],
    ['Fix duplicates, missing values and wrong types', /\b(duplicates?|missing|null|na|types?|dates?|drop|fill)\w*/, 'What problems would you expect to find, and how would you fix them?'],
    ['Check the result and save it separately', /\b(save|export|to csv|check|count|compare|verify|backup|original|new file)\b/, 'How do you make sure you haven\'t damaged the data?']],
  'First I\'d load it with pandas and use head, info and describe to see the columns, types and missing values. Then I\'d drop duplicates, convert dates and numbers to the right types, and fill or remove missing values depending on the column. Finally I\'d compare row counts before and after, and save to a new file so the original stays safe.'],
  'Power BI': ['A sales manager wants one Power BI page to check every Monday morning. What would you put on it, and why?', [
    ['Ask what decision the page is for', /\b(ask|decision|need|goal|question|purpose|understand|want to know)\w*/, 'What would you ask the manager before building anything?'],
    ['Pick a few key measures and the right visuals', /\b(card|chart|line|bar|kpi|visual|graph|target|trend|table|total sales|revenue)\w*/, 'Which numbers and which charts would go at the top?'],
    ['Make it filterable and keep the data fresh', /\b(slicers?|filters?|refresh|drill|region|schedule|date)\w*/, 'How would the manager look at just one region, and how does the data stay up to date?']],
  'First I\'d ask what the manager decides on Monday, for example which region needs help. So the top would have cards for last week\'s sales, target and change from the week before. Below that, a line chart for the trend and a bar chart by region, because those show where the problem is. I\'d add slicers for region and product, and schedule a refresh for early Monday.'],
  Tableau: ['A chart in your Tableau dashboard shows a sudden drop in sales. How do you find out if it is real?', [
    ['Check the data source and the refresh', /\b(data source|refresh|source|missing data|extract|updated|load)\w*/, 'Could it be a data problem? What would you check?'],
    ['Check filters and calculations', /\b(filters?|calculat\w+|formula|date range|aggregat\w+)\b/, 'What inside the dashboard itself could cause a false drop?'],
    ['Break it down by region or product, then tell someone', /\b(region|product|store|break|drill|tell|inform|team|manager|category)\w*/, 'If the drop is real, how do you find where it comes from?']],
  'First I\'d check whether the extract refreshed fully, because a half-loaded week looks like a drop. Then I\'d check the filters and the date range, and compare the total with the source system. If it still holds, I\'d break it down by region and product to find where it started, and finally tell the manager what I found and what I haven\'t confirmed.'],
  Java: ['Your Java program throws a NullPointerException in front of a user. How do you find the cause and stop it happening again?', [
    ['Read the stack trace to find the line', /\b(stack ?trace|line number|logs?|trace|exception message|console)\b/, 'Where would you look first to find the exact line?'],
    ['Find why the object was null', /\b(null|initiali[sz]ed|object|not created|returned|debug\w*|breakpoint)\b/, 'What usually makes an object null in Java?'],
    ['Guard against it and test', /\b(check|optional|validat\w+|if|unit test|test|handle|try)\b/, 'What would you add so it can\'t happen again?']],
  'First I\'d read the stack trace to get the exact class and line number. Then I\'d debug to see which object is null and why, for example a method that returned null when no record was found. I\'d fix the cause, add a null check or use Optional where a missing value is normal, and finally write a unit test for that case.'],
  JavaScript: ['A button on a web page does nothing when it is clicked. How would you debug it?', [
    ['Check the console for errors', /\b(console|dev ?tools|inspect|error)\w*/, 'Which browser tool would you open first, and what would you look for?'],
    ['Check the event listener is attached', /\b(event|listener|on ?click|handler|selector|id|attached|loaded)\w*/, 'How would you check that the click is reaching your code?'],
    ['Check the network call or logic, then retest', /\b(network|api|request|fetch|breakpoint|log|test|response)\w*/, 'Suppose the click works but nothing appears. What next?']],
  'First I\'d open the browser dev tools and look at the console for errors. Then I\'d check that the event listener is attached to the right element and that the script runs after the page has loaded. If the click fires, I\'d look at the network tab to see whether the API request failed, and finally test the fix in another browser.'],
  React: ['In React, a list on the screen does not update after the user adds an item. What could be wrong?', [
    ['State was changed directly instead of being set', /\b(state|set ?state|use ?state|setter|mutat\w+|directly|push)\b/, 'How should you update a list that is held in state?'],
    ['Create a new array or object', /\b(new array|copy|spread|concat|immutab\w+|reference|new object)\b/, 'Why does React miss the change if you push into the same array?'],
    ['Check keys, props or how you would confirm it', /\b(keys?|props?|dev ?tools|re-?render\w*|log|console|parent)\b/, 'How would you confirm that this is the cause?']],
  'The most likely reason is that the state array was changed directly with push. React compares references, so it doesn\'t see a change and doesn\'t re-render. I\'d call the state setter with a new array instead, using the spread operator to copy the old items. Then I\'d check that each item has a unique key, and use React dev tools to confirm the state changes.'],
  HTML: ['You are asked to make a page work well on a small phone. What do you check and change?', [
    ['Use a responsive layout', /\b(responsive|media quer\w+|flex\w*|grid|viewport|breakpoints?|mobile first)\b/, 'What in your HTML and CSS makes a layout adapt to the screen?'],
    ['Make text and buttons easy to use', /\b(font|text|buttons?|tap|touch|size|readable|spacing|menu)\w*/, 'What makes a page hard to use with a thumb?'],
    ['Test on real sizes and keep it fast', /\b(test|images?|compress|fast|speed|load|dev ?tools|real phone|slow)\w*/, 'How would you test it, and what about a slow connection?']],
  'First I\'d check the viewport tag and open the page at phone width in dev tools. Then I\'d use flexbox or grid with media queries so columns stack instead of overflowing. I\'d make text readable and buttons large enough to tap. Finally I\'d compress images so it loads fast on a slow connection, and test on a real phone.'],
  Git: ['You and a teammate changed the same file, and Git shows a merge conflict. What do you do?', [
    ['Look at both changes in the file', /\b(both|open the file|markers?|compare|diff|see|look|changes)\b/, 'What does Git show you inside the file?'],
    ['Talk to the teammate and choose the right version', /\b(teammate|ask|talk|discuss|together|call|agree|decide|keep)\b/, 'How do you decide whose change to keep?'],
    ['Test, then commit and push', /\b(test|run|commit|push|add)\w*/, 'After you fix the file, what do you do before pushing?']],
  'First I\'d pull the latest changes and open the file to see both versions between the conflict markers. If it isn\'t obvious which one is right, I\'d talk to my teammate, because they know why they changed it. Then I\'d edit the file, remove the markers, run the tests and finally commit and push. Smaller, more frequent commits would make this rarer.'],
  'Machine learning': ['Your model gets 98 percent accuracy in training but only 70 percent on new data. What is happening, and what would you try?', [
    ['Name overfitting', /\b(over ?fit\w*|memori[sz]\w+|generali[sz]\w+)\b/, 'What do we call it when a model does well only on data it has seen?'],
    ['Suggest ways to reduce it', /\b(regulari[sz]\w+|dropout|more data|simpl\w+|prun\w+|cross|fewer features|early stopping|augment\w+)\b/, 'What are two things you could change to close that gap?'],
    ['Check the data split and the metric', /\b(split|leak\w*|validation|test set|precision|recall|f1|balanced?|distribution|cross)\b/, 'Could the data itself be the problem? What would you check?']],
  'That gap is overfitting: the model has memorised the training data and doesn\'t generalise. First I\'d check for data leakage and that the test set looks like the training set. Then I\'d try a simpler model or regularisation, and get more data if possible. I\'d use cross-validation to compare options, and look at precision and recall, because accuracy can hide problems.'],
  Statistics: ['Sales went up in the same month a new advert started. How would you find out if the advert really caused it?', [
    ['Say that correlation is not causation', /\b(correlat\w+|caus\w+|coincidence|not (always|necessarily))\b/, 'Is two things happening together enough proof?'],
    ['Compare with a group or period without the advert', /\b(compare|control|a\/?b|test|last year|other (cities|regions|stores)|without|group|previous)\b/, 'What would you compare the sales with?'],
    ['Consider other reasons', /\b(season\w*|festival|discounts?|price|other (reasons|factors)|holiday|competitor|diwali|pongal)\b/, 'What else could have pushed sales up that month?']],
  'Two things happening together isn\'t proof of cause. First I\'d look for other reasons, like a festival, a discount or a price change. Then I\'d compare with the same month last year, and with cities where the advert didn\'t run. If only the advert cities grew, that\'s stronger evidence. Next time I\'d plan an A/B test, so we have a fair comparison from the start.'],
  'Manual testing': ['How would you test a login page?', [
    ['Test valid and invalid logins', /\b(valid|invalid|wrong|correct|incorrect)\b/, 'Which combinations of username and password would you try?'],
    ['Test edge cases', /\b(blank|empty|special characters?|long|spaces?|capital|case|locked|attempts|boundary|forgot)\b/, 'What unusual inputs might break it?'],
    ['Report bugs clearly, or cover security and devices', /\b(report|steps|jira|screenshot|browser|mobile|security|sql injection|password hidden|masked|expected)\w*/, 'When you find a bug, what goes in your report?']],
  'First I\'d test the normal path: a valid username and password should log me in. Then the invalid ones: wrong password, wrong username, both blank. Next the edge cases, like spaces, capital letters, very long input and many failed attempts. I\'d repeat the main tests on different browsers and on mobile, and finally log each bug with steps, expected result, actual result and a screenshot.'],
  AWS: ['A small web app runs on one server and goes down whenever traffic is high. How would you improve it on AWS?', [
    ['Add more than one server with a load balancer', /\b(load balanc\w+|auto ?scal\w+|multiple|more servers|scale|instances)\b/, 'How would you spread the traffic so one server isn\'t the limit?'],
    ['Name services that fit', /\b(ec2|s3|rds|cloud ?front|lambda|ecs|elastic|cloud ?watch)\b/, 'Which AWS services would you use for the app, the files and the database?'],
    ['Monitor it and watch the cost', /\b(monitor\w*|alerts?|alarms?|cloud ?watch|cost|budget|bill)\b/, 'How would you know there is a problem before users tell you, and keep the bill low?']],
  'First I\'d put the app on at least two EC2 instances behind a load balancer, with auto scaling so more start when traffic rises. Then I\'d move images and files to S3 and the database to RDS, because that takes load off the servers. Finally I\'d set CloudWatch alarms for high CPU and errors, and a budget alert so the cost doesn\'t surprise us.'],
  DSA: ['You need to check whether a list of a million numbers has any duplicates. How would you do it, and how fast is it?', [
    ['Give a working approach', /\b(set|hash\w*|dictionary|sort\w*|compare|loop)\b/, 'What data structure would help you remember the numbers you have seen?'],
    ['Give the time complexity', /\b(o of|o\(|linear|n log n|n squared|quadratic|time complexity|constant)\b/, 'What is the time complexity of that?'],
    ['Discuss the trade-off', /\b(memory|space|trade ?-?off|slower|faster|extra)\b/, 'What does your approach cost in memory?']],
  'The simple way is comparing every pair, but that is n squared, so too slow for a million. Instead I\'d loop once and add each number to a hash set. If a number is already in the set, there is a duplicate. That takes linear time, but it needs extra memory. If memory is tight, I\'d sort first, which is n log n, then compare neighbours.'],
  LLMs: ['A chatbot built on a large language model gives confident but wrong answers about company policy. How would you improve it?', [
    ['Name the problem as hallucination', /\b(hallucinat\w+|makes? (things |it )?up|not trained|guess\w*|invent\w*)\b/, 'Why does a language model do that?'],
    ['Ground answers in the real documents', /\b(rag|retriev\w+|documents?|vector|embedding\w*|knowledge base|context|source)\b/, 'How would you give the model the actual policy?'],
    ['Test it and let it say it doesn\'t know', /\b(test\w*|evaluat\w+|don't know|human|feedback|cite|citations?|prompt|check)\b/, 'How would you measure whether it has improved?']],
  'The model is hallucinating, because it answers from general training and not from our policy. First I\'d use retrieval: split the policy documents, find the relevant parts for each question and give them to the model as context. Then I\'d tell it in the prompt to cite the source and to say it doesn\'t know when the answer isn\'t there. Finally I\'d test it on real questions with known answers.'],
  Communication: ['You have to tell a client that their work will be two days late. What do you say, and how?', [
    ['Tell them early and directly', /\b(early|as soon as|immediately|before|call|direct\w*|honest\w*|right away|inform)\b/, 'When would you tell them, and would you call or write?'],
    ['Give the reason without blaming anyone', /\b(reason|because|explain|sorry|apologi[sz]e|responsib\w+|why)\b/, 'How would you explain the delay?'],
    ['Offer a new date and a plan', /\b(new date|by (monday|friday|tomorrow)|plan|instead|deliver|part|update|solution|priority|option)\w*/, 'What would you offer so they still trust you?']],
  'I\'d call them as soon as I know, not on the deadline day, because that gives them time to adjust. I\'d say sorry, explain the reason in one line and not blame anyone. Then I\'d give a new date I\'m sure of, offer to send the finished part first, and share a short update each day. Finally I\'d confirm it all by email.'],
  'Problem solving': ['Two urgent tasks land on you at the same time, from two different seniors. How do you handle it?', [
    ['Find out the real deadline and impact', /\b(deadline|urgent|impact|important|when|priorit\w+|ask)\b/, 'What would you ask before you start either one?'],
    ['Tell both people and agree an order', /\b(tell|inform|both|talk|discuss|agree|let them know|communicat\w+|seniors?)\b/, 'What would you say to the senior whose task comes second?'],
    ['Make a plan and keep them updated', /\b(plan|update|break|start with|then|finish|help|time)\b/, 'How would you make sure neither one is forgotten?']],
  'First I\'d ask each senior when they need it and what happens if it waits, because urgent doesn\'t always mean the same thing. Then I\'d suggest an order and tell both of them, so nobody is surprised. If both truly can\'t wait, I\'d ask them to decide together or ask for help. After that I\'d finish the first, update them, and move to the second.'],
  Sales: ['A customer says your product is too expensive. How do you respond?', [
    ['Ask and listen before answering', /\b(ask|listen|understand|why|compared|what (are|is)|budget|need)\b/, 'What would you ask before you talk about price?'],
    ['Show the value for their need', /\b(value|benefits?|saves?|quality|worth|features?|long term|warranty|service)\b/, 'How would you show that it is worth the price?'],
    ['Offer an option and a next step', /\b(option|smaller|plan|emi|discount|trial|demo|follow|next|instal\w+)\w*/, 'If they still hesitate, what do you offer next?']],
  'First I\'d ask what they are comparing it with, because expensive can mean a tight budget or that they don\'t see the value yet. Then I\'d link the benefits to their own need, for example how much time or repair cost it saves in a year. If budget is the real issue, I\'d offer a smaller plan or a trial, and agree a day to follow up.'],
  'Customer service': ['An angry customer calls about a wrong order. Walk me through the call.', [
    ['Stay calm, listen and apologise', /\b(calm|listen|sorry|apologi[sz]e|patient\w*|understand|empath\w+)\b/, 'What is the first thing you say to them?'],
    ['Confirm the details', /\b(order (number|id|details)|details|confirm|check|verify|ask)\b/, 'What do you need to find out?'],
    ['Fix it with a clear time, then follow up', /\b(replace\w*|refund|resend|send|by tomorrow|hours|days|follow|call back|update)\b/, 'What do you promise them before the call ends?']],
  'First I\'d let them finish without interrupting, stay calm and say sorry for the trouble. Then I\'d ask for the order number and confirm what they ordered and what arrived. I\'d offer a replacement or refund, whichever they prefer, and give a clear time, like within two days. Finally I\'d note the case, and call back to check that the right item reached them.'],
  'Digital marketing': ['A small clothing shop gives you 10,000 rupees for online marketing. How would you spend it?', [
    ['Know the customer and the goal', /\b(target|audience|customers?|goal|who|age|location|local)\b/, 'Who are you trying to reach, and what counts as success?'],
    ['Choose channels for a reason', /\b(instagram|facebook|google|whatsapp|youtube|influencers?|ads?|reels?|seo|email)\b/, 'Which channels would you pick, and why those?'],
    ['Test small, measure and adjust', /\b(test|measure|track|results?|clicks?|conversion|cost per|roi|compare|analytics|sales)\b/, 'How would you know whether the money worked?']],
  'First I\'d agree the goal and the customer, for example women aged 18 to 30 within ten kilometres. Then I\'d put most of it into Instagram ads and reels, because clothes sell on looks, and keep a little for a WhatsApp offer to old customers. I\'d test two ads with a small amount, track the cost per sale, and move the rest to the one that works.'],
  Accounting: ['At month end, the bank statement and your cash book do not match. How do you find the difference?', [
    ['Do a bank reconciliation', /\b(reconcil\w+|compare|tick|match\w*|line by line)\b/, 'What do we call that check, and how do you start it?'],
    ['Look for the usual causes', /\b(cheques?|charges|interest|deposit|transit|outstanding|not (entered|recorded|cleared)|duplicate|timing)\b/, 'What are the usual reasons for a difference?'],
    ['Correct the books and keep a record', /\b(entry|entries|correct\w*|journal|record|pass|adjust\w*|statement|supervisor|document)\b/, 'What do you do once you find it?']],
  'I\'d do a bank reconciliation. First I\'d match the two line by line and tick what agrees. Then I\'d look at what is left: usually cheques not yet cleared, deposits in transit, bank charges or interest we haven\'t recorded, or a wrong entry. I\'d pass journal entries for our side, prepare the reconciliation statement, and finally have my senior review it.'],
  Onboarding: ['A new employee joins on Monday. What do you do before and during their first week?', [
    ['Prepare before they arrive', /\b(before|documents?|laptop|id card|email|offer|ready|desk|access|prepare)\b/, 'What should be ready before they walk in?'],
    ['Welcome them and explain the work', /\b(welcome|introduc\w+|team|orientation|induction|polic\w+|tour|manager|buddy)\b/, 'What happens on the first day?'],
    ['Check in and fix problems', /\b(check in|feedback|follow|ask|week|questions|how they|support|comfortable)\b/, 'How do you find out whether they are settling in?']],
  'Before Monday I\'d collect their documents, and make sure the laptop, email and ID card are ready. On the first day I\'d welcome them, introduce the team, go through the policies and connect them with a buddy. Then I\'d confirm their manager has a plan for the first tasks. At the end of the week I\'d check in, ask for feedback and fix whatever is missing.'],
  'Data entry': ['You have to enter 500 records today without mistakes. How do you work?', [
    ['Plan the day in batches', /\b(batch\w*|divide|break|plan|per hour|sets?|target|groups?)\b/, 'How would you split the work through the day?'],
    ['Prevent errors as you type', /\b(shortcuts?|validation|format|template|copy|drop ?down|careful\w*|double)\b/, 'What would you set up in the sheet to stop mistakes?'],
    ['Check the work', /\b(check|verify|cross|review|sample|totals?|compare|duplicates?)\w*/, 'How do you know the entries are right at the end?']],
  'First I\'d divide the 500 into batches of 50, so I can see my pace each hour. Then I\'d set up data validation and drop-down lists, so wrong formats can\'t be entered. After each batch I\'d check a few rows against the source, because errors are easier to fix early. At the end I\'d look for duplicates, compare the totals and keep a backup.'],
};
/** Skills close enough to share a question. */
export const ALIKE = { MySQL: 'SQL', PostgreSQL: 'SQL', VLOOKUP: 'Excel', 'Pivot tables': 'Excel', 'MIS reporting': 'Excel', Pandas: 'Python', 'Data cleaning': 'Python', Dashboards: 'Power BI', DAX: 'Power BI', 'Spring Boot': 'Java', CSS: 'HTML', 'UI/UX': 'HTML', GitHub: 'Git', 'Deep learning': 'Machine learning', 'Scikit-learn': 'Machine learning', 'A/B testing': 'Statistics', 'Hypothesis testing': 'Statistics', Selenium: 'Manual testing', Cloud: 'AWS', Azure: 'AWS', RAG: 'LLMs', 'Generative AI': 'LLMs', 'Prompt engineering': 'LLMs', LangChain: 'LLMs', 'Client handling': 'Communication', 'Time management': 'Problem solving', 'Analytical skills': 'Problem solving', 'Lead generation': 'Sales', 'Cold calling': 'Sales', Negotiation: 'Sales', 'Social media': 'Digital marketing', SEO: 'Digital marketing', Tally: 'Accounting', GST: 'Accounting', 'HR operations': 'Onboarding' };
