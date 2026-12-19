"""Small text helpers shared by the checks. They mirror the browser's src/utils.js."""
import math
import re

_BULLET = re.compile(r"^[•\-*–·]\s*")


def lines(t):
    """Non-empty trimmed lines."""
    return [s.strip() for s in re.split(r"\n+", str(t or "")) if s.strip()]


def bl(t):
    """Lines with any leading bullet character removed."""
    return [x for x in (_BULLET.sub("", l) for l in lines(t)) if x]


def wc(t):
    """Word count."""
    return len(str(t or "").split())


def jround(x):
    """Round half up, like JavaScript's Math.round (Python's round() rounds half to even)."""
    return int(math.floor(x + 0.5))


def jnum(x):
    """Format a number the way JavaScript prints it: 60 not 60.0, 8.5 stays 8.5."""
    return str(int(x)) if float(x).is_integer() else repr(float(x))
