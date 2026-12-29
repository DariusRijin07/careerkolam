// Puts together the private test site in .private/: the built pages, the API, the password lock and its settings.
// Usage: npm run stage:private -- <KV namespace id>
import { cpSync, rmSync, writeFileSync, existsSync } from 'node:fs';
const kv = process.argv[2], out = '.private';
if (!/^[a-z0-9-]{8,}$/i.test(kv || '')) throw new Error('Give the KV namespace id of the private site.');
if (!existsSync('dist/index.html')) throw new Error('Build the site first.');
rmSync(out, { recursive: true, force: true });
for (const d of ['dist', 'functions', 'server', 'src']) cpSync(d, `${out}/${d}`, { recursive: true });
cpSync('private/_middleware.js', `${out}/functions/_middleware.js`);
writeFileSync(`${out}/wrangler.toml`, `name = "careerkolam-private"
pages_build_output_dir = "./dist"
compatibility_date = "2026-12-01"
compatibility_flags = ["nodejs_compat"]

[vars]
LIVE_AI = "on"
LOG_USAGE = "on"
LIVE_PER_PASS = "30"
PRACTICE_PER_PASS = "20"
FREE_PER_DAY = "0"
PAID_PLANS = "none"
RAZORPAY_KEY_ID = "private-site"

[[kv_namespaces]]
binding = "PRACTICE_KV"
id = "${kv}"
`);
console.log('Ready in .private/. Deploy from inside that folder.');
