"""Resume model, plain-text export and the resume health checks.

model() and plain() also exist in the browser (src/resume.js) because the live preview
and the PDF are made there. Keep the two in step.
"""
import math
import re

from .utils import bl, jround, lines, wc


def skill_lines(S):
    out = []
    for l in lines(S["skills"]):
        m = re.match(r"^([^:]{2,30}):\s*(.+)$", l)
        out.append({"lab": m.group(1).strip(), "text": m.group(2).strip()} if m else {"text": l})
    return out


def skill_list(S):
    parts = []
    for x in skill_lines(S):
        parts += re.split(r"\s*[,;|•]\s*", x["text"])
    return [s.strip() for s in parts if s.strip()]


def model(S):
    """Turn the form state into an ordered resume: name, role, contact line and sections."""
    p, secs = S["p"], []

    def add(t, items):
        items = [i for i in items if i]
        if items:
            secs.append({"t": t, "items": items})

    def join(sep, xs):
        return sep.join(x for x in xs if x)

    add("Summary", [{"text": S["sum"].strip()}] if S["sum"].strip() else [])
    add("Education", [
        {"h": e["deg"] or e["col"], "r": e["yr"], "sub": join(" · ", [e["col"] if e["deg"] else "", e["score"]])}
        for e in S["edu"] if e["deg"] or e["col"]
    ])
    add("Skills", skill_lines(S))
    add("Relevant coursework", [{"text": S["course"].strip()}] if S["course"].strip() else [])
    add("Projects", [
        {"h": x["t"], "sub": join(" · ", [x["tech"], x["l"]]), "b": bl(x["b"])}
        for x in S["proj"] if x["t"]
    ])
    add("Internships and experience", [
        {"h": join(", ", [x["t"], x["org"]]), "r": x["dur"], "b": bl(x["b"])}
        for x in S["exp"] if x["t"] or x["org"]
    ])
    add("Certifications", [{"b": bl(S["cert"])}] if bl(S["cert"]) else [])
    add("Achievements and activities", [{"b": bl(S["ach"])}] if bl(S["ach"]) else [])
    add("Languages", [{"text": S["lang"].strip()}] if S["lang"].strip() else [])
    add("Interests", [{"text": S["int"].strip()}] if S["int"].strip() else [])
    return {
        "name": p["name"].strip(),
        "role": p["role"].strip(),
        "contact": [s.strip() for s in (p["email"], p["phone"], p["city"], p["link"], p["web"]) if s.strip()],
        "secs": secs,
    }


def plain(m):
    """Plain text version, for job portal forms and for keyword checks."""
    L = [x for x in (m["name"], m["role"], " | ".join(m["contact"])) if x]
    for s in m["secs"]:
        L += ["", s["t"].upper()]
        for it in s["items"]:
            if it.get("h"):
                L.append(it["h"] + (" | " + it["r"] if it.get("r") else ""))
            if it.get("sub"):
                L.append(it["sub"])
            if it.get("text"):
                L.append((it["lab"] + ": " if it.get("lab") else "") + it["text"])
            L += ["- " + x for x in it.get("b") or []]
    return "\n".join(L)


VERBS = set(
    "built developed designed created analysed analyzed automated implemented led managed organised organized "
    "improved reduced increased trained deployed cleaned visualised visualized wrote researched tested coordinated "
    "presented conducted launched optimised optimized collected processed achieved won delivered streamlined mentored "
    "handled recruited screened prepared found made ran set modelled modeled scraped predicted integrated migrated "
    "configured planned hosted raised taught supported resolved surveyed interviewed drafted".split()
)
WEAK = re.compile(r"\b(responsible for|worked on|helped in|various|etc)\b", re.I | re.A)


def health(S, m):
    """Resume health checks. Returns a 0-100 score and pass/fail items, failures first."""
    pts = [b for x in S["proj"] + S["exp"] for b in bl(x["b"])]
    words, sw = wc(plain(m)), wc(S["sum"])

    def first(b):
        return re.sub(r"[^a-z]", "", b.split()[0].lower()) if b.split() else ""

    joined = " ".join(pts)
    c = [
        (bool(S["p"]["email"].strip() and S["p"]["phone"].strip()), "Email and phone are on top", "Add your email and phone number"),
        (bool(re.search(r"linkedin\.com", S["p"]["link"], re.I)), "LinkedIn link added", "Add your LinkedIn link, recruiters open it"),
        (20 <= sw <= 75, "Summary is 2 to 4 lines", "Keep the summary to 2 to 4 lines, about 20 to 75 words"),
        (len([x for x in S["proj"] if x["t"]]) >= 2, "Two or more projects", "Add at least 2 projects, they count most for freshers"),
        (len(pts) > 0 and len([b for b in pts if first(b) in VERBS]) / len(pts) >= 0.6,
         "Points start with action verbs", "Start points with verbs like Built, Analysed, Automated"),
        (len(pts) > 0 and len([b for b in pts if re.search(r"\d", b)]) >= math.ceil(len(pts) / 3),
         "Results have numbers", "Put a number in a third of your points: rows, %, users, time saved"),
        (not WEAK.search(joined), "No weak phrases", 'Swap "worked on" or "responsible for" for what you actually did'),
        (not re.search(r"(^|\s)I\s", joined + " "), 'No "I" in the points', 'Drop "I" from your points'),
        (200 <= words <= 650, "Fits on one page", f"Aim for 200 to 650 words so it fits one page (now {words})"),
    ]
    score = jround(len([x for x in c if x[0]]) / len(c) * 100)
    items = sorted(({"ok": ok, "text": good if ok else bad} for ok, good, bad in c), key=lambda x: x["ok"])
    return {"score": score, "items": items}
