"""Write a starter summary from the degree, skills and projects. No AI, no network."""
import datetime
import re

from .resume import skill_list


def _list(a):
    return ", ".join(a[:-1]) + " and " + a[-1] if len(a) > 1 else (a[0] if a else "")


def gen_sum(S, now=None):
    now = now or datetime.date.today().year
    e = next((x for x in S["edu"] if x["deg"]), {"deg": "", "col": "", "yr": ""})
    yrs = re.findall(r"(?:19|20)\d{2}", e["yr"] or "")
    y = int(yrs[-1]) if yrs else 0
    sk = [s for s in skill_list(S) if not re.search(r"communication|teamwork|problem|english|tamil|hindi", s, re.I)][:4]
    pr = [x["t"].lower() for x in S["proj"] if x["t"]][:2]
    if e["deg"]:
        who = f"{e['deg']} student graduating in {y}" if y >= now else f"{e['deg']} graduate" + (f" ({y})" if y else "")
    else:
        who = "Final-year student"
    role = S["p"]["role"].strip() or "first"
    city = f" in {S['p']['city'].strip()}" if S["p"]["city"].strip() else ""
    skills = f" Skilled in {_list(sk)}" if sk else ""
    projects = f"{', with' if sk else ' Hands-on'} project work on {_list(pr)}" if pr else ""
    end = "." if sk or pr else ""
    return f"{who}, looking for a {role} role{city}.{skills}{projects}{end} Quick to learn new tools and ready to deliver from the first week."
