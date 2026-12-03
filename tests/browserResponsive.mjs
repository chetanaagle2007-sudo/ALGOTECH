import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { portalFixture } from './browserPortalFixture.mjs';

const chrome = process.argv[2];
const portalMode = process.argv.includes('--portal');
assert.ok(chrome, 'Pass the absolute path to Chrome or Edge.');
const output = await mkdtemp(path.join(tmpdir(), 'algotech-browser-'));
const profile = path.join(output, 'profile');
await mkdir(profile);
const dist = portalMode ? path.join(output, 'fixture-build') : path.resolve('dist');
let shell;
let fixture;
const mime = { '.css': 'text/css', '.js': 'text/javascript', '.html': 'text/html', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (fixture && await fixture.handle(request, response, url)) return;
  if (url.pathname.startsWith('/api/')) return response.writeHead(503).end();
  const target = path.resolve(dist, '.' + url.pathname);
  if (target !== dist && !target.startsWith(dist + path.sep)) return response.writeHead(404).end();
  try {
    if (!path.extname(target)) return response.writeHead(200, { 'Content-Type': 'text/html' }).end(shell);
    const asset = await readFile(target);
    response.writeHead(200, { 'Content-Type': mime[path.extname(target)] ?? 'application/octet-stream' }).end(asset);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
if (portalMode) {
  fixture = portalFixture(base);
  try {
    execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dist], {
      stdio: 'pipe',
      env: { ...process.env, VITE_SUPABASE_URL: base, VITE_SUPABASE_ANON_KEY: 'synthetic-browser-fixture',
        VITE_SITE_URL: base, VITE_CONTACT_ENDPOINT: '/api/enquiries', VITE_QUOTE_ENDPOINT: '/api/enquiries' },
    });
  } catch (error) {
    server.close();
    throw new Error('Unable to build the isolated portal fixture.', { cause: error });
  }
}
shell = await readFile(path.join(dist, 'index.html'));
if (fixture) {
  shell = shell.toString().replace('<head>', `<head><script>${fixture.initialization}</script>`);
}
const browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
const pending = new Map();
let socket;
let id = 0;
function send(method, params = {}) {
  const sequence = ++id;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { pending.delete(sequence); reject(new Error(`${method} timed out`)); }, 10000);
    pending.set(sequence, (result) => {
      clearTimeout(timeout);
      if (result.error) reject(new Error(result.error.message));
      else resolve(result.result);
    });
    socket.send(JSON.stringify({ id: sequence, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (result.exceptionDetails) throw new Error('Browser expression failed');
  return result.result.value;
}
async function until(expression, description) {
  for (let attempt = 0; attempt < 65; attempt += 1) {
    try { if (await evaluate(expression)) return; } catch { /* Navigation can replace a context. */ }
    await delay(55);
  }
  throw new Error(description);
}
const visibleButton = (text) => `[...document.querySelectorAll('button')].find(button => button.textContent.trim() === ${JSON.stringify(text)} && button.getClientRects().length)`;
async function clickButton(label) {
  await until(`Boolean(${visibleButton(label)} && !${visibleButton(label)}.disabled)`, `Missing or disabled button: ${label}`);
  await evaluate(`${visibleButton(label)}.click(); true`);
}
function setField(selector, value) {
  return `(() => {
    const field = document.querySelector(${JSON.stringify(selector)});
    if (!field) return false;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, ${JSON.stringify(value)});
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`;
}
try {
  let port;
  for (let tries = 0; tries < 100 && !port; tries += 1) {
    try { port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]; }
    catch { await delay(100); }
  }
  assert.ok(port, 'Browser did not open a local DevTools port.');
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((reply) => reply.json());
  socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    const callback = pending.get(message.id);
    if (callback) { pending.delete(message.id); callback(message); }
  });
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*', 'http://*.supabase.co/*', 'wss://*', 'ws://*'] });
  if (fixture) {
    await send('Fetch.enable');
    socket.addEventListener('message', ({ data }) => {
      const event = JSON.parse(data);
      if (event.method !== 'Fetch.requestPaused') return;
      const { request, requestId } = event.params;
      const permitted = request.url.startsWith(`${base}/`);
      void send(permitted ? 'Fetch.continueRequest' : 'Fetch.failRequest',
        permitted ? { requestId } : { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    });
  }
  const routes = fixture ? ['/client/dashboard', '/client/profile', '/client/messages', '/client/proposals', '/client/projects',
    '/client/invoices', '/client/notifications', '/client/trust', '/admin', '/admin/dashboard', '/admin/clients', '/admin/enquiries',
    '/admin/messages', '/admin/proposals', '/admin/projects', '/admin/invoices', '/admin/payments', '/admin/settings',
    '/admin/notifications'] : ['/', '/about', '/services', '/projects', '/technology', '/contact', '/quote',
    '/privacy-policy', '/terms', '/page-not-found', '/client/login', '/client/register',
    '/client/forgot-password', '/client/reset-password', '/admin/login'];
  const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];
  const findings = [];
  let keyboardNavigation = false;
  for (const width of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 950, deviceScaleFactor: 1, mobile: false });
    for (const route of routes) {
      await send('Page.navigate', { url: base + route });
      let state;
      for (let tries = 0; tries < (fixture ? 70 : 35); tries += 1) {
        state = await evaluate(`(() => {
          if (location.pathname !== ${JSON.stringify(route)} || !document.querySelector('h1')) return null;
          if (${Boolean(fixture)} && !document.querySelector('#portal-content')) return null;
          if (${Boolean(fixture)} && /Loading (work plan|project|proposal|invoice|payment|notification|enquir|client)|Verifying secure session/i.test(document.querySelector('#portal-content')?.innerText || '')) return null;
          const overflow = [...document.querySelectorAll('main *, header *')].filter((el) => {
            const box = el.getBoundingClientRect();
            if (!box.width || box.right <= innerWidth + 2 || el.closest('.table-scroll')) return false;
            return ['A','BUTTON','INPUT','SELECT','TEXTAREA','H1','H2'].includes(el.tagName) &&
              !el.closest('[aria-hidden="true"]');
          }).slice(0, 4).map((el) => el.tagName + ' ' + el.textContent.trim().slice(0, 40));
          return { width: innerWidth, scroll: document.documentElement.scrollWidth, overflow };
        })()`).catch(() => null);
        if (state) break;
        await delay(45);
      }
      if (!state || state.width !== width || state.scroll > width + 2 || state.overflow.length) findings.push({ route, width, state });
      if (fixture && !state && route === routes[0] && width === widths[0]) {
        throw new Error(`Synthetic session failed to render: ${await evaluate('document.body.innerText.slice(0, 220)')}`);
      }
      if (route === '/' && [320, 1440].includes(width)) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(path.join(output, `home-${width}.png`), Buffer.from(shot.data, 'base64'));
      }
      if (route === '/' && width === 320 && state) {
        assert.equal(await evaluate("document.querySelector('[aria-controls=mobile-navigation-drawer]').click(); true"), true);
        await delay(100);
        assert.equal(await evaluate("Boolean(document.getElementById('mobile-navigation-drawer'))"), true);
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        await delay(100);
        keyboardNavigation = await evaluate(`!document.getElementById('mobile-navigation-drawer') &&
          document.activeElement?.getAttribute('aria-controls') === 'mobile-navigation-drawer'`);
        if (!keyboardNavigation) findings.push({ route, width, issue: 'Escape did not restore navigation focus' });
      }
      if (fixture && ['/client/projects', '/admin/dashboard', '/admin/payments'].includes(route) && [320, 768, 1440].includes(width) && state) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(path.join(output, `${route.slice(1).replace('/', '-')}-${width}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
  }
  const interactions = [];
  if (fixture) {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 950, deviceScaleFactor: 1, mobile: false });
    async function visit(route) {
      await send('Page.navigate', { url: base + route });
      await until(`location.pathname === ${JSON.stringify(route)} && Boolean(document.querySelector('#portal-content'))`, `Portal did not render: ${route}`);
    }
    await visit('/client/projects');
    await evaluate("document.querySelector('[aria-controls=portal-drawer]').focus(); document.querySelector('[aria-controls=portal-drawer]').click(); true");
    await until("document.querySelector('#portal-drawer').open", 'Portal drawer did not open');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await until("!document.querySelector('#portal-drawer').open && document.activeElement?.getAttribute('aria-controls') === 'portal-drawer'", 'Portal drawer did not return focus');
    keyboardNavigation = true;
    interactions.push('Portal drawer opens and restores keyboard focus');
    await clickButton('Version history');
    await until(`Boolean(${visibleButton('Download version 1')})`, 'Historic document action missing');
    interactions.push('Historical document actions load');
    await visit('/client/proposals');
    await clickButton('Accept v1');
    await until("document.body.innerText.includes('Your version-verified response has been recorded.')", 'Proposal acceptance did not report the outcome');
    assert.ok(fixture.requested.some(({ route, body }) => route.endsWith('/accept') && body?.version === 1));
    interactions.push('Proposal acceptance sends the displayed version to the mock API');
    await visit('/client/invoices');
    await until("document.body.innerText.includes('FIXTURE-INV-2026')", 'Invoice did not render');
    const invoiceTableRegion = "[...document.querySelectorAll('[role=region]')].find(el => el.getAttribute('aria-label') === 'Client invoices and actions')";
    await until(`Boolean(${invoiceTableRegion})`, 'Invoice scroll area is not labeled');
    await evaluate(`${invoiceTableRegion}.focus(); true`);
    assert.ok(await evaluate("document.activeElement?.getAttribute('aria-label') === 'Client invoices and actions'"));
    interactions.push('Invoice table renders and can receive keyboard focus');
    await visit('/client/messages');
    await until("document.body.innerText.includes('Synthetic message for the browser layout test.')", 'Conversation history did not render');
    assert.equal(await evaluate(setField('textarea', 'Synthetic reply from browser QA.')), true);
    await clickButton('Send Message');
    await until(`!document.querySelector('textarea')?.value`, 'Message composer did not clear after submit');
    assert.ok(fixture.requested.some(({ route, body }) => route === '/api/messages' && body?.body === 'Synthetic reply from browser QA.'));
    interactions.push('Message reaches mock API and clears composer');
    await visit('/admin/projects');
    await until("document.body.innerText.includes('New milestone')", 'Work plan did not render');
    await evaluate("[...document.querySelectorAll('summary')].find(el => el.textContent.trim() === 'New milestone').click(); true");
    await until("Boolean([...document.querySelectorAll('button')].find(el => el.textContent.trim() === 'Create milestone' && el.getClientRects().length))", 'Milestone form did not open');
    interactions.push('Milestone editor expands on mobile');
    await visit('/admin/payments');
    await until("Boolean(document.querySelector('input[name=orderId]'))", 'Payment recovery controls did not load');
    assert.equal(await evaluate(setField('input[name=orderId]', 'order_fixture123')), true);
    await clickButton('Reconcile test-mode order');
    await until("document.body.innerText.includes('Provider order reconciled.')", 'Recovery did not show mock confirmation');
    assert.ok(fixture.requested.some(({ route, body }) => route === '/api/admin/payments' && body?.orderId === 'order_fixture123'));
    interactions.push('Payment recovery submits the selected provider order to mock API');
    await visit('/admin/notifications');
    await clickButton('Mark All Read');
    for (let tries = 0; tries < 30 && !fixture.requested.some(({ route }) => route === '/api/notifications/all/read'); tries += 1) await delay(50);
    await until(`Boolean(${visibleButton('Mark All Read')}?.disabled)`, 'Notification read state did not update');
    assert.ok(fixture.requested.some(({ route }) => route === '/api/notifications/all/read'));
    interactions.push('Administrator notification read state updates');
    await visit('/client/trust');
    await until("Boolean(document.getElementById('nda-name'))", 'Verified confidentiality terms did not render');
    assert.equal(await evaluate(setField('#nda-name', 'Fixture Client')), true);
    await clickButton('Acknowledge Confidentiality Terms');
    await until("document.body.innerText.includes('acknowledgement recorded.')", 'NDA form did not show confirmation');
    assert.ok(fixture.requested.some(({ route, body }) => route === '/api/client/nda' && body?.signedByName === 'Fixture Client'));
    interactions.push('NDA acknowledgement submits the typed name to the mock API');
    fixture.state.fail = '/api/admin/overview';
    await visit('/admin/dashboard');
    await until("document.body.innerText.includes('Fixture service temporarily unavailable.')", 'Dashboard failure state did not render');
    interactions.push('Dashboard renders an API failure');
    await send('Page.navigate', { url: base + '/admin/dashboard?fixtureRole=client' });
    await until("document.body.innerText.includes('Administrator Access Required')", 'The client fixture reached the admin shell');
    interactions.push('Client fixture cannot enter the administrator shell');
  } else {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 950, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: base + '/projects' });
    await until("location.pathname === '/projects' && Boolean(document.querySelector('main button[data-project-details]'))", 'Portfolio project launch button is missing');
    await evaluate("const trigger = document.querySelector('main button[data-project-details]'); trigger.focus(); trigger.click(); true");
    await until("Boolean(document.querySelector('dialog[aria-labelledby=project-modal-title][open]'))", 'Portfolio dialog did not open');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await until("!document.querySelector('dialog[aria-labelledby=project-modal-title][open]') && document.activeElement?.hasAttribute('data-project-details')", 'Portfolio dialog did not return focus');
    interactions.push('Portfolio dialog opens and returns keyboard focus on Escape');
  }
  await writeFile(path.join(output, 'findings.json'), JSON.stringify(findings, null, 2));
  console.log(JSON.stringify({ origin: base, output, routes: routes.length, widths, keyboardNavigation, findings, interactions, unknown: fixture?.unknown }));
  if (findings.length || fixture?.unknown.length) process.exitCode = 1;
} finally {
  socket?.close();
  browser.kill();
  server.close();
}
