import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Liquid } from 'liquidjs';
import { themeRoot, renderPage } from './render.mjs';

const output = fileURLToPath(new URL('../../design-handoff/technical-sections/', import.meta.url));
const files = [
  'snippets/tokkey-coordinated-ai.liquid', 'snippets/tokkey-hw-inside.liquid',
  'assets/tokkey-coordinated-ai.js', 'assets/tokkey-hardware.js', 'assets/tokkey-hardware.css',
  'snippets/tokkey-hw-why.liquid',
  'sections/tokkey-post-moe.liquid', 'assets/tokkey-post.js', 'assets/tokkey-post.css',
  'assets/tk-chart-4.4.1.umd.js',
  'snippets/tokkey-topnav.liquid', 'snippets/tokkey-footer.liquid',
  'snippets/tokkey-motion.liquid', 'assets/tokkey-motion.js', 'assets/tokkey.css',
];
const sources = Object.fromEntries(await Promise.all(files.map(async name => [name, await fs.readFile(path.join(themeRoot, name), 'utf8')])));
await fs.mkdir(path.join(output, 'assets'), { recursive: true });
for (const name of files) {
  await fs.mkdir(path.dirname(path.join(output, 'source', name)), { recursive: true });
  await fs.writeFile(path.join(output, 'source', name), sources[name]);
}
const assetNames = new Set(['tokkey-logo-green.svg', 'tokkey-logo-ink.svg', 'mark.svg']);
const fileNames = new Set();
for (const source of Object.values(sources)) {
  for (const match of source.matchAll(/'([^']+)'\s*\|\s*(asset_url|file_url)/g)) {
    (match[2] === 'file_url' ? fileNames : assetNames).add(match[1]);
  }
}
for (const name of files.filter(name => name.startsWith('assets/'))) assetNames.add(path.basename(name));
for (const name of assetNames) await fs.copyFile(path.join(themeRoot, 'assets', name), path.join(output, 'assets', name));
for (const name of fileNames) await fs.copyFile(path.join(themeRoot, 'preview/.cache/media', name), path.join(output, 'assets', name));

const adapt = source => source
  .replace(/{%-?\s*doc\s*-?%}[\s\S]*?{%-?\s*enddoc\s*-?%}/g, '')
  .replace(/{%-?\s*stylesheet\s*-?%}/g, '<style>')
  .replace(/{%-?\s*endstylesheet\s*-?%}/g, '</style>');
