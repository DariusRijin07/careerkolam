"""Compare a resume against a job post.

Skills on lines that say "plus", "preferred", "good to have" etc. are nice-to-haves;
everything else is a must-have and counts double in the score.
Also checks marks / CGPA cut-offs, batch year, location, experience and degrees.
"""
import re

from .resume import plain
from .skills import SK, has
from .utils import jnum, jround

I = re.I | re.A
NICE = re.compile(r"plus|preferred|good to have|nice to have|bonus|added advantage|desirable|optional|advantageous", I)
STOP = set(
    "this that with will your from have about their they them what which when were been more into such also only other "
    "than then each some must able work working team teams role roles candidate candidates company job jobs year years "
    "good strong knowledge skills skill experience required requirements responsibilities responsibility apply hiring "
    "looking opportunity based using including across within ensure provide support make well like should would could "
    "new least over under per day days week month months time full part join us we our you are and the for any all can "
    "etc preferred desired understanding ability excellent great basic handle related field degree graduate graduates "
    "freshers fresher salary location office shift immediate joiners joining".split()
)
CITIES = ["Chennai", "Bengaluru", "Bangalore", "Coimbatore", "Hyderabad", "Pune", "Mumbai", "Delhi", "Noida", "Gurugram",
          "Gurgaon", "Kolkata", "Kochi", "Madurai", "Trichy", "Salem", "Tirunelveli", "Vellore", "Hosur", "Remote", "Hybrid"]
KNOWN = {a for s in SK for a in s[1:]}

YEARS = re.compile(r"(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d{1,2}))?\s*\+?\s*(?:years?|yrs?)", I)
FRESHER = re.compile(r"fresher|entry[\s-]?level|graduate trainee|0\s*(?:-|–|to)\s*1\s*(?:years?|yrs?)|no experience", I)
PCT = re.compile(r"(?:minimum|min\.?|at least|above|of)\s*(\d{2})\s*%|(\d{2})\s*%\s*(?:and above|or above|throughout|aggregate|minimum|in all)", I)
CGPA = re.compile(r"(?:cgpa|gpa)\s*(?:of\s*)?(?:>=|≥|above|minimum|min\.?|of at least|at least)?\s*(\d(?:\.\d{1,2})?)|(\d(?:\.\d{1,2})?)\s*(?:cgpa|gpa)\s*(?:and above|or above|minimum)", I)
MY_PCT = re.compile(r"(\d{2}(?:\.\d+)?)\s*%")
MY_CGPA = re.compile(r"(\d(?:\.\d{1,2})?)\s*(?:cgpa|gpa|/\s*10)|(?:cgpa|gpa)\s*[:-]?\s*(\d(?:\.\d{1,2})?)", I)
BATCH_LINE = re.compile(r"batch|pass(?:ed)?[\s-]*outs?|passing out|year of passing|\byop\b", I)
DEGREE = re.compile(r"b\.?\s?tech|b\.?\s?e\b|bachelor|b\.?\s?sc|bca|b\.?\s?com|mba|mca|m\.?\s?tech|degree|diploma", I)
DEGREES = re.compile(r"\b(b\.?\s?e|b\.?\s?tech|b\.?\s?sc|b\.?\s?com|bca|mca|mba|m\.?\s?tech|any graduate|bachelor'?s?)\b", I)
TITLE = re.compile(r"(?:job title|position|role|designation)\s*[:-]\s*([^\n]{3,60})", I)


def _unique(xs):
    return list(dict.fromkeys(xs))


