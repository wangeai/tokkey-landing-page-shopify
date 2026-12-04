import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { routes, previewRoot } from './render.mjs';

const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const output = path.join(previewRoot, '.cache/checks');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PREVIEW_BROWSER || 'msedge', headless: true });
const report = { origin, checkedAt: new Date().toISOString(), pages: [], interactions: [] };
try {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    await context.route('**/__preview/events', route => route.fulfill({ status: 200, contentType: 'text/event-stream', body: ': check session\n\n' }));
    const page = await context.newPage();
    for (const [route, meta] of routes) {
      const errors = [];
      const failedLocalRequests = [];
      const onError = error => errors.push(error.message);
      const onResponse = response => {
        if (response.url().startsWith(origin) && response.status() >= 400) failedLocalRequests.push({ url: response.url(), status: response.status() });
      };
      page.on('pageerror', onError);
      page.on('response', onResponse);
      const response = await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(900);
      // Observe the complete page, including lazy media and the final footer.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise(resolve => setTimeout(resolve, 65));
        }
        scrollTo({ top: 0, behavior: 'instant' });
      });
      await page.waitForTimeout(800);
      const result = await page.evaluate(() => ({
        title: document.title,
        height: document.documentElement.scrollHeight,
        horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
        brokenImages: [...document.images].filter(image => image.complete && !image.naturalWidth).map(image => image.getAttribute('src')),
        unresolvedLiquid: /\{%\s*(render|assign|schema)\b/.test(document.body.innerHTML),
        customElements: [...new Set([...document.querySelectorAll('*')].map(element => element.localName).filter(name => name.startsWith('tokkey-')))].map(name => ({ name, registered: Boolean(customElements.get(name)) })),
      }));
      const filename = `${meta.template}-${viewport.width}.png`;
      await page.screenshot({ path: path.join(output, filename) });
      report.pages.push({ route, viewport: viewport.width, status: response.status(), ...result, errors, failedLocalRequests, screenshot: filename });
      page.off('pageerror', onError); page.off('response', onResponse);
      console.log(`${viewport.width} ${route}: HTTP ${response.status()}, images ${result.brokenImages.length} broken, JS ${errors.length} errors, overflow ${result.horizontalOverflow}px`);
    }
    await context.close();
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.route('**/__preview/events', route => route.fulfill({ status: 200, contentType: 'text/event-stream', body: ': check session\n\n' }));
  const page = await context.newPage();
  const verify = async (name, action) => {
    try { await action(); report.interactions.push({ name, passed: true }); console.log(`PASS ${name}`); }
    catch (error) { report.interactions.push({ name, passed: false, error: error.message }); console.error(`FAIL ${name}: ${error.message}`); }
  };
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  await verify('Homepage module scripts initialize', async () => {
    const names = ['tokkey-plug-hero', 'tokkey-bigger-models', 'tokkey-local-build', 'tokkey-features', 'tokkey-film', 'tokkey-coordinated-ai', 'tokkey-technical', 'tokkey-plug-in', 'tokkey-cost-compare', 'tokkey-everyday-tasks'];
    for (const name of names) await page.waitForFunction(name => Boolean(customElements.get(name)), name);
  });
  await verify('Model memory toggle responds', async () => {
    await page.locator('.s2-seg button').nth(1).click();
    await page.waitForFunction(() => document.querySelector('tokkey-bigger-models').dataset.s === '1');
  });
  await verify('Token slider recalculates cost', async () => {
    const before = await page.locator('#s3cost').textContent();
    await page.locator('#s3rng').fill('200');
    await page.waitForFunction(before => document.querySelector('#s3cost').textContent !== before, before);
  });
  await verify('Film opens and closes', async () => {
    await page.locator('#fmCard').click();
    await page.waitForFunction(() => !document.querySelector('#fmFs').hidden);
    await page.locator('#fmClose').click();
    await page.waitForFunction(() => document.querySelector('#fmFs').hidden);
  });
  await verify('Blueprint card activates its experiment', async () => {
    await page.locator('[data-bp-card="reside"]').click();
    if (await page.locator('#tab-residency').getAttribute('aria-selected') !== 'true') throw new Error('Residency tab did not activate');
    if (await page.locator('.hw-inside').count()) throw new Error('Retired hardware diagram is still rendered');
  });
  await verify('Residency budget updates measured values', async () => {
    await page.locator('.tokkey-technical [data-rge="1.0"]').click();
    if (await page.locator('#rge-prefill-pct').textContent() !== '100%') throw new Error('Full residency failed');
    await page.locator('.tokkey-technical [data-rge="0.5"]').click();
    if (await page.locator('#rge-prefill-tps').textContent() !== '2,716.86 tok/s') throw new Error('Half-memory prefill changed');
  });
  await verify('Prefetch mode stages and blocks the pipeline', async () => {
    await page.locator('#tab-prefetch').click();
    await page.locator('[data-prefetch="mmap"]').click();
    if (await page.locator('#pf-handoff-val').textContent() !== 'Blocked') throw new Error('mmap state failed');
    await page.locator('[data-prefetch="tokenflow"]').click();
    if (await page.locator('#pf-handoff-val').textContent() !== 'Staged') throw new Error('Lookahead state failed');
  });
  await verify('Kernel phase updates benchmark values', async () => {
    await page.locator('#tab-kernels').click();
    await page.locator('[data-phase="decode"]').click();
    if (await page.locator('#kn-b-tf-txt').textContent() !== '114.03') throw new Error('Decode benchmark changed');
    await page.locator('[data-phase="prefill"]').click();
    if (await page.locator('#kn-b-tf-txt').textContent() !== '2,828.12') throw new Error('Prefill benchmark changed');
  });
  await verify('Technical methodology drawer opens and closes', async () => {
    await page.locator('.tf-raw summary').click();
    if (await page.locator('.tf-raw__table tbody tr').count() !== 5) throw new Error('Raw benchmark rows missing');
    await page.locator('.tf-raw summary').click();
    if (await page.locator('.tf-raw').getAttribute('open') !== null) throw new Error('Drawer did not close');
  });
  await page.goto(`${origin}/pages/blog`, { waitUntil: 'domcontentloaded' });
  await verify('Blog category filters posts', async () => {
    await page.locator('button[data-category="benchmarks"]').click();
    if (await page.locator('.bl-post:not([hidden])').count() !== 1) throw new Error('Expected one visible benchmark post');
  });
  await page.goto(`${origin}/pages/faq`, { waitUntil: 'domcontentloaded' });
  await verify('FAQ accordion opens', async () => {
    await page.locator('.tk-faq__item summary').nth(1).click();
    if (!await page.locator('.tk-faq__item').nth(1).evaluate(element => element.open)) throw new Error('Question did not open');
  });
  await page.goto(`${origin}/products/tokkey-deposit-reservation`, { waitUntil: 'domcontentloaded' });
  await verify('Reservation stops at a local preview', async () => {
    await page.locator('.js-pay').first().click();
    await page.waitForURL(`${origin}/cart/**`);
    if (!await page.getByText('这是本地设计预览').isVisible()) throw new Error('Local checkout note missing');
  });
  await context.close();
} finally {
  await browser.close();
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
}
const problems = report.pages.filter(page => page.status !== 200 || page.brokenImages.length || page.errors.length || page.failedLocalRequests.length || page.unresolvedLiquid);
if (problems.length || report.interactions.some(item => !item.passed)) process.exitCode = 1;
console.log(`Report: ${path.join(output, 'report.json')}`);
