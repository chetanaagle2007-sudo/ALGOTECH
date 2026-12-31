import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { portalFixture } from './browserPortalFixture.mjs';
import { SERVICES } from '../src/data/services.ts';

const chrome = process.argv[2];
const portalMode = process.argv.includes('--portal');
const visualEvidence = process.argv.includes('--visual');
const benchmark = process.argv.includes('--benchmark');
const baselineDist = process.argv.find((arg) => arg.startsWith('--dist='))?.slice('--dist='.length);
assert.ok(chrome, 'Pass the absolute path to Chrome or Edge.');
const output = await mkdtemp(path.join(tmpdir(), 'algotech-browser-'));
const profile = path.join(output, 'profile');
await mkdir(profile);
const dist = portalMode ? path.join(output, 'fixture-build') : path.resolve(baselineDist ?? 'dist');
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
    if (portalMode && !path.extname(target)) return response.writeHead(200, { 'Content-Type': 'text/html' }).end(shell);
    const file = target === dist ? path.join(dist, 'index.html') : path.extname(target) ? target : target + '.html';
    const asset = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }).end(asset);
  } catch {
    if (!portalMode && !path.extname(target)) {
      const missing = await readFile(path.join(dist, '404.html'));
      return response.writeHead(404, { 'Content-Type': 'text/html' }).end(missing);
    }
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
if (portalMode) {
  fixture = portalFixture(base);
  try {
    execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'test', '--outDir', dist], {
      stdio: 'pipe',
      env: { ...process.env, VITE_SUPABASE_URL: base, VITE_SUPABASE_ANON_KEY: 'sb_publishable_synthetic_fixture',
        VITE_SITE_URL: base, VITE_CONTACT_ENDPOINT: '/api/enquiries', VITE_QUOTE_ENDPOINT: '/api/enquiries' },
    });
  } catch (error) {
    server.close();
    throw new Error('Unable to build the isolated portal fixture.', { cause: error });
  }
}
shell = await readFile(path.join(dist, 'index.html'));
if (!portalMode) {
  for (const route of ['/about', '/workspace', '/client/reset-password']) {
    assert.equal((await fetch(base + route)).status, 200, route);
  }
  assert.equal((await fetch(base + '/route-that-does-not-exist')).status, 404);
}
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
    '/admin/notifications'] : ['/', '/about', '/services', '/solutions', '/projects', '/technology', '/support', '/contact', '/quote',
    '/privacy-policy', '/terms', '/refund-policy', '/delivery-policy', '/page-not-found', '/client/login', '/client/register',
    '/client/forgot-password', '/client/reset-password', '/admin/login',
    '/products', '/products/ai-business-management-software', '/products/notsopedia', '/partners',
    '/industries', '/industries/education-and-training', '/insights', '/insights/ai-automate-business-operations',
    ...SERVICES.map(({ slug }) => `/services/${slug}`)];
  const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];
  const findings = [];
  const timings = [];
  let keyboardNavigation = false;
  for (const width of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 950, deviceScaleFactor: 1, mobile: false });
    for (const route of routes) {
      await send('Page.navigate', { url: base + route });
      let state;
      for (let tries = 0; tries < (fixture ? 70 : 35); tries += 1) {
        state = await evaluate(`(() => {
          if (location.pathname !== ${JSON.stringify(route)} || !document.querySelector('h1') ||
              document.querySelector('[data-static-page]')) return null;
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
      if (['/', '/services/website-development', '/quote'].includes(route) && [320, 1440].includes(width)) {
        const timing = await evaluate(`(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          return nav && { responseStartMs: Math.round(nav.responseStart), domInteractiveMs: Math.round(nav.domInteractive),
            firstContentfulPaintMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0) };
        })()`);
        timings.push({ route, width, ...timing });
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        const label = route === '/' ? 'home' : route.slice(1).replaceAll('/', '-');
        await writeFile(path.join(output, `${label}-${width}.png`), Buffer.from(shot.data, 'base64'));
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
      if (fixture && ['/client/projects', '/admin/dashboard', '/admin/payments', '/admin/enquiries'].includes(route) && [320, 768, 1440].includes(width) && state) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(path.join(output, `${route.slice(1).replace('/', '-')}-${width}.png`), Buffer.from(shot.data, 'base64'));
      }
      if (visualEvidence && state && [320, 768, 1440].includes(width)) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        const slug = route === '/' ? 'home' : route.slice(1).replaceAll('/', '-');
        await writeFile(path.join(output, `visual-${slug}-${width}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
  }
  const interactions = [];
  if (visualEvidence && !baselineDist) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const reviewRoute = fixture ? '/client/dashboard' : '/contact';
    await send('Emulation.setDeviceMetricsOverride', { width: 640, height: 950, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: base + reviewRoute });
    await until(`location.pathname === ${JSON.stringify(reviewRoute)} && Boolean(document.querySelector('main h1, #portal-content')) && !document.querySelector('[data-static-page]')`, 'Accessibility review route did not load');
    const tree = await send('Accessibility.getFullAXTree');
    assert.ok(tree.nodes.some(({ role, ignored }) => !ignored && role?.value === 'main'), 'Main landmark missing from the accessibility tree');
    assert.ok(tree.nodes.some(({ role, name, ignored }) => !ignored && role?.value === 'heading' && name?.value), 'No named heading exposed to assistive technology');
    interactions.push('Chrome accessibility tree exposes a main landmark and a named heading');
    const reducedMotion = await evaluate(`(() => {
      const probe = document.createElement('span');
      probe.style.transitionDuration = '1s';
      document.body.append(probe);
      const valid = matchMedia('(prefers-reduced-motion: reduce)').matches &&
        parseFloat(getComputedStyle(probe).transitionDuration) < 0.01;
      probe.remove();
      return valid;
    })()`);
    assert.equal(reducedMotion, true, 'Reduced-motion style did not shorten transitions');
    interactions.push('Reduced-motion media preference shortens CSS transitions');
    await send('Emulation.setEmulatedMedia', { features: [] });
    const zoomOverflow = await evaluate(`(() => {
      document.body.style.zoom = '2';
      const controls = [...document.querySelectorAll('main button, main input, main select, main textarea, main h1')];
      const offscreen = controls.filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width && rect.right > innerWidth + 2 && !el.closest('.table-scroll');
      }).map(el => el.getAttribute('aria-label') || el.id || el.textContent.trim());
      document.body.style.removeProperty('zoom');
      return offscreen;
    })()`);
    assert.deepEqual(zoomOverflow, [], 'Representative content overflows at 200% CSS zoom');
    interactions.push('Representative page controls reflow at 200% CSS zoom with a 640px viewport');
    if (!fixture) {
      assert.equal(await evaluate("Boolean(document.querySelector('label[for=contact-email]'))"), true);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await until("document.activeElement?.getAttribute('href') === '#main-content'", 'Skip link should receive first keyboard focus');
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
      await until("document.activeElement?.id === 'main-content'", 'Skip link did not focus main content');
      interactions.push('Contact fields have visible labels and the keyboard skip link focuses main content');
    }
  }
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
    await until("Boolean(document.querySelector('#portal-content a[href=\"/refund-policy\"]'))", 'Invoice policy link is missing');
    await until("document.body.innerText.includes('FIXTURE-INV-2026')", 'Invoice did not render');
    await until("Boolean(document.querySelector('ul[aria-label=\"Client invoices\"] button[aria-label^=\"Download PDF\"]')?.getClientRects().length)", 'Mobile invoice PDF action is not visible');
    await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 950, deviceScaleFactor: 1, mobile: false });
    const invoiceTableRegion = "[...document.querySelectorAll('[role=region]')].find(el => el.getAttribute('aria-label') === 'Client invoices and actions')";
    await until(`Boolean(${invoiceTableRegion}?.getClientRects().length)`, 'Desktop invoice scroll area is not labeled');
    await evaluate(`${invoiceTableRegion}.focus(); true`);
    assert.ok(await evaluate("document.activeElement?.getAttribute('aria-label') === 'Client invoices and actions'"));
    interactions.push('Invoice PDF action is visible on mobile and the desktop table accepts keyboard focus');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 950, deviceScaleFactor: 1, mobile: false });
    await visit('/client/profile');
    await until("Boolean(document.getElementById('prof-current-pw'))", 'Current password field is missing');
    assert.equal(await evaluate(setField('#prof-current-pw', 'fixture-current')), true);
    assert.equal(await evaluate(setField('#prof-new-pw', 'fixture-replacement')), true);
    await clickButton('Update Password');
    await until("document.body.innerText.includes('Password updated.')", 'Profile did not confirm the mocked password update');
    assert.equal(fixture.state.passwordUpdate, true);
    interactions.push('Profile verifies the current password through the mocked Auth request');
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
    await until("document.body.innerText.includes('Fixture recovery receipt')", 'Ledger did not refresh after a recovered reservation');
    interactions.push('Payment recovery submits the selected provider order to mock API');
    fixture.state.fail = '/api/admin/clients';
    await visit('/admin/clients');
    await until("document.body.innerText.includes('Fixture service temporarily unavailable.')", 'Client directory did not show its load failure');
    fixture.state.fail = null;
    await clickButton('Retry client directory');
    await until("Boolean(document.querySelector('ul[aria-label=\"Registered client accounts\"]')?.getClientRects().length)", 'Mobile client directory did not recover');
    interactions.push('Client directory recovers from load failure and exposes mobile client records');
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
    fixture.state.fail = '/api/admin/enquiries';
    await visit('/admin/enquiries');
    await until("document.body.innerText.includes('Fixture service temporarily unavailable.')", 'Enquiry load failure was presented as empty');
    fixture.state.fail = null;
    await clickButton('Retry loading enquiries');
    await clickButton('Next');
    await until("document.body.innerText.includes('Fixture second page') && document.body.innerText.includes('51–51 of 51')", 'Enquiry pagination did not show the second response');
    await clickButton('Previous');
    await until("document.body.innerText.includes('1–50 of 51')", 'Enquiry pagination did not return to page one');
    interactions.push('Enquiry queue distinguishes load failure, retries and uses server pagination');
    await clickButton('Show email delivery');
    await until("document.querySelector('#enquiry-delivery-panel')?.innerText.includes('Needs operator review')", 'Outbox review state did not render');
    await clickButton('Hide email delivery');
    interactions.push('Admin can inspect an ambiguous enquiry email without sending it');
    fixture.state.fail = '/api/admin/settings';
    await visit('/admin/settings');
    await until("document.body.innerText.includes('Billing settings are unavailable.')", 'Settings load failure was hidden');
    assert.ok(await evaluate("document.getElementById('set-biz').matches(':disabled')"));
    fixture.state.fail = null;
    await clickButton('Reload settings and audit');
    await until("!document.getElementById('set-biz').matches(':disabled') && document.body.innerText.includes('Pages outbound delivery') && document.body.innerText.includes('Paused')", 'Settings did not recover or display outbound status');
    interactions.push('Billing defaults cannot be submitted after a read failure and the outbound pause is visible');
    fixture.state.fail = '/api/projects';
    await visit('/client/dashboard');
    await until("document.body.innerText.includes('Some workspace summaries could not be loaded.')", 'Missing client dashboard error');
    fixture.state.fail = null;
    await clickButton('Retry summaries');
    await until("!document.body.innerText.includes('Some workspace summaries could not be loaded.')", 'Client dashboard did not recover on retry');
    interactions.push('Client dashboard retries failed summaries');
    await send('Page.navigate', { url: base + '/admin/dashboard?fixtureRole=client' });
    await until("document.body.innerText.includes('Administrator Access Required')", 'The client fixture reached the admin shell');
    interactions.push('Client fixture cannot enter the administrator shell');
  } else {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 950, deviceScaleFactor: 1, mobile: false });
    if (!baselineDist) {
      await send('Page.navigate', { url: base + '/refund-policy' });
      await until("location.pathname === '/refund-policy' && !document.querySelector('[data-static-page]') && Boolean(document.querySelector('main nav a[href=\"#section-4\"]'))", 'Refund policy contents did not render');
      await evaluate("document.querySelector('main nav a[href=\"#section-4\"]').click(); true");
      await until("location.hash === '#section-4' && document.getElementById('section-4')?.textContent.includes('approved refunds')", 'Refund request section did not open');
      interactions.push('Refund policy contents link reaches the request section');
    }
    await send('Page.navigate', { url: base + '/projects' });
    await until("location.pathname === '/projects' && !document.querySelector('[data-static-page]') && Boolean(document.querySelector('main button[data-project-details]'))", 'Interactive portfolio project launch button is missing');
    if (!baselineDist) {
      for (const slug of ['notsopedia', 'pdf-malware-analysis']) {
        const cover = `document.querySelector('main img[src^="/images/projects/${slug}/"]')`;
        await evaluate(`${cover}?.scrollIntoView(); true`);
        await until(`Boolean(${cover}?.naturalWidth)`, `Portfolio cover did not load for ${slug}`);
      }
    }
    await evaluate("const trigger = document.querySelector('main button[data-project-details]'); trigger.focus(); trigger.click(); true");
    await until("Boolean(document.querySelector('dialog[aria-labelledby=project-modal-title][open]'))", 'Portfolio dialog did not open');
    if (!baselineDist) {
      assert.equal(await evaluate(`(() => { const d = document.querySelector('dialog[open]'); return d.innerText.includes('Engineering problem') &&
        d.innerText.includes('Design approach') && Boolean(d.querySelector('a[href="/services/web-application-development"]')); })()`), true);
      interactions.push('Portfolio case study exposes the problem, approach and related service');
      await until("Boolean(document.querySelector('dialog[open] img')?.naturalWidth)", 'Portfolio cover image did not load');
      await evaluate("document.querySelector('dialog[open] details summary').focus(); true");
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
      await until("Boolean(document.querySelector('dialog[open] details[open]'))", 'Screenshot gallery did not expand with the keyboard');
      await evaluate("document.querySelector('dialog[open] details[open] img').scrollIntoView(); true");
      await until("Boolean(document.querySelector('dialog[open] details[open] img')?.naturalWidth)", 'Gallery screenshot did not load');
      interactions.push('Portfolio cover and gallery images load; Enter expands the gallery');
    }
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await until("!document.querySelector('dialog[aria-labelledby=project-modal-title][open]') && document.activeElement?.hasAttribute('data-project-details')", 'Portfolio dialog did not return focus');
    interactions.push('Portfolio dialog opens and returns keyboard focus on Escape');
    if (!baselineDist) {
      await send('Page.navigate', { url: base + '/services/website-development' });
      await until("!document.querySelector('[data-static-page]') && Boolean(document.querySelector('main a[href^=\"/quote?service=\"]'))", 'Interactive service quote link missing');
      await evaluate("document.querySelector('main a[href^=\"/quote?service=\"]').click(); true");
      await until("document.getElementById('quote-serviceRequired')?.value === 'Website Development'", 'Quote service preselection missing');
      interactions.push('Service detail link carries a validated service into the quote form');

      await send('Page.navigate', { url: base + '/products/ai-business-management-software' });
      await until("!document.querySelector('[data-static-page]') && Boolean(document.querySelector('main a[href*=\"product=ai-business-management-software\"]'))", 'Product quote link missing');
      await evaluate("document.querySelector('main a[href*=\"product=ai-business-management-software\"]').click(); true");
      await until("document.getElementById('quote-serviceRequired')?.value === 'Custom Software' && document.body.innerText.includes('ALGOTECH AI Business Management Software')", 'Product quote prefill missing');
      interactions.push('Product detail link carries a validated product and service into the quote form');
    }
  }
  const repeated = [];
  if (benchmark) {
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 950, deviceScaleFactor: 1, mobile: false });
    for (const route of fixture ? ['/client/dashboard', '/admin/enquiries'] : ['/', '/services']) {
      const samples = [];
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const suffix = `?sample=${attempt}`;
        await send('Page.navigate', { url: base + route + suffix });
        await until(`location.pathname === ${JSON.stringify(route)} && location.search === ${JSON.stringify(suffix)} &&
          document.readyState === 'complete' && document.querySelector('h1') && !document.querySelector('[data-static-page]') &&
          !/Loading |Verifying secure session/.test(document.querySelector('#portal-content')?.innerText || '') &&
          performance.getEntriesByName('first-contentful-paint').length > 0`, 'Timed render did not complete');
        samples.push(await evaluate("Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime)"));
      }
      repeated.push({ route, samples, medianFcpMs: [...samples].sort((a, b) => a - b)[1] });
    }
  }
  await writeFile(path.join(output, 'findings.json'), JSON.stringify(findings, null, 2));
  console.log(JSON.stringify({ origin: base, output, routes: routes.length, widths, keyboardNavigation, findings, interactions, timings, repeated, unknown: fixture?.unknown }));
  if (findings.length || fixture?.unknown.length) process.exitCode = 1;
} finally {
  socket?.close();
  browser.kill();
  server.close();
}
