/**
 * What the live interviewer knows about each mock question in questions.js, keyed "<round>.<index>".
 *   kind    concept (explain something), story (a real experience) or talk (about yourself,
 *           needs an example) or plan (what you would do or want, no example needed)
 *   checks  what the question is really testing, shown in the review
 *   pts     points a strong answer makes: [tip index, words that show it was covered, follow-up if it wasn't]
 * Tips about delivery ("keep it to a minute") have no entry, because the delivery rating covers them.
 */
export const LIVE = {
  'hr.0': { kind: 'talk', checks: 'Can you sum yourself up clearly and point it at this job?', pts: [
    [0, /\b(degree|b\.? ?tech|b\.? ?e\b|b\.? ?sc|b\.? ?com|bca|mca|mba|engineering|student|graduat\w+|college|university|studying|studied)\b/, 'What did you study, and where?'],
    [1, /\b(project|built|made|created|developed|internship|intern)\b/, 'Tell me about one project you are proud of, and the skills you used in it.'],
    [2, /\b(looking for|want to|i'd like|i would like|interested in|my goal|applied|aim to|hoping|passionate about|career)\b/, 'What kind of role are you looking for, and why?']] },
  'hr.1': { kind: 'talk', checks: 'Do you know what the job needs, and can you prove you fit it?', pts: [
    [0, /\b(skills?|role needs|job needs|requires?|sql|python|java|excel|power bi|communication|i can|i know|experience (in|with))\b/, 'Which two of your skills matter most for this job?'],
    [1, /\b(project|internship|for example|when i|i built|i made|i led|i cut|result)\b/, 'Give me one example that proves it, and what came out of it.'],
    [2, /\b(learn\w*|quick|fast|keen|eager|grow|adapt\w*|motivated|excited)\b/, 'How do you go about picking up something you have never used before?']] },
  'hr.2': { kind: 'talk', checks: 'Are you honest and self-aware, and do you work on your gaps?', pts: [
    [0, /\b(strengths?|good at|strong (in|at)|i am (very )?(patient|organi[sz]ed|hard ?working|curious)|i never give up|best at)\b/, 'What is one strength, with an example of it in action?'],
    [1, /\b(weakness\w*|struggle\w*|used to|not good at|difficult for me|hesitat\w+|nervous|need to improve|overthink|perfectionist)\b/, 'And what is one real weakness you have noticed in yourself?'],
    [2, /\b(improv\w+|working on|practi[sc]\w+|joined|now i|getting better|started|learning to|overcome|easier)\b/, 'What are you doing to get better at that?']] },
  'hr.3': { kind: 'plan', checks: 'Do you want to grow in this field, and will you stay long enough to do it?', pts: [
    [0, /\b(grow|become|senior|lead\w*|expert|own|manager|career|strong|speciali[sz]\w+)\b/, 'What role would you like to be doing by then?'],
    [1, /\b(skills?|learn\w*|better at|master|certif\w+|statistics|training|improve|sql|python|java|design)\b/, 'Which skills would you need to build to get there?'],
    [2, /\b(here|this company|your company|your team|with you|this organi[sz]ation|this role)\b/, 'How does this job fit into that plan?']] },
  'hr.4': { kind: 'story', checks: 'Do you take ownership when a team is in trouble?', pts: [
    [0, /\b(project|team|teammates?|group|event|deadline|problem|issue|went wrong|didn't work|failed|delay\w*|conflict)\b/, 'Set the scene for me. What was the project, and what went wrong?'],
    [1, /\b(my (role|task|job|part|responsibility)|i had to|i was responsible|i took|i needed to|i was (the|in charge)|myself)\b/, 'What was your own part in it?'],
    [2, /\b(i (set up|decided|called|talked|spoke|made|listed|divided|fixed|helped|organi[sz]ed|suggested|started|asked|created|explained|took)|so i|we decided)\b/, 'What did you do about it, step by step?'],
    [3, /\b(finally|in the end|result|as a result|finished|completed|submitted|fixed all|got|won|marks|on time|successfully|delivered)\b/, 'How did it end? What changed because of what you did?']] },
  'hr.5': { kind: 'plan', checks: 'Have you researched the company, or could this answer go to anyone?', pts: [
    [0, /\b(i read|i saw|your (team|product|products|website|clients|work|training|company|app|service|services)|known for|builds?|i heard|researched)\b/, 'What is one specific thing about the company that caught your attention?'],
    [1, /\b(learn\w*|grow|mentor\w*|training|experience|skills?|start my career|opportunit\w+)\b/, 'What would you want to learn here in your first year?']] },
  'hr.6': { kind: 'plan', checks: 'Are you clear and honest about practical limits?', pts: [
    [0, /\b(yes|no|open to|comfortable|willing|ready|i can|i'm fine|i am fine|prefer|not able)\b/, 'So is that a yes for relocating, a yes for shifts, or both?'],
    [2, /\b(flexible|open|either|adjust|depends|for the right|won't stop|any|training|first choice|comfortable|ready|manage)\b/, 'Is there anything that would make it difficult for you?']] },
  'hr.7': { kind: 'plan', checks: 'Are you curious about the actual work?', pts: [
    [0, /\b(what|how|when|who|which|could you|can you tell|i'd like to know|i would like to know)\b/, 'Is there really nothing you would like to know about the team or the work?'],
    [1, /\b(team|training|project|day|month|work|learn|grow\w*|role|mentor|fresher|success|stand out)\b/, 'Is there anything you would like to ask about the training or the team?']] },
  'analyst.0': { kind: 'concept', checks: 'Do you know the order SQL works in, not just the keywords?', pts: [
    [0, /\b(rows?|records?)\b.*\bbefore\b|\bbefore\b.*\bgroup\w*|\bwhere\b.{0,40}\b(rows?|records?|individual)\b/, 'What does WHERE act on, and when does it run compared with grouping?'],
    [1, /\b(after|on|filters?)\b.{0,30}\bgroup\w*|\baggregat\w+/, 'When would you have to use HAVING instead of WHERE?'],
    [2, /\b(for example|for instance|suppose|e\.?g\.?|count|sum|average|avg|greater than|more than|like if)\b/, 'Can you give me a quick example query that uses both?']] },
  'analyst.1': { kind: 'concept', checks: 'Do you investigate first, or just delete rows?', pts: [
    [0, /\b(how many|why|percent\w*|check|count|reason|find out|identify|isnull|pattern)\b/, 'Before you change anything, what would you check about the missing values?'],
    [1, /\b(drop|remove|delete|fill|median|mean|mode|imput\w+|flag|average|unknown)\b/, 'What options do you have for dealing with them?'],
    [2, /\b(if|depends|depending|when|outliers?|large|small|few|categor\w+|numeric\w*)\b/, 'How would you decide between dropping the rows and filling them in?']] },
  'analyst.2': { kind: 'story', checks: 'Did you really do the work, and can you explain it in order?', pts: [
    [0, /\b(problem|question|goal|aim|objective|data ?set|data was|rows|records|wanted to|needed to|csv)\b/, 'What question were you trying to answer, and what data did you have?'],
    [1, /\b(clean\w*|then|first|next|after that|built|created|analy[sz]\w+|prepared|trained|removed|joined|merged)\b/, 'Take me through what you did, step by step.'],
    [2, /\b(sql|python|excel|power ?bi|tableau|pandas|numpy|jupyter|java|react|node|flask|django|mysql|machine learning)\b/, 'Which tools did you use, and why those?'],
    [3, /\b(result|showed|found|learn(ed|t)|accuracy|improved|reduced|increased|percent|revenue|insight|in the end|finally)\b|%/, 'What was the result, and what did you learn from it?']] },
  'analyst.3': { kind: 'concept', checks: 'Can you predict which rows a join will return?', pts: [
    [0, /\b(match\w*|common|both|intersection)\b/, 'Which rows does an INNER JOIN keep?'],
    [1, /\b(all|every)\b.{0,40}\bleft\b|\bleft\b.{0,60}\b(all|every|nulls?)\b|\bnulls?\b/, 'With a LEFT JOIN, what happens to a row that has no match on the right?'],
    [2, /\b(for example|for instance|suppose|customers?|orders?|employees?|departments?|students?|to list|to find|use case)\b/, 'When would you pick a LEFT JOIN over an INNER JOIN? Give me a real case.']] },
  'analyst.4': { kind: 'plan', checks: 'Can you turn numbers into something a busy person can act on?', pts: [
    [0, /\b(headline|key|main|first|start with|important|summary|one (thing|finding|insight)|insight|finding)\b/, 'What is the very first thing you would say to them?'],
    [1, /\b(simple|plain|jargon|easy|non[- ]?technical|everyday|understand\w*|avoid|skip|story|analogy)\b/, 'How would you handle the technical parts they would not follow?'],
    [2, /\b(suggest\w*|recommend\w*|next step|action|decision|decide|what they (can|could|should)|do next|should)\b/, 'What would you want the manager to do at the end of that conversation?']] },
  'analyst.5': { kind: 'concept', checks: 'Do you pick the right summary for messy real data?', pts: [
    [0, /\b(outliers?|extreme|very (large|high|low|small)|skew\w*|pull\w*|affected)\b/, 'What does one very large value do to the mean?'],
    [1, /\b(middle|centre|center|sorted|50th|half)\b/, 'How is the median actually worked out?'],
    [2, /\b(salar\w+|income|house|price|prices|for example|for instance|suppose|marks|rent)\b/, 'Give me a real example where you would report the median.']] },
  'software.0': { kind: 'concept', checks: 'Do you understand the ideas, or only the four words?', pts: [
    [0, /(?=.*\bencapsulat\w+)(?=.*\babstract\w+)(?=.*\binherit\w+)(?=.*\bpolymorphi\w+)/s, 'Can you name all four pillars for me?'],
    [1, /\b(hid\w+|reus\w+|same (method|function|name)|many forms|only (what|the)|wrap\w*|bundl\w+|keeps?|parent|child|overrid\w+|overload\w+)\b/, 'Pick any one of them and explain it in a single line.'],
    [2, /\b(car|vehicle|animal|dog|cat|shape|circle|square|bank|account|atm|for example|for instance|like)\b/, 'Give me a simple real-life example of inheritance or polymorphism.']] },
  'software.1': { kind: 'concept', checks: 'Do you know when each one is the right choice?', pts: [
    [0, /\b(mutable|immutable|chang\w+|modif\w+|cannot|can't|fixed|edit\w*)\b/, 'Which of the two can you change after creating it?'],
    [1, /\b(square|round|brackets?|parenthes[ie]s|curly)\b|\[|\(/, 'How do you write each one in code?'],
    [2, /\b(use a|i('d| would)? use|when|for example|for instance|coordinates?|cart|faster|dictionary key|constant)\b/, 'When would you choose a tuple over a list?']] },
  'software.2': { kind: 'concept', checks: 'Can you follow a request from start to finish?', pts: [
    [0, /\b(dns|domain name|ip address|ip)\b/, 'How does the browser find out which server to talk to?'],
    [1, /\b(request|connect\w*|https?|tcp|tls|ssl|handshake)\b/, 'Once it has the address, what does the browser send?'],
    [2, /\b(respon\w+|repl(y|ies)|sends? back|returns?|html|css|render\w*|display\w*|shows?)\b/, 'What comes back, and what does the browser do with it?']] },
  'software.3': { kind: 'concept', checks: 'Can you choose a database for a reason?', pts: [
    [0, /\b(tables?|rows|columns|schema|structured|relational|fixed)\b/, 'How does a SQL database organise its data?'],
    [1, /\b(documents?|key[- ]?value|flexible|unstructured|json|non[- ]?relational|graph|schema[- ]?less|scal\w+)\b/, 'And how is data stored in a NoSQL database?'],
    [2, /\b(mysql|postgres\w*|oracle|mongo ?db|mongo|redis|cassandra|firebase|dynamo\w*|sql server|sqlite)\b/, 'Name one of each, and what you would use it for.']] },
  'software.4': { kind: 'story', checks: 'Do you debug in steps, or by guessing?', pts: [
    [0, /\b(error|bug|issue|crash\w*|fail\w*|wrong|problem|not working|didn't work|slow|broke\w*)\b/, 'What exactly was going wrong for the user?'],
    [1, /\b(logs?|debug\w*|print\w*|console|traced?|tested|breakpoints?|checked|found|noticed|step by step|narrow\w*|reproduc\w+)\b/, 'How did you narrow down where the bug was?'],
    [2, /\b(fix\w*|solved|changed|updated|corrected|added|learn(ed|t)|resolved|lowercased)\b/, 'What was the fix, and what do you do differently now?']] },
  'software.5': { kind: 'concept', checks: 'Can you explain a basic idea simply and correctly?', pts: [
    [0, /\b(programs?|applications?|apps?|software|systems?|services?)\b.{0,60}\b(talk\w*|communicat\w+|ask|connect\w*|interact\w*|exchange|share|another|each other)\b|\binterface\b/, 'In one line, what does an API let two programs do?'],
    [1, /\b(requests?|respon\w+|json|endpoints?|get|post|sends?|returns?)\b/, 'What goes in, and what comes back, when you call one?'],
    [2, /\b(weather|payments?|google|maps?|upi|razorpay|login|for example|for instance|like when|swiggy|zomato|ticket)\b/, 'Give me an example of an API you have used or could use.']] },
  'recruiter.0': { kind: 'plan', checks: 'Do you have a plan beyond posting the job and waiting?', pts: [
    [1, /\b(boolean|naukri|linkedin|portals?|indeed|search\w*|database)\b/, 'Which platforms would you search, and how?'],
    [2, /\b(referrals?|refer|communit\w+|alumni|groups?|network\w*|colleges?|campus)\b/, 'How would you reach people who are not actively applying?'],
    [3, /\b(track\w*|measur\w+|response rate|which source|data|weekly|compare|works? best|sheet)\b/, 'How would you know which source is actually working?']] },
  'recruiter.1': { kind: 'plan', checks: 'Can you be quick and still fair?', pts: [
    [0, /\b(must[- ]?have|required|key skills?|job description|jd|requirements?|skills?)\b/, 'What is the first thing you look for on the page?'],
    [1, /\b(projects?|experience|proof|worked on|past roles?|evidence|internships?|achievements?)\b/, 'How do you tell a real skill from one that is only listed?'],
    [2, /\b(location|notice period|eligib\w+|salary|ctc|batch|qualification|gaps?)\b/, 'What practical details do you check before you call someone?']] },
  'recruiter.2': { kind: 'plan', checks: 'Do you stay calm, find the cause and have a backup?', pts: [
    [0, /\b(call|ask|speak|talk|contact|reason|understand|why|reach out)\b/, 'What would you say to that candidate?'],
    [1, /\b(backup|back up|second|other candidates?|next candidate|pipeline|waiting|alternat\w+|another candidate)\b/, 'The seat is still empty. How do you fill it quickly?'],
    [2, /\b(prevent|avoid|stay in touch|keep in touch|follow[- ]?up|regular\w*|engag\w+|next time|every week|learn)\b/, 'What would you change so it happens less often?']] },
  'recruiter.3': { kind: 'plan', checks: 'Can you push back politely, with facts?', pts: [
    [0, /\b(feedback|ask|understand|reason|why|specific|exactly|discuss|missing)\b/, 'What would you ask the manager first?'],
    [1, /\b(requirements?|job description|jd|criteria|must[- ]?haves?|expectations?|profile|revisit|update)\b/, 'How would you check that the job requirements are realistic?'],
    [2, /\b(market|data|salary|numbers|report|availab\w+|benchmark|show)\b/, 'What evidence could you bring to change their mind?']] },
  'recruiter.4': { kind: 'concept', checks: 'Have you actually used it to find people?', pts: [
    [0, /(?=.*\band\b)(?=.*\bor\b)|\boperators?\b/s, 'Which operators do you use, and what does each one do?'],
    [1, /\b(narrow\w*|widen\w*|filter\w*|specific|exact|control|refine|better results|limit\w*|exclude)\b/, 'How does it change the results you get?'],
    [2, /\b(for example|for instance|data analyst|developer|java|python|i (might|would) search|string|chennai)\b/, 'Say a search string you would use for a fresher role in Chennai.']] },
};

/** Asked when the visitor has a project on their saved resume. The title is filled in. */
export const PROJECT = {
  q: (t) => `I can see ${t} on your resume. Walk me through it.`,
  tips: ['The problem it solved and who it was for', 'What you did yourself, step by step', 'The tools you used and why', 'The result, and what you learned'],
  sample: 'The problem was that ___ took too long to do by hand. I built ___ on my own over ___ weeks. First I collected and cleaned the data, then I built the main part in ___, because it was quick to test. The result was that a task that took 2 hours now takes 15 minutes. I learned to test with real users early, and next I\'d add ___.',
};
/** Asked about using a skill from a pasted job description. The wording depends on the skill. */
export const SKILL = {
  q: (s) => [`This job asks for ${s}. What is the most difficult thing you have done with it?`, `${s[0].toUpperCase()}${s.slice(1)} is on this job's list. Tell me about something real you did with it.`, `Think of your best piece of work using ${s}. What was it, and what did you do?`][s.length % 3],
  tips: ['Where you used it: a project, internship or course', 'What you did yourself, step by step', 'The result, with a number if you can'],
  sample: (s) => `I used ${s} in my ___ project at college. The goal was to ___. First I ___, then I ___, and I checked the work with ___. As a result, ___ went from ___ to ___. I'm still learning the more advanced side of ${s}, and I'd like to go deeper on ___ in this role.`,
  kind: 'story', pts: [
    [0, /\b(projects?|internships?|college|course|class|training|certif\w+|workshop|at work|my job|hackathon|club|event)\b/, 'Where did you use it? A project, an internship or a course is fine.'],
    [1, /\b(first|then|next|i (built|made|created|wrote|used|cleaned|designed|tested|set up|planned|led|worked|spoke|presented|prepared|fixed|helped)|step by step)\b/, 'What exactly did you do yourself, step by step?'],
    [2, /\b(result|finally|in the end|improved|reduced|increased|saved|finished|completed|accuracy|percent|learn(ed|t)|so that|went from|faster|won)\b|%/, 'What came out of it? Give me a number if you have one.']],
};
/** Asked about one line of a pasted job description, such as "prepare weekly sales reports". */
export const TASK = {
  q: [
    (t) => `The job post says you would ${t}. It's your first week and that lands on your desk. What do you do?`,
    (t) => `Part of this job is to ${t}. Take me through how you would do it.`,
    (t) => `Say you've been asked to ${t}, and halfway through you can see it won't be ready on time. What do you do?`,
  ],
  tips: ['Ask what is needed, who it is for and by when', 'Give your steps in order, with the tools you would use', 'Say how you would check it and who you would keep informed'],
  sample: (t, tools, late) => `First I'd ask who it's for, what a good result looks like and when it's needed. Then I'd break it into steps${tools ? `, using ${tools}` : ''}, and start with the part I'm least sure of, because that is where delays come from. ${late ? 'If I saw it slipping, I\'d tell my senior the same day, say what is done and suggest what we could deliver first. ' : ''}I'd show an early version, check it against what was asked, and finally share it with a short note. I did something close to this in ___, where I ___.`,
  checks: 'Can you do the actual work in this post, or only name the skills?',
  kind: 'plan', pts: [
    [0, /\b(ask|who|deadline|understand|requirements?|goal|clarify|purpose|what (is|they) need\w*|expect\w*|by when)\b/, 'Before you start, what would you want to know?'],
    [1, /\b(first|then|next|after that|step|start (with|by)|begin)\b/, 'What would the actual steps be, from start to finish?'],
    [2, /\b(check\w*|review\w*|test\w*|verify|feedback|share|show|tell|inform|update|confirm|report)\b/, 'How would you know it was done well, and who would you tell?']],
};
LIVE.project = { ...LIVE['analyst.2'], checks: 'Is the work on your resume really yours?' };
