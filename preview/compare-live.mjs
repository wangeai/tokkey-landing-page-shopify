import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { routes, previewRoot } from './render.mjs';

const output = path.join(previewRoot, '.cache/live-comparison');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const report = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  for (const [route, meta] of routes) {
    const item = { route, template: meta.template };
    for (const [version, origin] of [['live', 'https://tokkey.ai'], ['local', 'http://127.0.0.1:4173']]) {
      const page = await context.newPage();
      const response = await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      if (version === 'live') await fs.writeFile(path.join(output, `${meta.template}.html`), await response.text());
      await page.waitForTimeout(700);
      item[version] = await page.evaluate(() => ({
        headings: [...document.querySelectorAll('main h1, main h2, .lp h2, .hw h2')].map(element => element.textContent.replace(/\s+/g, ' ').trim()),
        sections: [...document.querySelectorAll('main section, .lp > section, .hw')].map(element => ({ id: element.id, className: element.className, label: element.getAttribute('aria-label') })),
        height: document.documentElement.scrollHeight,
        scripts: [...document.scripts].map(element => element.src).filter(url => /tokkey|tk-chart/.test(url) && !/shopifycloud|shopifysvc/.test(url)),
        styles: [...document.querySelectorAll('link[rel="stylesheet"]')].map(element => element.href),
      }));
      if (route === '/') {
        await page.screenshot({ path: path.join(output, `${version}-home-1440.png`) });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(output, `${version}-home-390.png`) });
      }
      await page.close();
    }
    item.missingHeadings = item.live.headings.filter(heading => !item.local.headings.includes(heading));
    console.log(JSON.stringify({ route, liveHeight: item.live.height, localHeight: item.local.height, missingHeadings: item.missingHeadings }));
    report.push(item);
  }
  await context.close();
} finally {
  await browser.close();
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
}
