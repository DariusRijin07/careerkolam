"""Best-effort parse of a pasted resume, LinkedIn About or notes into form state."""
import copy
import re

from .state import BLANK
from .utils import wc

I = re.I | re.A
CITY = re.compile(r"\b(chennai|bengaluru|bangalore|coimbatore|madurai|trichy|tiruchirappalli|salem|vellore|tirunelveli|erode|"
                  r"tiruppur|thanjavur|hosur|hyderabad|mumbai|pune|delhi|new delhi|noida|gurugram|gurgaon|kolkata|kochi|"
                  r"puducherry|pondicherry)\b", I)
HD = [(re.compile(r, re.A), k) for r, k in [
    (r"^(summary|objective|career objective|profile|professional summary|about( me)?)$", "sum"),
    (r"^(education|academics?|academic details|academic qualifications?|qualifications?|educational qualifications?)$", "edu"),
    (r"^(skills|technical skills|key skills|core skills|skill set|skills and tools|tools)$", "skills"),
    (r"^(projects?|academic projects?|personal projects?|key projects?)$", "proj"),
    (r"^(experience|work experience|internships?|internship experience|professional experience|employment)$", "exp"),
    (r"^(certifications?|certificates|courses|online courses|certifications and courses)$", "cert"),
    (r"^(achievements?|awards|activities|extra.?curricular( activities)?|co.?curricular( activities)?|positions? of responsibility|achievements and activities)$", "ach"),
    (r"^(languages?( known)?)$", "lang"),
    (r"^(relevant coursework|coursework|key courses|core subjects|subjects)$", "course"),
    (r"^(interests|hobbies|hobbies and interests|interests and hobbies)$", "int"),
]]
BUL = re.compile(r"^[•\-*–·▪●○]\s*")
EDUW = re.compile(r"\b(b\.?\s?tech|b\.?\s?e\b|bachelor|master|m\.?\s?tech|m\.?\s?e\b|mba|mca|bca|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|ba\b|ma\b|"
                  r"diploma|hsc|sslc|12th|10th|class\s*(x|xii|10|12)|xii\b|higher secondary|secondary)", I)
YR = re.compile(r"((?:19|20)\d{2})(\s*(?:-|–|to)\s*((?:19|20)\d{2}|present|current))?", I)
SCORE = re.compile(r"(?:(?:cgpa|gpa|percentage)\s*[:-]?\s*\d{1,2}(?:\.\d{1,2})?\s*(?:%|/\s*10)?)|(?:\d{1,2}(?:\.\d{1,2})?\s*(?:%|/\s*10|cgpa|gpa))", I)
_MON = r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*"
DUR = re.compile(
    r"(" + _MON + r"(?:(?:19|20)\d{2})?\s*(?:-|–|to)\s*(?:" + _MON + r")?(?:(?:19|20)\d{2}|present|current)?)"
    r"|((?:19|20)\d{2}\s*(?:-|–|to)\s*(?:(?:19|20)\d{2}|present))|(\d+\s*(?:months?|weeks?))", I)
PROJ_LINK = re.compile(r"^(?:link|github|demo|live)?\s*:?\s*((?:https?://)?(?:www\.)?(?:github\.com|[\w-]+\.(?:netlify|vercel|github)\.(?:app|io))/?\S*)$", I)


def _split_title(s):
    # Case-sensitive on purpose: a comma only splits before a capital letter.
    return [x.strip() for x in re.split(r"\s*\|\s*|\s+[-–—]\s+|\s*,\s*(?=[A-Z])", s) if x.strip()]


def _strip(arr):
    return [BUL.sub("", l) for l in arr if l]


def _entries(arr, is_exp):
    out, e = [], None
    for l in arr:
        if not l:
            continue
        b = bool(BUL.search(l))
        tl = re.match(r"^(tech|tools|technologies|tech stack)\s*:\s*(.+)$", l, I)
        if e and tl and not is_exp:
            e["tech"] = tl.group(2)
            continue
        lk = PROJ_LINK.search(BUL.sub("", l))
        if e and lk and not is_exp:
            e["l"] = lk.group(1)
            continue
        if b or (e and len(l) > 70):
            if not e:
                e = {"t": "", "tech": "", "org": "", "dur": "", "b": ""}
                out.append(e)
            e["b"] += ("\n" if e["b"] else "") + BUL.sub("", l)
            continue
        e = {"t": "", "tech": "", "org": "", "dur": "", "b": ""}
        out.append(e)
        s = l
        d = DUR.search(s)
        if d and is_exp:
            e["dur"] = d.group(0).strip()
            s = s.replace(d.group(0), "", 1)
            s = re.sub(r"[(\s|,–-]+$", "", s)
            s = re.sub(r"\(\s*\)", "", s, count=1)
        p = _split_title(s)
        e["t"] = p[0] if p else s
        if is_exp:
            e["org"] = ", ".join(p[1:])
        else:
            e["tech"] = re.sub(r"^(tech|tools)\s*:\s*", "", ", ".join(p[1:]), flags=I)
    if is_exp:
        return [{"t": x["t"], "org": x["org"], "dur": x["dur"], "b": x["b"]} for x in out]
    return [{"t": x["t"], "tech": x["tech"], "l": x.get("l", ""), "b": x["b"]} for x in out]