const templates = Object.fromEntries(Object.entries(sources).filter(([name]) => name.endsWith('.liquid')).map(([name, value]) => [path.basename(name, '.liquid'), adapt(value)]));
const engine = new Liquid({ templates, globals: { routes: { root_url: 'https://tokkey.ai/' } }, strictFilters: true });
engine.registerFilter('asset_url', name => `./assets/${name}`);
engine.registerFilter('file_url', name => `./assets/${name}`);
const inlineScripts = html => html.replace(/<script src="\.\/assets\/([^\"]+)" defer><\/script>/g, (tag, name) => {
  // Keep the third-party chart library as a normal bundled asset rather than burying it in the Gemini text.
  if (name.startsWith('tk-chart')) return tag;
  const source = sources[`assets/${name}`];
  return source ? `<script>\n${source.replace(/<\/script/gi, '<\\/script')}\n</script>` : tag;
});
const nav = await engine.renderFile('tokkey-topnav');
const motion = await engine.renderFile('tokkey-motion');
const board = await engine.renderFile('tokkey-coordinated-ai');
const inside = await engine.renderFile('tokkey-hw-inside');
const comparison = await engine.renderFile('tokkey-hw-why');
const marker = inside.indexOf('<div class="hw-sched">');
if (marker < 0) throw new Error('Scheduler boundary not found');
const anatomy = `${inside.slice(0, marker)}\n  </div>\n</section>`;
const scheduler = `<section class="hw hw-inside" aria-label="Scheduling die and memory budget"><div class="hw-c">\n${inside.slice(marker)}`;
const fontImport = sources['assets/tokkey.css'].split(/\r?\n/)[0];
function document(title, markup, hardware = false) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><title>${title}</title>
<style>${fontImport}
html { scroll-behavior: auto; } body { margin: 0; background: #000; }
/* Export shell only: reserve the existing navbar height when opening a module on its own. */
.reference-nav-space { height: var(--tk-topnav-h, 76px); }
${hardware ? sources['assets/tokkey-hardware.css'] : ''}
</style></head><body>
<!-- CONTEXT ONLY: existing navigation. Do not duplicate it when integrating a redesign. -->
${nav.replace(/href="\/(?!\/)/g, 'href="https://tokkey.ai/')}
<div class="reference-nav-space" aria-hidden="true"></div>
<main>${markup}</main>
<!-- CONTEXT ONLY: reuse the homepage's existing motion layer in the real theme. -->
${motion}
${hardware ? `<script>${sources['assets/tokkey-hardware.js']}</script>` : ''}
</body></html>`;
}
const modules = [
  { stem: '01-memory-flow', title: 'Run bigger AI models on the memory you already have', markup: board, hardware: false, origin: 'snippets/tokkey-coordinated-ai.liquid' },
  { stem: '02-key-anatomy', title: 'The key is the scheduler — anatomy', markup: anatomy, hardware: true, origin: 'snippets/tokkey-hw-inside.liquid — upper half' },
  { stem: '03-scheduler-memory-budget', title: 'Scheduling die and memory budget', markup: scheduler, hardware: true, origin: 'snippets/tokkey-hw-inside.liquid — .hw-sched' },
  { stem: '04-software-comparison-supplement', title: 'Why not just software? — supplementary reference', markup: comparison, hardware: true, origin: 'snippets/tokkey-hw-why.liquid' },
];
for (const item of modules) {
  const html = inlineScripts(document(item.title, item.markup, item.hardware));
  await fs.writeFile(path.join(output, `${item.stem}.html`), html);
  await fs.writeFile(path.join(output, `${item.stem}-code-for-gemini.txt`), `TOKKEY 当前原设计代码：${item.title}

来源：${item.origin}，本地 design/website-redesign，基于 origin/master b306e2f。
这是现状参考，不是已经优化或重新核实过技术结论的版本。
以下代码含 HTML、CSS、原有交互 JS；图片和视频使用同包 assets/ 相对路径，没有混入 Base64。
固定导航、reference-nav-space 和全局 motion 是独立预览上下文，回接主题时不要重复合入。
${item.stem.startsWith('04') ? '本文件是截图之外的补充参考，不是截图第三页。' : '截图中的第二页和第三页属于同一工程组件；此包为了讨论方便将它们拆开。'}

===== HTML / CSS / JAVASCRIPT =====
${html}
`);
}
const combined = inlineScripts(document('Tokkey — current technical sections', board + inside, true));
await fs.writeFile(path.join(output, 'technical-sections-reference.html'), combined);
await fs.writeFile(path.join(output, 'technical-sections-code-for-gemini.txt'), `TOKKEY 技术介绍：截图三个页面的完整现状参考

截图 1：主板、计算、SSD 与工作内存流程 — tokkey-coordinated-ai。
截图 2：Tokkey 外壳、USB-C、调度芯片及零件说明 — tokkey-hw-inside 上半部。
截图 3：Token Router / Prefetch Engine / Memory Scheduler 框图、Route/Prefetch/Reside 和 Full/Half 内存预算 — 同一个 tokkey-hw-inside 组件的 .hw-sched。

下面保留原工程的连续关系、静态文案、样式与交互。优先基于此代码和问题截图讨论版块保留、合并及技术信息层级。
本轮只导出现状，未修改实际官网。已有技术表述和数据仅作原内容记录，不等于本次核实了技术结论。
导航、顶部 reference-nav-space 及全局 motion 是参考预览环境，回接主题时不要重复合入。
图片和视频在 assets/；本 TXT 不塞入 Base64。HTML 与 assets/ 一起保留即可本地预览。
截图中的 Word 文档未在本轮附上；附带的工程文章是仓库现有版本，不能假定两者内容一致。

===== HTML / CSS / JAVASCRIPT =====
${combined}
`);

// Optional content grounding: the repository's actual engineering article, not the unprovided Word document.
let article = await renderPage('/pages/running-large-moe-models-faster-on-mac', 'https://tokkey.ai');
article = article.replaceAll('/assets/', './assets/').replace(/href="\/(?!\/)/g, 'href="https://tokkey.ai/');
await fs.writeFile(path.join(output, '05-engineering-article-supplement.html'), article);
await fs.writeFile(path.join(output, '05-engineering-article-source-for-gemini.txt'), `TOKKEY 仓库工程文章源码参考

这不是用户截图中的 Word 附件，也没有读取 Gemini 会话链接；来源是本仓库的 sections/tokkey-post-moe.liquid。
包含原文、方法说明和配图代码。CSS 和应用交互见后续分段；Chart.js 库在 assets/tk-chart-4.4.1.umd.js，仅作为图表运行依赖。
技术内容是现有原稿，未在本次导出中进行事实核验。

===== ARTICLE LIQUID =====
${sources['sections/tokkey-post-moe.liquid']}

===== ARTICLE CSS =====
${sources['assets/tokkey-post.css']}

===== ARTICLE JAVASCRIPT =====
${sources['assets/tokkey-post.js']}
`);
const readme = `# Tokkey 技术介绍原设计参考包

## 先给 Gemini 哪些文件

1. technical-sections-code-for-gemini.txt：优先上传，三个截图区域的完整 HTML、CSS、JS，保留原来的连续关系。
2. 按需要补充 01 / 02 / 03 的 code-for-gemini.txt：每个区域单独讨论时使用。
3. 需要素材时提供同包 assets/。所有 .html 需要与 assets/ 保持同级，双击即可打开，字体仍需要联网加载 Google Fonts。

technical-sections-reference.html 可以连续预览三个区域。01、02、03 的 HTML 可逐个查看。第二和第三个区域在真实工程中同属 snippets/tokkey-hw-inside.liquid，本包的拆分只是便于讨论，不代表已拆改工程。

## 对应关系与原动效

| 截图 | 区域 | 核心源码 | 原交互 |
| --- | --- | --- | --- |
| 1 | 主板与内存工作流程 | snippets/tokkey-coordinated-ai.liquid；assets/tokkey-coordinated-ai.js | 进入视口播放介绍视频，随后出现标注、内存段与流动连线；窄屏切换轻量视频和排版 |
| 2 | Tokkey 硬件拆解与零件说明 | snippets/tokkey-hw-inside.liquid 上半部 | 元素进入时显现、标题逐词出现、卡片指针高光 |
| 3 | 调度框图和内存预算 | 同文件的 .hw-sched；assets/tokkey-hardware.js | SVG 连线动画，Full/Half 切换 prefill/decode/保留比例和说明 |

assets/tokkey-hardware.css 是硬件板块共用样式，包含其他硬件区域的类，不能因为共享文件内有这些类就把所有板块都列为本轮改版对象。全局标题/入场/指针效果依赖 assets/tokkey-motion.js，导航上下文来自 tokkey-topnav.liquid；原始文件均保存在 source/。

## 补充材料（截图之外）

- 04-software-comparison-supplement：当前 Why not just software? 对比内容、基准图和测试条件，帮助 Gemini 了解已有的软硬件差异表述。
- 05-engineering-article-supplement.html / source-for-gemini.txt：仓库当前的 Running Large MoE Models Faster on Mac 工程文章及交互图。
- 本次只收到了截图，未收到截图中的 Word 原文，也没有读取截图里另一个 Gemini 对话。请在 Gemini 会话另行提供那份文档，不能把这里的仓库文章当成同一版本。

## 可以复制给 Gemini

> 这是 Tokkey 现有技术介绍的真实源码和截图，请先区分已有内容、需要证据支持的技术主张、建议优化的叙事。先判断三个视觉区域的保留/合并关系，再提出方案。第二和第三个视觉区域在原工程里同属一个组件。请复用现有素材和代码，不要只按截图重画，也不要自行添加更强的性能或硬件能力承诺。设计确认后，请提供完整 HTML（含 CSS、JS）、素材清单与原文件名，以及给 Codex 的实施说明，注明桌面/手机排版和动效。参考文件的导航、reference-nav-space 与全局 motion 是演示上下文，不应重复合入正式主题。

## 导出范围

本次只复制并转换当前工程用于参考，未改动任何线上或本地官网板块。图片、桌面/手机介绍视频、SVG、图表依赖和原始 Liquid 文件已打包。通过 manifest.json 可核对源码文件散列。
`;
await fs.writeFile(path.join(output, 'README.zh-CN.md'), readme);
await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify({
  sourceBranch: 'design/website-redesign', baseCommit: 'b306e2fc860dab7780087d97d56e0e9f35609e02', exportedAt: new Date().toISOString(),
  sources: files.map(name => ({ filename: name, sha256: createHash('sha256').update(sources[name]).digest('hex') })),
  assets: [...assetNames], shopifyFiles: [...fileNames],
  splitNote: 'Screenshots 2 and 3 share the original tokkey-hw-inside component.',
}, null, 2));
console.log(output);
console.log(`Exported ${files.length} sources, ${assetNames.size} theme assets, ${fileNames.size} cached videos, three target regions and two supplements.`);
