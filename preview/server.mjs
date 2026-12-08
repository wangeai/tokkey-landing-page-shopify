import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { renderPage, routes, themeRoot, previewRoot } from './render.mjs';

const argumentsList = process.argv.slice(2);
const port = Number(argumentsList[argumentsList.indexOf('--port') + 1]) || Number(process.env.PORT) || 4173;
const host = '127.0.0.1';
const clients = new Set();
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.otf': 'font/otf', '.mp4': 'video/mp4' };
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const shell = (title, body) => `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{margin:0;background:#10110f;color:#f5f5f0;font:16px/1.7 system-ui,sans-serif}main{max-width:850px;margin:64px auto;padding:24px}a{color:#93ed68}li{margin:14px 0}small,p{color:#b4b9b0}code{overflow-wrap:anywhere}</style><main>${body}</main></html>`;

async function serveFile(req, res, directory, filename) {
  if (!filename || filename.includes('/') || filename.includes('\\') || filename.startsWith('.')) return false;
  const resolved = path.join(directory, filename);
  let stat;
  try { stat = await fsp.stat(resolved); } catch { return false; }
  if (!stat.isFile()) return false;
  const headers = { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
  const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (match) {
    const suffix = !match[1];
    const start = suffix ? Math.max(0, stat.size - Number(match[2])) : Number(match[1]);
    const end = suffix ? stat.size - 1 : match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
    if (start >= stat.size || end < start) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); res.end(); return true; }
    res.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${stat.size}` });
    if (req.method === 'HEAD') res.end();
    else fs.createReadStream(resolved, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...headers, 'Content-Length': stat.size });
    if (req.method === 'HEAD') res.end();
    else fs.createReadStream(resolved).pipe(res);
  }
  return true;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${host}:${port}`);
    const pathname = decodeURIComponent(url.pathname).replace(/\/$/, '') || '/';
    if (pathname === '/__preview/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write(': connected\n\n'); clients.add(res);
      req.on('close', () => clients.delete(res)); return;
    }
    if (pathname === '/__preview/client.js') {
      await serveFile(req, res, previewRoot, 'client.js'); return;
    }
    if (pathname.startsWith('/assets/')) {
      if (await serveFile(req, res, path.join(themeRoot, 'assets'), pathname.slice(8))) return;
    } else if (pathname.startsWith('/__preview/files/')) {
      const filename = pathname.slice('/__preview/files/'.length);
      if (await serveFile(req, res, path.join(themeRoot, 'assets'), filename)) return;
      if (await serveFile(req, res, path.join(previewRoot, '.cache/media'), filename)) return;
    } else if (pathname === '/__preview') {
      res.writeHead(200, { 'Content-Type': mime['.html'] });
      res.end(shell('Tokkey 本地设计预览', `<h1>Tokkey 本地设计预览</h1><p>基于当前仓库版本，保留原有页面和动效。修改源文件后自动刷新。按 Alt + P 返回此页。</p><ul>${[...routes].map(([route, meta]) => `<li><a href="${route}">${escape(meta.title)}</a> <small>${route}</small></li>`).join('')}</ul><p>预约页按仓库 product.deposit 模板展示，商店实际模板绑定尚未确认。付款与表单仅演示，不会提交。</p>`)); return;
    } else if (/^\/(cart|checkout)(\/|$)/.test(pathname)) {
      res.writeHead(200, { 'Content-Type': mime['.html'] });
      res.end(shell('设计预览', '<h1>这是本地设计预览</h1><p>已到达购买流程入口。这里不会下单、扣款或提交资料。</p><a href="/products/tokkey-deposit-reservation">返回预约页</a> · <a href="/">返回首页</a>')); return;
    } else {
      const aliases = { '/software': '/pages/software', '/about': '/pages/about', '/blog': '/pages/blog', '/docs': '/pages/docs', '/faq': '/pages/faq' };
      const html = await renderPage(aliases[pathname] || pathname, `http://${host}:${port}`);
      if (html) {
        const supplement = `<meta name="robots" content="noindex,nofollow"><script src="/__preview/client.js" defer></script>`;
        const note = `<dialog id="preview-commerce-note" style="max-width:420px;border:1px solid #444;border-radius:16px;padding:28px;background:#171914;color:#fff;font:16px/1.7 system-ui"><p>这是设计预览，不会下单、扣款或提交资料。</p><button type="button" onclick="this.closest('dialog').close()" style="padding:10px 24px;cursor:pointer">继续预览</button></dialog>`;
        res.writeHead(200, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-store' });
        res.end(html.replace('</head>', `${supplement}</head>`).replace('</body>', `${note}</body>`)); return;
      }
    }
    res.writeHead(404, { 'Content-Type': mime['.html'] });
    res.end(shell('预览内容未找到', `<h1>此内容尚未接入预览</h1><p><code>${escape(pathname)}</code></p><a href="/__preview/">返回页面目录</a>`));
  } catch (error) {
    console.error(error);
    res.writeHead(500, { 'Content-Type': mime['.html'] });
    res.end(shell('预览渲染错误', `<h1>页面渲染失败</h1><pre>${escape(error.message)}</pre><a href="/__preview/">返回目录</a>`));
  }
});

let reloadTimer;
for (const directory of ['assets', 'snippets', 'sections', 'templates', 'layout', 'config', 'locales', 'preview']) {
  fs.watch(path.join(themeRoot, directory), (_event, filename) => {
    if (!filename || filename.startsWith('.')) return;
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => { for (const client of clients) client.write('event: reload\ndata: changed\n\n'); }, 200);
  });
}
const heartbeat = setInterval(() => { for (const client of clients) client.write(': keepalive\n\n'); }, 15000);
heartbeat.unref();
server.listen(port, host, () => console.log(`Tokkey preview: http://${host}:${port}/\nPage directory: http://${host}:${port}/__preview/\nSource changes reload automatically. Ctrl+C stops the preview.`));
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