def parse(txt, keep_jd=""):
    o = copy.deepcopy(BLANK)
    o["edu"], o["proj"], o["exp"], o["jd"] = [], [], [], keep_jd

    em = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", txt, re.A)
    if em:
        o["p"]["email"] = em.group(0)
    ph = re.search(r"(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b", txt, re.A)
    if ph:
        o["p"]["phone"] = ph.group(0).strip()
    li = re.search(r"(?:https?://)?(?:[a-z]{2,3}\.)?linkedin\.com/[^\s,|]+", txt, I)
    if li:
        o["p"]["link"] = li.group(0)
    gh = re.search(r"(?:https?://)?(?:www\.)?(?:github\.com/[^\s,|]+|[\w-]+\.(?:netlify|vercel|github)\.(?:app|io)[^\s,|]*)", txt, I)
    if gh:
        o["p"]["web"] = gh.group(0)

    buf = {k: [] for k in ("sum", "edu", "skills", "proj", "exp", "cert", "ach", "lang", "course", "int")}
    cur, top = "top", []
    for raw in re.split(r"\r?\n", txt):
        l = raw.strip()
        if not l:
            if cur != "top":
                buf[cur].append("")
            continue
        h = re.sub(r"[:\-–—\s]+$", "", BUL.sub("", l)).strip().lower()
        hit = next((k for r, k in HD if r.search(h)), None)
        if hit and len(l) < 45:
            cur = hit
            continue
        inl = re.match(r"^([A-Za-z ]{3,30}):\s*(.+)$", l)
        if inl:
            hh = next((k for r, k in HD if r.search(inl.group(1).strip().lower())), None)
            if hh:
                cur = hh
                buf[cur].append(inl.group(2))
                continue
        (top if cur == "top" else buf[cur]).append(l)

    # Header block: name, role and city
    toks = [t.strip() for l in top for t in re.split(r"\s*[|,·•]\s*", l) if t.strip()]
    keep = [t for t in toks
            if not re.search(r"@|linkedin|github|https?:|www\.|\.app\b", t, I)
            and not re.search(r"\d{5}", t, re.A)
            and not re.search(r"^(phone|mobile|email|e-mail|address)\b", t, I)]
    city_t = next((t for t in keep if CITY.search(t)), None)
    if city_t:
        c = CITY.search(city_t).group(0)
        o["p"]["city"] = c[0].upper() + c[1:].lower()
    rest = [t for t in keep if not CITY.search(t) or len(t.split()) > 3]
    if rest:
        o["p"]["name"] = rest[0]
    if len(rest) > 1 and wc(rest[1]) <= 6:
        o["p"]["role"] = rest[1]

    o["sum"] = " ".join(x for x in buf["sum"] if x)
    o["skills"] = "\n".join(_strip(buf["skills"]))

    # Education: group lines into entries, then pull out years and scores
    g, eg = None, []
    for l in buf["edu"]:
        if not l:
            g = None
            continue
        if g is None or (EDUW.search(l) and any(EDUW.search(x) for x in g)):
            g = []
            eg.append(g)
        g.append(BUL.sub("", l))
    for gr in eg:
        t = "\n".join(gr)
        y, s = YR.search(t), SCORE.search(t)
        if y:
            t = t.replace(y.group(0), "", 1)
        if s:
            t = t.replace(s.group(0), "", 1)
        parts = [re.sub(r"^[,:\-–()\s]+|[,:\-–()\s]+$", "", x) for x in re.split(r"\s*[|·\n]\s*|\s*,\s*|\s+[-–]\s+", t)]
        parts = [x for x in parts if x and not re.match(r"^(cgpa|gpa|percentage|year)$", x, I)]
        o["edu"].append({"deg": parts[0] if parts else "", "col": ", ".join(parts[1:]),
                         "yr": y.group(0).strip() if y else "", "score": s.group(0).strip() if s else ""})

    o["proj"] = _entries(buf["proj"], False)
    o["exp"] = _entries(buf["exp"], True)

    o["cert"] = "\n".join(_strip(buf["cert"]))
    o["ach"] = "\n".join(_strip(buf["ach"]))
    o["lang"] = ", ".join(_strip(buf["lang"]))
    o["course"] = ", ".join(_strip(buf["course"]))
    o["int"] = ", ".join(_strip(buf["int"]))

    for k in ("edu", "proj", "exp"):
        if not o[k]:
            o[k].append(copy.deepcopy(BLANK[k][0]))
    return o
