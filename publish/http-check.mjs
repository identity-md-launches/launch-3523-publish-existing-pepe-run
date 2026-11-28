// HTTP delivery check for the PEPE RUN static export. Usage:
//   node publish/http-check.mjs <dist dir | https base url> [out.json]
// With a directory it serves the export through tools/static-server.mjs inside this process.
// With a URL it checks the live host. Both modes compare every SHA256SUMS entry with the
// committed dist/ bytes, and check entries, TLS, CSP, MIME, byte ranges and genuine 404s.
import { createServer } from 'node:http';
import https from 'node:https';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, extname, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const localDist = resolve(here, '..', 'dist');
const [target, outFile] = process.argv.slice(2);
if (!target) { console.error('usage: node publish/http-check.mjs <dist dir | https url> [out.json]'); process.exit(2); }

const EXPECTED_MANIFEST = 'f30483fd0b9bfea8c13695f71b351200766b8cb1be7f1987438dfbbf2b6e531a';
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const sha = (b) => createHash('sha256').update(b).digest('hex');

let server, base;
if (/^https?:\/\//.test(target)) base = new URL(target.endsWith('/') ? target : target + '/');
else {
  const { createStaticHandler } = await import(resolve(here, '..', 'tools', 'static-server.mjs'));
  const handler = await createStaticHandler(resolve(target));
  // tools/static-server.mjs serves only the 71 graph outputs; the host contract (docs/operations/publication.md
  // step 4) also serves the manifest itself as text/plain, so the local stand-in adds exactly that route.
  const manifestBytes = await readFile(join(resolve(target), 'SHA256SUMS'));
  server = createServer((req, res) => {
    if (req.url.split('?')[0] !== '/SHA256SUMS') return handler(req, res);
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': manifestBytes.length, 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' });
    res.end(req.method === 'HEAD' ? undefined : manifestBytes);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = new URL(`http://127.0.0.1:${server.address().port}/`);
}

function request(path, { method = 'GET', headers = {} } = {}) {
  const url = new URL(path.replace(/^\//, ''), base);
  const lib = url.protocol === 'https:' ? https : http;
  return new Promise((ok, fail) => {
    const req = lib.request(url, { method, headers, timeout: 30000 }, (res) => {
      const s = res.socket;
      const cert = url.protocol === 'https:' && s?.getPeerCertificate ? s.getPeerCertificate() : null;
      const tls = cert ? { authorized: s.authorized, authorizationError: s.authorizationError ?? null, protocol: s.getProtocol?.() ?? null,
        subject: cert.subject?.CN ?? null, subjectaltname: cert.subjectaltname ?? null, issuer: cert.issuer?.O ?? cert.issuer?.CN ?? null,
        validFrom: cert.valid_from ?? null, validTo: cert.valid_to ?? null, alpn: s.alpnProtocol ?? null } : null;
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks), tls });
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', fail);
    req.end();
  });
}

const checks = [];
const ok = (name, passed, detail) => { checks.push({ name, passed: !!passed, detail }); };
const result = { target: base.href, checkedAtUtc: new Date().toISOString(), checks };
try {
  // entries
  for (const entry of ['/', '/web/']) {
    const r = await request(entry);
    const local = await readFile(join(localDist, entry === '/' ? 'index.html' : 'web/index.html'));
    const csp = r.headers['content-security-policy'] ?? '';
    ok(`entry ${entry}: HTTP 200 text/html, bytes equal dist`, r.status === 200 && /^text\/html/.test(r.headers['content-type'] ?? '') && r.body.equals(local),
      { status: r.status, contentType: r.headers['content-type'], sha256: sha(r.body), expected: sha(local), tls: r.tls });
    ok(`entry ${entry}: CSP header self-only (no unsafe-*, no wildcard hosts) with frame-ancestors 'none'`, /default-src '(?:self|none)'/.test(csp) && /script-src 'self'(?:;|$)/.test(csp) && /frame-ancestors 'none'/.test(csp) && !/unsafe-|https:|\*/.test(csp),
      { csp, metaCspInBody: /http-equiv="Content-Security-Policy"/.test(r.body.toString()) });
    const html = r.body.toString();
    const abs = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => /^(?:\/|https?:)/.test(u) && !u.startsWith('#'));
    ok(`entry ${entry}: asset URLs are relative`, abs.length === 0, abs);
    ok(`entry ${entry}: paid API and swap policy empty`, /name="peperun-api" content=""/.test(html) && /name="peperun-swap-policy" content=""/.test(html));
  }
  // manifest + every file
  const m = await request('/SHA256SUMS');
  const digest = sha(m.body);
  ok('manifest: SHA256SUMS digest matches the pinned value', m.status === 200 && digest === EXPECTED_MANIFEST, { status: m.status, digest, contentType: m.headers['content-type'] });
  const lines = m.status === 200 ? m.body.toString().trimEnd().split('\n') : (await readFile(join(localDist, 'SHA256SUMS'), 'utf8')).trimEnd().split('\n');
  const mismatches = [], mime = [];
  for (const line of lines) {
    const [hash, file] = line.split(/\s+\*?/);
    const r = await request('/' + file);
    const local = await readFile(join(localDist, file));
    if (r.status !== 200 || sha(r.body) !== hash || sha(local) !== hash) mismatches.push({ file, status: r.status, got: sha(r.body) });
    const want = MIME[extname(file)];
    if (want && !(r.headers['content-type'] ?? '').startsWith(want)) mime.push({ file, contentType: r.headers['content-type'] });
  }
  ok(`files: all ${lines.length} manifest entries served with identical bytes`, lines.length === 71 && mismatches.length === 0, { count: lines.length, mismatches });
  ok('files: module, style, JSON, image and audio MIME types', mime.length === 0, mime);
  // ranges
  for (const file of ['media/music/run.ogg', 'media/sfx/cues.wav']) {
    const local = await readFile(join(localDist, file));
    const head = await request('/' + file, { method: 'HEAD' });
    const part = await request('/' + file, { headers: { Range: 'bytes=100-199' } });
    const oob = await request('/' + file, { headers: { Range: `bytes=${local.length + 10}-` } });
    ok(`range ${file}: HEAD advertises bytes, 206 slice exact, 416 out of bounds`,
      head.status === 200 && head.headers['accept-ranges'] === 'bytes' && part.status === 206 &&
      part.headers['content-range'] === `bytes 100-199/${local.length}` && part.body.equals(local.subarray(100, 200)) && oob.status === 416,
      { head: head.status, acceptRanges: head.headers['accept-ranges'], partial: part.status, contentRange: part.headers['content-range'], outOfBounds: oob.status, oobContentRange: oob.headers['content-range'] });
  }
  // genuine 404s
  for (const path of ['/no-such-page', '/web/no-such.mjs', '/media/music/missing.ogg', '/play/']) {
    const r = await request(path);
    ok(`404 ${path}: not found and not the app HTML`, r.status === 404 && !/peperunPractice|id="stage"/.test(r.body.toString()), { status: r.status, contentType: r.headers['content-type'] });
  }
} catch (error) {
  ok('request', false, String(error?.message ?? error));
} finally {
  server?.close();
}
result.passed = checks.filter((c) => c.passed).length;
result.failed = checks.filter((c) => !c.passed).length;
const text = JSON.stringify(result, null, 2);
if (outFile) await writeFile(outFile, text + '\n');
for (const c of checks) console.log(`${c.passed ? 'PASS' : 'FAIL'} ${c.name}`);
console.log(`${result.passed} passed, ${result.failed} failed at ${result.checkedAtUtc} against ${result.target}`);
process.exit(result.failed ? 1 : 0);
