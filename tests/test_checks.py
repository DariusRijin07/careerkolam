"""Tests for the Python checks and the API. Run with:  python -m pytest"""
import copy

import pytest
from fastapi.testclient import TestClient

from app import app
from careerkolam.jobcheck import analyse_job
from careerkolam.parse import parse
from careerkolam.resume import health, model, plain
from careerkolam.state import BLANK, SAMPLE, SAMPLE_JD, normalize
from careerkolam.summary import gen_sum


def with_jd(jd, base=SAMPLE):
    S = copy.deepcopy(base)
    S["jd"] = jd
    return S


# ---------- resume model and health ----------

def test_sections_in_recruiter_order():
    m = model(copy.deepcopy(SAMPLE))
    assert [s["t"] for s in m["secs"]] == [
        "Summary", "Education", "Skills", "Relevant coursework", "Projects",
        "Internships and experience", "Certifications", "Achievements and activities", "Languages", "Interests",
    ]
    assert "CGPA 8.4" in m["secs"][1]["items"][0]["sub"]


def test_skips_empty_sections():
    assert model(copy.deepcopy(BLANK))["secs"] == []


def test_plain_text_export():
    txt = plain(model(copy.deepcopy(SAMPLE)))
    assert txt.startswith("Priya Raman\nData Analyst\npriya.raman@example.com | ")
    assert "\nEDUCATION\n" in txt and "- Cleaned 12,000 rows" in txt


def test_sample_health_is_high():
    S = copy.deepcopy(SAMPLE)
    assert health(S, model(S))["score"] >= 85


def test_flags_weak_phrases_and_i():
    S = copy.deepcopy(SAMPLE)
    S["proj"][0]["b"] = "I worked on a dashboard"
    bad = [x["text"] for x in health(S, model(S))["items"] if not x["ok"]]
    assert any("worked on" in t for t in bad)
    assert any('Drop "I"' in t for t in bad)


def test_failures_come_first():
    S = copy.deepcopy(BLANK)
    items = health(S, model(S))["items"]
    oks = [x["ok"] for x in items]
    assert oks == sorted(oks)


# ---------- job check ----------

def test_must_haves_and_nice_to_haves():
    S = with_jd(SAMPLE_JD)
    S["skills"] = "Excel"
    r = analyse_job(S, model(S))
    assert "Pandas" in [x["name"] for x in r["found"] if x["nice"]]
    assert "Tableau" in [x["name"] for x in r["mustMiss"]]


def test_sample_is_good_match():
    S = with_jd(SAMPLE_JD)
    r = analyse_job(S, model(S))
    assert r["pct"] == 74
    assert r["verdict"] == "Good match, close the gaps first"
    assert "Tableau" in [x["name"] for x in r["mustMiss"]]
    assert r["title"] == "Junior Data Analyst"
    assert any(ok and "freshers" in t for ok, t in r["notes"])


def test_percentage_and_cgpa_cutoffs():
    jd = "Software Trainee\nMinimum 60% throughout in 10th, 12th and degree.\nCGPA of 8.5 and above.\nSkills: Java, SQL"
    S = with_jd(jd)
    notes = analyse_job(S, model(S))["notes"]
    assert [True, "It asks for 60% or above. Your lowest mark on the resume is 91%."] in notes
    assert [False, "It asks for a CGPA of 8.5 or above. Yours is 8.4."] in notes


def test_batch_year_and_location():
    jd = "Graduate Engineer Trainee\nEligible batch: 2025, 2026 pass-outs\nLocation: Coimbatore"
    S = with_jd(jd)
    notes = analyse_job(S, model(S))["notes"]
    assert [True, "It's for the 2025, 2026 batch. You graduate in 2026."] in notes
    assert next(n for n in notes if n[1].startswith("Location"))[0] is False


def test_experience_years():
    S = with_jd("Analyst\n3-5 years of experience in SQL")
    notes = analyse_job(S, model(S))["notes"]
    assert notes[0][0] is False and notes[0][1].startswith("It asks for 3 to 5 years of experience.")


def test_empty_job_post():
    assert analyse_job(copy.deepcopy(SAMPLE), model(copy.deepcopy(SAMPLE))) == {"empty": True}


# ---------- paste parser ----------

