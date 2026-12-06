/**
 * Headless browser smoke check for the exported Expo Web build.
 *
 * - Serves dist/ with SPA fallback on :8090
 * - Launches headless Edge with a CDP port
 * - Signs in through the API, injects the session token, then visits every
 *   primary screen at desktop (1280x800) and mobile (390x844) sizes.
 * - Reports horizontal overflow, console errors, and saves screenshots.
 *
 * Usage: node scripts/browser_check.mjs (backend must be on :8000)
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SHOTS = path.join(ROOT, 'scripts', 'screenshots');
const WEB_PORT = 8090;
const CDP_PORT = 9223;
const API = 'http://127.0.0.1:8000/api/v1';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const TOKEN_KEY = 'qualifil.web.token';

fs.mkdirSync(SHOTS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = path.join(DIST, urlPath);
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(DIST, 'index.html');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

await new Promise((resolve) => server.listen(WEB_PORT, resolve));
console.log(`static server on ${WEB_PORT}`);

const profileDir = path.join(process.env.TEMP || ROOT, 'qualifil-edge-profile');
const edge = spawn(
  EDGE,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${profileDir}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function waitForCdp() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('CDP endpoint never became ready');
}
await waitForCdp();

const targetRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?url=about:blank`, { method: 'PUT' });
const target = await targetRes.json();

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let msgId = 0;
const pending = new Map();
const consoleErrors = [];

ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(`${msg.error.message}`));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(msg.params?.exceptionDetails?.exception?.description || 'Uncaught exception');
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
    const text = (msg.params.args || [])
      .map((a) => a.value ?? a.description ?? '')
      .join(' ')
      .trim();
    if (text) consoleErrors.push(text);
  }
});

function send(method, params = {}) {
  const id = (msgId += 1);
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || 'evaluate failed');
  }
  return result.result?.value;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function apiLogin(email) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'qualifil123' }),
  });
  if (!res.ok) throw new Error(`login failed for ${email}: ${res.status}`);
  return res.json();
}

async function apiGet(pathname, token) {
  const res = await fetch(API + pathname, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`GET ${pathname} -> ${res.status}`);
  return res.json();
}

const STUB_PAGES = ['/login', '/signup'];

async function goto(url, { width, height }) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
  await send('Page.navigate', { url });
  for (let i = 0; i < 40; i += 1) {
    await sleep(150);
    try {
      if ((await evaluate('document.readyState')) === 'complete') break;
    } catch {}
  }
  await sleep(1400);
}

async function metrics() {
  return evaluate(`(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      innerWidth: window.innerWidth,
      scrollHeight: doc.scrollHeight,
      title: (document.body.innerText || '').split('\\n').slice(0, 4).join(' | ').slice(0, 160),
    };
  })()`);
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(data, 'base64'));
}

await send('Page.enable');
await send('Runtime.enable');

const results = [];
async function check(label, pathname, viewport, { screenshot = false } = {}) {
  consoleErrors.length = 0;
  await goto(`http://localhost:${WEB_PORT}${pathname}`, viewport);
  await sleep(600);
  const m = await metrics();
  const overflow = m.scrollWidth > m.innerWidth + 1;
  results.push({ label, viewport: `${viewport.width}x${viewport.height}`, ...m, overflow, errors: [...consoleErrors] });
  if (screenshot) await shot(`${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${viewport.width}`);
  console.log(
    `${overflow ? 'OVERFLOW ' : 'ok       '} ${label.padEnd(34)} ${viewport.width}x${viewport.height} ` +
      `scroll=${m.scrollWidth} inner=${m.innerWidth}${consoleErrors.length ? ` errors=${consoleErrors.length}` : ''}`,
  );
}

const accounts = {
  ADMIN: await apiLogin('admin@qualifil.gov.ph'),
  BARANGAY: await apiLogin('brgy.hawaiian@qualifil.gov.ph'),
  LGU: await apiLogin('lgu.cswdo@qualifil.gov.ph'),
};

// Capture ids for detail screens.
const brgyResidents = await apiGet('/residents', accounts.BARANGAY.token);
const brgyApps = await apiGet('/applications', accounts.BARANGAY.token);
const lguApps = await apiGet('/applications', accounts.LGU.token);
const lguPrograms = await apiGet('/programs', accounts.LGU.token);
const residentId = (brgyResidents.residents || [])[0]?.id;
const brgyAppId = (brgyApps.applications || [])[0]?.id;
const lguAppId = (lguApps.applications || [])[0]?.id;
const programId = (lguPrograms.programs || [])[0]?.id;

const PAGES = {
  ADMIN: [
    ['/admin/dashboard', 'admin-dashboard'],
    ['/admin/personnel', 'admin-personnel'],
    ['/admin/settings', 'admin-settings'],
  ],
  BARANGAY: [
    ['/brgy/dashboard', 'brgy-dashboard'],
    ['/brgy/residents', 'brgy-residents'],
    ...(residentId ? [[`/brgy/residents/${residentId}`, 'brgy-resident-detail']] : []),
    ['/brgy/applications', 'brgy-applications'],
    ...(brgyAppId ? [[`/brgy/applications/${brgyAppId}`, 'brgy-application-review']] : []),
    ['/brgy/assist', 'brgy-assist'],
  ],
  LGU: [
    ['/lgu/dashboard', 'lgu-dashboard'],
    ['/lgu/programs', 'lgu-programs'],
    ...(programId ? [[`/lgu/programs/${programId}/edit`, 'lgu-program-editor']] : []),
    ['/lgu/applicants', 'lgu-applicants'],
    ...(lguAppId ? [[`/lgu/applicants/${lguAppId}`, 'lgu-applicant-eval']] : []),
    ['/lgu/distributions', 'lgu-distributions'],
    ['/lgu/audit', 'lgu-audit'],
  ],
};

const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 390, height: 844 };

// Public screens.
await goto(`http://localhost:${WEB_PORT}/login`, DESKTOP);
await evaluate(`localStorage.removeItem(${JSON.stringify(TOKEN_KEY)})`);
for (const p of STUB_PAGES) {
  await check(p, p, DESKTOP, { screenshot: true });
  await check(p, p, MOBILE, { screenshot: true });
}

for (const [role, pages] of Object.entries(PAGES)) {
  await goto(`http://localhost:${WEB_PORT}/login`, DESKTOP);
  await evaluate(`localStorage.setItem(${JSON.stringify(TOKEN_KEY)}, ${JSON.stringify(accounts[role].token)})`);
  for (const [pathname, label] of pages) {
    await check(`${role.toLowerCase()}-${label}`, pathname, DESKTOP, { screenshot: true });
    await check(`${role.toLowerCase()}-${label}`, pathname, MOBILE, { screenshot: true });
  }
}

const overflowed = results.filter((r) => r.overflow || r.errors.length);
fs.writeFileSync(path.join(SHOTS, 'report.json'), JSON.stringify(results, null, 2));
console.log(`\n${results.length} route/viewport checks, ${overflowed.length} with problems`);
for (const r of overflowed) {
  console.log(`- ${r.label} @ ${r.viewport}: overflow=${r.overflow} scroll=${r.scrollWidth} inner=${r.innerWidth}`);
  for (const e of r.errors.slice(0, 3)) console.log(`    ${e.split('\n')[0]}`);
}

ws.close();
edge.kill();
server.close();
process.exit(overflowed.length ? 1 : 0);
