"""The resume form state: blank form, sample resume, and clean-up of what the browser sends."""
import copy

TEXT_FIELDS = ("sum", "skills", "cert", "ach", "lang", "course", "int", "jd")
ENTRY_FIELDS = {
    "edu": ("deg", "col", "yr", "score"),
    "proj": ("t", "tech", "l", "b"),
    "exp": ("t", "org", "dur", "b"),
}
P_FIELDS = ("name", "role", "email", "phone", "city", "link", "web")
MAX_TEXT = 20_000   # characters per field; a whole one-page resume is ~5,000
MAX_ENTRIES = 30    # per list (education, projects, internships)

BLANK = {
    "p": {k: "" for k in P_FIELDS},
    "sum": "",
    "edu": [{k: "" for k in ENTRY_FIELDS["edu"]}],
    "skills": "",
    "proj": [{k: "" for k in ENTRY_FIELDS["proj"]}],
    "exp": [{k: "" for k in ENTRY_FIELDS["exp"]}],
    "cert": "", "ach": "", "lang": "", "course": "", "int": "", "jd": "",
    "tpl": "classic",
    "sample": False,
}

SAMPLE = {
    "p": {"name": "Priya Raman", "role": "Data Analyst", "email": "priya.raman@example.com", "phone": "+91 55555 01234",
          "city": "Chennai", "link": "linkedin.com/in/priya-raman-sample", "web": "github.com/priya-sample"},
    "sum": "Final-year B.Tech Artificial Intelligence and Data Science student looking for a Data Analyst role in Chennai. "
           "Skilled in SQL, Python, Excel and Power BI, with project work on sales and attendance data. Quick to learn new "
           "tools and comfortable explaining numbers to non-technical teams.",
    "edu": [
        {"deg": "B.Tech, Artificial Intelligence and Data Science", "col": "Sri Ganesh College of Engineering, Chennai", "yr": "2022 – 2026", "score": "CGPA 8.4"},
        {"deg": "Class XII (State Board)", "col": "Govt. Higher Secondary School, Chennai", "yr": "2022", "score": "91%"},
        {"deg": "Class X (State Board)", "col": "Govt. Higher Secondary School, Chennai", "yr": "2020", "score": "93%"},
    ],
    "skills": "Languages: Python, SQL\nTools: Excel, Power BI, Git, Jupyter\nLibraries: Pandas, NumPy, Matplotlib, Scikit-learn\nSoft skills: Communication, Teamwork, Problem solving",
    "proj": [
        {"t": "Retail sales dashboard", "tech": "SQL, Power BI", "l": "github.com/priya-sample/retail-dashboard",
         "b": "Cleaned 12,000 rows of store sales data and built a 4-page Power BI dashboard\nFound that 3 product lines brought 60% of revenue, shared with the class as a case study"},
        {"t": "Student attendance predictor", "tech": "Python, Pandas, Scikit-learn", "l": "",
         "b": "Trained a model on 2 years of attendance records to flag students at risk, 84% accuracy\nAutomated the weekly report, cutting manual work from 2 hours to 15 minutes"},
    ],
    "exp": [{"t": "Data Analytics Intern", "org": "Sample Tech Solutions", "dur": "Jun – Jul 2025",
             "b": "Built Excel reports for 5 regional managers using pivot tables and VLOOKUP\nWrote SQL queries to pull weekly sales numbers for the team review"}],
    "cert": "Google Data Analytics Certificate (Coursera)\nIBM RAG and Agentic AI (Coursera, in progress)",
    "ach": "Won 2nd place in the college data hackathon, 2025\nVolunteer, NSS unit",
    "lang": "English, Tamil, Hindi",
    "course": "Machine Learning, Database Management Systems, Statistics for Data Science, Data Visualization",
    "int": "Chess, college Tamil literary club",
    "jd": "",
    "tpl": "classic",
    "sample": True,
}

SAMPLE_JD = """Junior Data Analyst (Freshers) – Chennai
We are hiring freshers (0-1 years) to join our analytics team in Chennai.
Responsibilities
- Clean and analyse large datasets using SQL and Python
- Build dashboards in Power BI or Tableau for business teams
- Present insights to stakeholders clearly
Requirements
- B.E / B.Tech / B.Sc in any discipline
- Strong in Excel, SQL and basic statistics
- Knowledge of Python (Pandas) is a plus
- Good communication skills in English and Tamil
- Attention to detail and problem solving"""


def _text(v):
    return v[:MAX_TEXT] if isinstance(v, str) else ""


def normalize(s):
    """Return a complete, well-typed state from whatever the browser sent.

    Unknown keys are dropped, wrong types become blanks, and long text is cut,
    so the checks never fail on odd input.
    """
    s = s if isinstance(s, dict) else {}
    S = copy.deepcopy(BLANK)
    p = s.get("p") if isinstance(s.get("p"), dict) else {}
    S["p"] = {k: _text(p.get(k)) for k in P_FIELDS}
    for k in TEXT_FIELDS:
        S[k] = _text(s.get(k))
    for k, fields in ENTRY_FIELDS.items():
        v = s.get(k)
        if isinstance(v, list):
            S[k] = [{f: _text(e.get(f)) for f in fields} for e in v[:MAX_ENTRIES] if isinstance(e, dict)]
    S["tpl"] = "pro" if s.get("tpl") == "pro" else "classic"
    S["sample"] = s.get("sample") is True
    return S
