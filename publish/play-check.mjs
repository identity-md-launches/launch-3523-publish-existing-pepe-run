// Browser play check of the built export (served unchanged). Usage:
//   node test/scratch/play-check.mjs <playwright index.mjs> <dist dir | https url> <out dir>
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const [pwPath, target, out] = process.argv.slice(2);
const { chromium } = await import(pathToFileURL(pwPath).href);
await mkdir(out, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json', '': 'text/plain' };
let server, base;
if (/^https?:/.test(target)) base = target.endsWith('/') ? target : target + '/';
else {
  const root = resolve(target);
  server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = resolve(root, '.' + p);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end('not found'); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
}

const INIT = () => {
  window.__wallet = [];
  const provider = { isMetaMask: true, request: async (a) => { window.__wallet.push(a?.method); throw new Error('stub'); }, on() {}, removeListener() {} };
  Object.defineProperty(window, 'ethereum', { value: provider, configurable: true });
  window.addEventListener('eip6963:requestProvider', () => {
    window.__wallet.push('eip6963:requestProvider');
    window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: Object.freeze({ info: { uuid: '00000000-0000-4000-8000-000000000000', name: 'Probe', icon: 'data:image/png;base64,', rdns: 'test.probe' }, provider }) }));
  });
  window.__ctx = []; window.__media = []; window.__cues = 0;
  const AC = window.AudioContext;
  window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__ctx.push(this); } };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { window.__media.push(this); return play.apply(this, a); };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { window.__cues++; return start.apply(this, a); };
};

