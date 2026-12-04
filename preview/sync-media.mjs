import fs from 'node:fs/promises';
import path from 'node:path';
import { previewRoot, themeRoot } from './render.mjs';

// Video URLs verified against the public homepage's matching video elements on 2026-12-03.
// Other Files names come from the existing theme's deposit template and injected body.
const sources = {
  'tk-cl6-board-intro.mp4': 'https://cdn.shopify.com/videos/c/o/v/1ccd5571185447b0bd14633590188a05.mp4',
  'tk-cl6-board-intro-m.mp4': 'https://cdn.shopify.com/videos/c/o/v/19b4aadb4be04f519f97bee060f4aed0.mp4',
  'case_privatefiles.mp4': 'https://cdn.shopify.com/videos/c/o/v/fff48ee7c21648aca03b9480b8e96651.mp4',
  'case_game.mp4': 'https://cdn.shopify.com/videos/c/o/v/d29c32a9feec429bb098cac91918e184.mp4',
};
for (const name of ['tk18-deposit.css', 'tk18-dp-product.png', 'tk18-dp-kickstarter.png', 'tk18-ty-macmini-wide.jpg', 'tk18-ty-macmini-tall.jpg', 'tk18-ty-ks.jpg', 'tk18-ty-fb.jpg']) {
  sources[name] = `https://tokkey.ai/cdn/shop/files/${name}`;
}
const directory = path.join(previewRoot, '.cache/media');
await fs.mkdir(directory, { recursive: true });
const results = [];
const queue = Object.entries(sources);
await Promise.all(Array.from({ length: 3 }, async () => {
  while (queue.length) {
    const [name, url] = queue.shift();
    try {
      let local;
      try { local = await fs.stat(path.join(themeRoot, 'assets', name)); } catch {}
      try { local ||= await fs.stat(path.join(directory, name)); } catch {}
      if (local?.size) {
        results.push({ name, url, status: 'available', bytes: local.size }); continue;
      }
      const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = Buffer.from(await response.arrayBuffer());
      if (data.length > 100 * 1024 * 1024) throw new Error('Asset exceeds 100 MB');
      if (/text\/html/.test(response.headers.get('content-type') || '')) throw new Error('Server returned HTML instead of a media file');
      await fs.writeFile(path.join(directory, name), data);
      results.push({ name, url, status: 'downloaded', bytes: data.length });
      console.log(`${name}: downloaded ${data.length} bytes`);
    } catch (error) {
      results.push({ name, url, status: 'unavailable', reason: error.message });
      console.error(`${name}: ${error.message}`);
    }
  }
}));
results.sort((a, b) => a.name.localeCompare(b.name));
await fs.writeFile(path.join(previewRoot, '.cache/media-status.json'), JSON.stringify({ fetchedAt: new Date().toISOString(), sources: results }, null, 2));
const missing = results.filter(result => result.status === 'unavailable');
console.log(`Media ready: ${results.length - missing.length}/${results.length}.`);
if (missing.length) process.exitCode = 1;