PASTE = """Karthik Subramanian
Software Developer | Coimbatore
karthik.s@example.com | +91 98765 43210 | linkedin.com/in/karthik-sample

Education
B.E Computer Science, PSG College of Technology, 2021 - 2025, CGPA 8.1
HSC, Govt. Hr. Sec. School, 2021, 88%

Skills
Languages: Java, Python
Tools: Git, MySQL

Projects
Bus pass app | React, Node.js
- Built a bus pass booking app used by 300 students

Internships
Web Intern, Sample Infotech, Jun - Aug 2024
- Fixed 25 UI bugs in the admin panel

Certifications
NPTEL Java Programming"""


def test_parse_fills_the_form():
    o = parse(PASTE)
    assert o["p"]["name"] == "Karthik Subramanian"
    assert o["p"]["role"] == "Software Developer"
    assert o["p"]["city"] == "Coimbatore"
    assert o["p"]["email"] == "karthik.s@example.com"
    assert o["p"]["phone"] == "+91 98765 43210"
    assert o["p"]["link"] == "linkedin.com/in/karthik-sample"
    assert len(o["edu"]) == 2
    assert o["edu"][0]["yr"] == "2021 - 2025" and o["edu"][0]["score"] == "CGPA 8.1"
    assert o["edu"][1]["score"] == "88%"
    assert o["proj"][0]["t"] == "Bus pass app" and o["proj"][0]["tech"] == "React, Node.js"
    assert o["proj"][0]["b"] == "Built a bus pass booking app used by 300 students"
    assert o["exp"][0] == {"t": "Web Intern", "org": "Sample Infotech", "dur": "Jun - Aug 2024", "b": "Fixed 25 UI bugs in the admin panel"}
    assert o["skills"] == "Git, MySQL"  # "Languages: …" and "Tools: …" read as headings, same as the old browser parser
    assert o["cert"] == "NPTEL Java Programming"


def test_parse_keeps_job_post():
    assert parse("Name", "keep me")["jd"] == "keep me"


# ---------- summary ----------

def test_summary_writer():
    s = gen_sum(copy.deepcopy(SAMPLE), 2026)
    assert s.startswith("B.Tech, Artificial Intelligence and Data Science student graduating in 2026, "
                        "looking for a Data Analyst role in Chennai.")
    assert "Skilled in Python, SQL, Excel and Power BI" in s


def test_summary_for_blank_form():
    assert gen_sum(copy.deepcopy(BLANK), 2026).startswith("Final-year student, looking for a first role.")


# ---------- input clean-up ----------

@pytest.mark.parametrize("bad", [None, 5, "x", [], {"p": "x", "edu": "x", "proj": [1, None, {"t": 3}], "sum": 7}])
def test_normalize_never_fails(bad):
    S = normalize(bad)
    m = model(S)
    health(S, m)
    analyse_job(S, m)
    gen_sum(S, 2026)
    assert set(S["p"]) == set(BLANK["p"])


def test_normalize_cuts_long_text():
    assert len(normalize({"sum": "a" * 50_000})["sum"]) == 20_000


# ---------- API ----------

client = TestClient(app)


def test_api_check():
    r = client.post("/api/check", json={"resume": with_jd(SAMPLE_JD)})
    assert r.status_code == 200
    body = r.json()
    assert body["health"]["score"] >= 85
    assert body["job"]["pct"] == 74
    assert r.headers["Cache-Control"] == "no-store"
    assert "frame-ancestors 'none'" in r.headers["Content-Security-Policy"]


def test_api_parse():
    r = client.post("/api/parse", json={"text": PASTE, "jd": "keep"})
    assert r.status_code == 200
    assert r.json()["resume"]["p"]["name"] == "Karthik Subramanian"
    assert r.json()["resume"]["jd"] == "keep"


def test_api_parse_needs_text():
    assert client.post("/api/parse", json={"text": "   "}).status_code == 400


def test_api_summary():
    r = client.post("/api/summary", json={"resume": SAMPLE})
    assert "Skilled in Python, SQL, Excel and Power BI" in r.json()["summary"]


def test_api_rejects_huge_body():
    r = client.post("/api/check", content=b"{" + b" " * (300 * 1024) + b"}", headers={"Content-Type": "application/json"})
    assert r.status_code == 413


def test_api_rejects_bad_shape():
    assert client.post("/api/check", json={"resume": "nope"}).status_code == 422


def test_ping():
    assert client.get("/api/ping").json() == {"ok": True}
