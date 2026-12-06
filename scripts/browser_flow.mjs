/**
 * End-to-end browser flow: /signup form -> admin approval in the UI.
 * Runs against the static build on :8090 and the API on :8000.
 * Reset the demo DB afterwards (`python -c "import seed; seed.seed(force=True)"`).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const WEB_PORT = 8090;
const CDP_PORT = 9224;
const API = 'http://127.0.0.1:8000/api/v1';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const TOKEN_KEY = 'qualifil.web.token';
const TEST_EMAIL = 'ui.flow.test@qualifil.gov.ph';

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
await new Promise((r) => server.listen(WEB_PORT, r));

const profile = path.join(process.env.TEMP || ROOT, 'qualifil-edge-flow');
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

for (let i = 0; i < 60; i += 1) {
  try {
    if ((await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 500));
}
const target = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?url=about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
});
const send = (method, params = {}) => {
  const next = (id += 1);
  ws.send(JSON.stringify({ id: next, method, params }));
  return new Promise((resolve, reject) => pending.set(next, { resolve, reject }));
};
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'evaluate failed');
  return r.result?.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function goto(pathname) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://localhost:${WEB_PORT}${pathname}` });
  await sleep(1800);
}

async function fill(placeholder, value) {
  return evaluate(`(() => {
    const el = document.querySelector('input[placeholder=${JSON.stringify(placeholder)}]');
    if (!el) return false;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
}

async function clickText(text) {
  return evaluate(`(() => {
    const all = [...document.querySelectorAll('div[role="button"], [role="button"], div')];
    const matches = all.filter((n) => (n.textContent || '').trim() === ${JSON.stringify(text)});
    const el = matches[matches.length - 1];
    if (!el) return false;
    el.click();
    return true;
  })()`);
}

let failed = 0;
function check(label, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  if (!ok) failed += 1;
}

await send('Page.enable');
await send('Runtime.enable');

// Start from a signed-out state: the browser profile persists between runs.
await goto('/login');
await evaluate(`localStorage.removeItem(${JSON.stringify(TOKEN_KEY)})`);

// 1. Fill and submit the sign-up form.
await goto('/signup');
await sleep(500);
check('signup form loaded', await evaluate(`document.body.innerText.includes('Request staff access')`));
check('fill full name', await fill('Juan P. Dela Cruz', 'UI Flow Applicant'));
check('fill email', await fill('name@qualifil.gov.ph', TEST_EMAIL));
check('select LGU role', await clickText('LGU personnel'));
await sleep(300);
check('role selected', await evaluate(`document.body.innerText.includes('CSWDO Silay • City Social Welfare Office')`));
check('fill position', await fill('Social Welfare Officer I', 'Social Welfare Assistant'));
check('fill password', await fill('At least 8 characters', 'password123'));
check('fill password confirmation', await fill('Re-type your password', 'password123'));
await sleep(300);
const submitted = await evaluate(`(() => {
  const el = [...document.querySelectorAll('[role="button"], div')].find((n) => (n.textContent || '').trim() === 'Submit access request');
  if (!el) return false;
  el.click();
  return true;
})()`);
check('submit button clicked', submitted);
await sleep(2200);
check('success screen shown', await evaluate(`document.body.innerText.includes('Waiting for administrator approval')`));
check('request role is LGU', await evaluate(`document.body.innerText.includes('CSWDO Silay')`));

// 2. Approve the request from the admin console UI.
const login = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@qualifil.gov.ph', password: 'qualifil123' }),
}).then((r) => r.json());
await goto('/login');
await evaluate(`localStorage.setItem(${JSON.stringify(TOKEN_KEY)}, ${JSON.stringify(login.token)})`);
await goto('/admin/personnel');
await sleep(1200);
check('request appears in admin queue', await evaluate(`document.body.innerText.includes(${JSON.stringify(TEST_EMAIL)})`));
const approved = await evaluate(`(() => {
  const email = ${JSON.stringify(TEST_EMAIL)};
  const cards = [...document.querySelectorAll('div')]
    .filter((n) => (n.textContent || '').includes(email) && (n.textContent || '').includes('Approve'))
    .sort((a, b) => a.textContent.length - b.textContent.length);
  if (!cards.length) return false;
  const button = [...cards[0].querySelectorAll('[role="button"], div')].find((n) => (n.textContent || '').trim() === 'Approve');
  if (!button) return false;
  button.click();
  return true;
})()`);
check('approve button clicked', approved);
await sleep(600);
check('confirmation dialog shown', await evaluate(`document.body.innerText.includes('Approve this access request?')`));
const confirmed = await evaluate(`(() => {
  const el = [...document.querySelectorAll('[role="button"], div')].find((n) => (n.textContent || '').trim() === 'Approve account');
  if (!el) return false;
  el.click();
  return true;
})()`);
check('confirm clicked', confirmed);
await sleep(2200);
check('approval toast shown', await evaluate(`document.body.innerText.includes('can now sign in')`));

// 3. The approved account can now sign in through the API.
const approvedLogin = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: TEST_EMAIL, password: 'password123' }),
});
const approvedBody = await approvedLogin.json();
check('approved account signs in', approvedLogin.ok && approvedBody.user?.role === 'LGU');
check('approved account scoped to CSWDO Silay', approvedBody.user?.lgu_id === 'lgu-cswdo-silay');

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
ws.close();
edge.kill();
server.close();

// Clean up the test request/account so the demo DB stays pristine.
process.exit(failed ? 1 : 0);