const results = {};
const browser = await chromium.launch();
results.browser = `Chromium ${browser.version()} (Playwright headless shell)`;
const profiles = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
for (const [name, opts] of Object.entries(profiles)) {
  const r = results[name] = { console: [], failed: [], foreign: [], checks: {} };
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') r.console.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', e => r.console.push('pageerror: ' + e.message));
  page.on('requestfailed', q => r.failed.push(`${q.url()} ${q.failure()?.errorText}`));
  page.on('response', s => { if (s.status() >= 400) r.failed.push(`${s.url()} HTTP ${s.status()}`); });
  page.on('request', q => { if (!q.url().startsWith(base) && !q.url().startsWith('data:')) r.foreign.push(q.url()); });
  const ok = (k, v, detail) => { r.checks[k] = { passed: !!v, detail }; };
  const sess = (f) => page.evaluate(f);

  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => globalThis.peperunPractice);
  await page.waitForTimeout(800);
  ok('load: no wallet request on load', (await sess(() => window.__wallet.filter(m => m !== 'eip6963:requestProvider'))).length === 0,
    await sess(() => window.__wallet));
  const fold = await page.evaluate(() => { const b = document.getElementById('primary').getBoundingClientRect(); const s = document.getElementById('stage').getBoundingClientRect();
    return { primaryBottom: Math.round(b.bottom), stageTop: Math.round(s.top), vh: innerHeight, overflowX: document.documentElement.scrollWidth - innerWidth }; });
  ok('layout: Play practice and stage on first screen', fold.primaryBottom <= fold.vh && fold.stageTop < fold.vh, fold);
  ok('layout: no horizontal overflow', fold.overflowX <= 0, fold.overflowX);
  await page.screenshot({ path: join(out, `${name}-ready.png`) });
  const closed = await page.evaluate(() => ({ api: document.querySelector('meta[name="peperun-api"]').content, swap: document.querySelector('meta[name="peperun-swap-policy"]').content,
    disabled: ['buy-entry', 'buy-royal', 'swap-quote', 'swap-exec'].map(id => [id, document.getElementById(id).disabled]),
    split: document.getElementById('disc-split').textContent }));
  ok('paid: closed (empty api/swap settings, purchase and swap buttons disabled)', closed.api === '' && closed.swap === '' && closed.disabled.every(([, d]) => d), closed);

  // sound: first press on the Sound control
  await page.click('#sound');
  await page.waitForTimeout(1500);
  const snd = await sess(() => ({ label: document.getElementById('sound').textContent, ctx: window.__ctx.map(c => c.state),
    media: window.__media.map(m => ({ src: m.currentSrc.split('/').pop(), paused: m.paused, t: m.currentTime })) }));
  ok('sound: plays after first press (AudioContext running, music element playing)', snd.ctx.includes('running') && snd.media.some(m => !m.paused && m.t > 0), snd);

  // Play practice
  if (name === 'phone') await page.tap('#primary'); else await page.click('#primary');
  await page.waitForFunction(() => document.getElementById('stage').dataset.phase === 'running', null, { timeout: 8000 }).catch(() => {});
  ok('play: Play practice starts a run', await sess(() => document.getElementById('stage').dataset.phase === 'running'), await sess(() => document.getElementById('stage').dataset.phase));
  await page.waitForTimeout(500);
  const jumps0 = await sess(() => peperunPractice.session.run.jumps);
  const cues0 = await sess(() => window.__cues);
  let ducked = false;
  if (name === 'desktop') {
    await page.keyboard.press('Space');
    await page.waitForTimeout(900);
    await page.keyboard.down('ArrowDown');
    for (let i = 0; i < 20 && !ducked; i++) { await page.waitForTimeout(25); ducked = await sess(() => peperunPractice.session.run.ducking === true && document.getElementById('stage').dataset.ducking === 'true'); }
    await page.keyboard.up('ArrowDown');
  } else {
    await page.tap('#btn-jump');
    await page.waitForTimeout(900);
    const cdp = await ctx.newCDPSession(page);
    const b = await page.locator('#btn-duck').boundingBox();
    const pt = [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
    for (let i = 0; i < 20 && !ducked; i++) { await page.waitForTimeout(25); ducked = await sess(() => peperunPractice.session.run.ducking === true && document.getElementById('btn-duck').getAttribute('aria-pressed') === 'true'); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const jumps1 = await sess(() => peperunPractice.session.run?.jumps);
  ok(`input: jump answers ${name === 'desktop' ? 'Space key' : 'touch tap on JUMP'}`, jumps1 > jumps0, { jumps0, jumps1 });
  ok(`input: duck answers ${name === 'desktop' ? 'ArrowDown key' : 'touch hold on DUCK'}`, ducked);
  ok('sound: effect cues started during play', (await sess(() => window.__cues)) > cues0, { before: cues0, after: await sess(() => window.__cues) });
  await page.screenshot({ path: join(out, `${name}-running.png`) });

  // collision: stop pressing and let an obstacle end the run
  await page.waitForFunction(() => document.getElementById('stage').dataset.phase === 'dead', null, { timeout: 60000 }).catch(() => {});
  const over = await sess(() => ({ phase: document.getElementById('stage').dataset.phase, title: document.getElementById('ov-title').textContent,
    body: document.getElementById('ov-body').textContent, best: document.getElementById('hud-best').textContent, distance: document.getElementById('hud-distance').textContent,
    ranking: document.getElementById('ranking').children.length, stored: Object.keys(localStorage) }));
  ok('play: collision ends the run with a score', over.phase === 'dead' && /\d/.test(over.body + over.distance) && over.ranking > 0, over);
  await page.screenshot({ path: join(out, `${name}-dead.png`), fullPage: false });
  await page.screenshot({ path: join(out, `${name}-full.png`), fullPage: true });

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => globalThis.peperunPractice);
  await page.waitForTimeout(500);
  const after = await sess(() => ({ best: document.getElementById('hud-best').textContent, ranking: document.getElementById('ranking').children.length }));
  ok('storage: personal best survives reload', after.best === over.best && after.best !== '0 m' && after.ranking > 0, { before: over.best, after });
  ok('load: no wallet request after reload', (await sess(() => window.__wallet.filter(m => m !== 'eip6963:requestProvider'))).length === 0, await sess(() => window.__wallet));
  ok('network: no console error', r.console.filter(l => !l.startsWith('warning')).length === 0, r.console);
  ok('network: no failed request', r.failed.length === 0, r.failed);
  ok('network: only own-origin requests', r.foreign.length === 0, r.foreign);
  await ctx.close();
}
await browser.close();
server?.close();
await writeFile(join(out, 'play-check.json'), JSON.stringify(results, null, 1));
let fail = 0;
console.log(results.browser, 'at', base);
for (const n of Object.keys(profiles)) for (const [k, v] of Object.entries(results[n].checks)) { if (!v.passed) fail++; console.log(`${v.passed ? 'PASS' : 'FAIL'} [${n}] ${k}${v.passed ? '' : ' ' + JSON.stringify(v.detail)}`); }
for (const n of Object.keys(profiles)) if (results[n].console.length) console.log(n, 'console:', results[n].console);
process.exit(fail ? 1 : 0);
