"""CareerKolam web server (FastAPI).

Serves the built page from dist/ and runs the checks under /api:
  POST /api/check    {resume}        -> {health, job}
  POST /api/parse    {text, jd}      -> {resume}
  POST /api/summary  {resume}        -> {summary}
  GET  /api/ping                     -> {ok: true}   (health check for the host)

Nothing a visitor sends is stored or logged: each request is checked and forgotten.
Run locally:  uvicorn app:app --reload   (after `npm run build`), or see README.
"""
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from careerkolam.jobcheck import analyse_job
from careerkolam.parse import parse
from careerkolam.resume import health, model
from careerkolam.state import MAX_TEXT, normalize
from careerkolam.summary import gen_sum

DIST = Path(__file__).parent / "dist"
MAX_BODY = 256 * 1024  # bytes; a full resume plus a job post is well under 50 KB

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    # Everything is self-hosted: no CDNs, trackers or third-party scripts.
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    ),
}

app = FastAPI(title="CareerKolam", docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method == "POST":
        size = request.headers.get("content-length")
        if size is None:
            return JSONResponse({"error": "Content-Length is required."}, status_code=411)
        if not size.isdigit() or int(size) > MAX_BODY:
            return JSONResponse({"error": "That's too much text to check at once."}, status_code=413)
    response = await call_next(request)
    response.headers.update(SECURITY_HEADERS)
    path = request.url.path
    if path.startswith("/assets/"):
        # Hashed build assets never change, so cache them for a year.
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


class ResumeIn(BaseModel):
    resume: dict = Field(default_factory=dict)


class ParseIn(BaseModel):
    text: str = Field(max_length=MAX_TEXT * 3)
    jd: str = Field("", max_length=MAX_TEXT)


@app.get("/api/ping")
def ping():
    return {"ok": True}


@app.post("/api/check")
def check(body: ResumeIn):
    S = normalize(body.resume)
    m = model(S)
    return {"health": health(S, m), "job": analyse_job(S, m)}


@app.post("/api/parse")
def parse_text(body: ParseIn):
    if not body.text.strip():
        return JSONResponse({"error": "Paste your details in the box first."}, status_code=400)
    return {"resume": parse(body.text, body.jd)}


@app.post("/api/summary")
def summary(body: ResumeIn):
    return {"summary": gen_sum(normalize(body.resume))}


if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="site")
else:
    @app.get("/")
    def not_built():
        return PlainTextResponse("The page isn't built yet. Run `npm run build`, then restart the server.", status_code=503)