def analyse_job(S, m):
    jd = (S.get("jd") or "").strip()
    if not jd:
        return {"empty": True}
    R, jl = plain(m), re.split(r"\n+", jd)

    found = []
    for s in SK:
        if not has(jd, s):
            continue
        ls = [l for l in jl if has(l, s)]
        found.append({"name": s[0], "nice": bool(ls) and all(NICE.search(l) for l in ls), "in": has(R, s)})

    def w(x):
        return 1 if x["nice"] else 2

    tot = sum(w(x) for x in found)
    got = sum(w(x) for x in found if x["in"])
    pct = jround(got / tot * 100) if tot else 0
    must_miss = [x for x in found if not x["in"] and not x["nice"]]
    nice_miss = [x for x in found if not x["in"] and x["nice"]]
    hit = [x for x in found if x["in"]]
    if not found:
        verdict = "No known skills found in this post"
    elif pct >= 75:
        verdict = "Strong match, apply"
    elif pct >= 50:
        verdict = "Good match, close the gaps first"
    else:
        verdict = "Weak match for now"

    notes = []  # [ok, text]
    yr = YEARS.search(jd)
    if FRESHER.search(jd):
        notes.append([True, "The post is open to freshers."])
    elif yr and int(yr.group(1)) >= 2:
        span = yr.group(1) + (" to " + yr.group(2) if yr.group(2) else "+")
        notes.append([False, f"It asks for {span} years of experience. Apply if your internships come close, and say so in your summary."])

    # Marks and CGPA cut-offs
    pc, cg = PCT.search(jd), CGPA.search(jd)
    my_pc = [float(x.group(1)) for x in (MY_PCT.search(e["score"]) for e in S["edu"]) if x]
    my_cg = [float(x.group(1) or x.group(2)) for x in (MY_CGPA.search(e["score"]) for e in S["edu"]) if x]
    if pc:
        need = float(pc.group(1) or pc.group(2))
        if my_pc:
            low = min(my_pc)
            notes.append([low >= need, f"It asks for {jnum(need)}% or above. Your lowest mark on the resume is {jnum(low)}%."])
        else:
            notes.append([False, f"It asks for {jnum(need)}% or above. Add your marks under Education."])
    if cg:
        need = float(cg.group(1) or cg.group(2))
        if need <= 10:
            if my_cg:
                mine = min(my_cg)
                notes.append([mine >= need, f"It asks for a CGPA of {jnum(need)} or above. Yours is {jnum(mine)}."])
            else:
                notes.append([False, f"It asks for a CGPA of {jnum(need)} or above. Add your CGPA under Education."])

    # Batch / year of passing
    by = _unique(y for l in jl if BATCH_LINE.search(l) for y in re.findall(r"20\d{2}", l))
    if by:
        deg = next((e for e in S["edu"] if DEGREE.search(e["deg"])), S["edu"][0] if S["edu"] else {})
        ys = re.findall(r"20\d{2}", deg.get("yr") or "")
        mine = ys[-1] if ys else ""
        tail = f" You graduate in {mine}." if mine else " Add your graduation year."
        notes.append([bool(mine) and mine in by, f"It's for the {', '.join(by)} batch.{tail}"])

    # Location
    cities = [c for c in CITIES if re.search(r"\b" + c + r"\b", jd, I)]
    if cities:
        mine = S["p"]["city"].strip()
        same = bool(mine) and any(c.lower() == mine.lower() or c == "Remote" for c in cities)
        tail = "" if same else (f" Your resume says {mine}." if mine else " Add your city to the resume.")
        notes.append([same, f"Location in the post: {', '.join(cities)}.{tail}"])

    dg = [x.group(0) for x in DEGREES.finditer(jd)]
    if dg:
        notes.append([True, f"Degrees it mentions: {', '.join(_unique(re.sub(r'\s', '', x.upper()) for x in dg))}."])

    # Job title
    tm = TITLE.search(jd)
    title = tm.group(1) if tm else next((l.strip() for l in jl if l.strip()), "")
    title = re.sub(r"\s*[(\[].*$", "", title)
    title = re.sub(r"\s+[-–|]\s+.*$", "", title).strip()
    if len(title.split()) > 7 or re.search(r"[.!?]$", title):
        title = ""

    # Words the post repeats that the resume never uses
    cnt = {}
    for t in re.findall(r"[a-z][a-z+#.]{3,}", jd.lower()):
        k = t[:-1] if t.endswith(".") else t
        if k in STOP or k in KNOWN:
            continue
        cnt[k] = cnt.get(k, 0) + 1
    repeated = [
        [k, c] for k, c in cnt.items()
        if c >= 2 and not re.search(r"\b" + re.escape(k) + r"\b", R, I)
    ]
    repeated = sorted(repeated, key=lambda kc: -kc[1])[:6]

    return {"empty": False, "pct": pct, "verdict": verdict, "found": found, "mustMiss": must_miss,
            "niceMiss": nice_miss, "hit": hit, "notes": notes, "title": title, "repeated": repeated}
