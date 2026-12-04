import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Liquid } from 'liquidjs';
import { themeRoot } from './render.mjs';

const output = fileURLToPath(new URL('../../design-handoff/model-cards/', import.meta.url));
const sourceFiles = [
  'snippets/tokkey-bigger-models.liquid', 'assets/tokkey-bigger-models.js',
  'snippets/tokkey-topnav.liquid', 'snippets/tokkey-motion.liquid',
  'assets/tokkey-motion.js', 'assets/tokkey.css',
];
const sources = Object.fromEntries(await Promise.all(sourceFiles.map(async filename => [filename, await fs.readFile(path.join(themeRoot, filename), 'utf8')])));
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const assetNames = new Set();
for (const [filename, source] of Object.entries(sources)) {
  if (!filename.endsWith('.liquid')) continue;
  for (const match of source.matchAll(/'([^']+)'\s*\|\s*asset_url/g)) assetNames.add(match[1]);
}
// The logo is selected through a Liquid variable, so include both merchant-facing variants.
assetNames.add('tokkey-logo-green.svg');
assetNames.add('tokkey-logo-ink.svg');
const dataURLs = {};
await fs.mkdir(path.join(output, 'assets'), { recursive: true });
for (const filename of assetNames) {
  const buffer = await fs.readFile(path.join(themeRoot, 'assets', filename));
  await fs.writeFile(path.join(output, 'assets', filename), buffer);
  if (mime[path.extname(filename)]) dataURLs[filename] = `data:${mime[path.extname(filename)]};base64,${buffer.toString('base64')}`;
}
for (const filename of sourceFiles) {
  await fs.mkdir(path.dirname(path.join(output, 'source', filename)), { recursive: true });
  await fs.writeFile(path.join(output, 'source', filename), sources[filename]);
}

const adapt = source => source
  .replace(/{%-?\s*doc\s*-?%}[\s\S]*?{%-?\s*enddoc\s*-?%}/g, '')
  .replace(/{%-?\s*stylesheet\s*-?%}/g, '<style>')
  .replace(/{%-?\s*endstylesheet\s*-?%}/g, '</style>');
const templates = Object.fromEntries(Object.entries(sources).filter(([filename]) => filename.endsWith('.liquid')).map(([filename, source]) => [path.basename(filename, '.liquid'), adapt(source)]));
const fontImport = sources['assets/tokkey.css'].split(/\r?\n/)[0];

async function html(embedImages) {
  const engine = new Liquid({ templates, globals: { routes: { root_url: 'https://tokkey.ai/' } }, strictFilters: true });
  engine.registerFilter('asset_url', filename => embedImages && dataURLs[filename] ? dataURLs[filename] : `./assets/${filename}`);
  const fragments = await Promise.all(['tokkey-topnav', 'tokkey-bigger-models', 'tokkey-motion'].map(name => engine.renderFile(name)));
  const inlineScripts = markup => markup.replace(/<script src="\.\/assets\/([^\"]+)" defer><\/script>/g, (_tag, filename) => {
    const source = sources[`assets/${filename}`];
    if (!source) throw new Error(`Unbundled script: ${filename}`);
    return `<script>\n${source.replace(/<\/script/gi, '<\\/script')}\n</script>`;
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>Tokkey — current model cards reference</title>
<style>
${fontImport}
html { scroll-behavior: auto; }
body { margin: 0; background: #000; }
.reference-before, .reference-after { height: 100svh; background: #000; }
</style>
</head>
<body>
<!-- Context only: original fixed navigation, so header/sticky overlap can be reproduced. -->
${inlineScripts(fragments[0]).replace(/href="\/(?!\/)/g, 'href="https://tokkey.ai/')}
<!-- Harness spacers allow entry, pinning, midpoint switching and exit to be observed. -->
<div class="reference-before" aria-hidden="true"></div>
<main>
<!-- Original current module: preserve both states, card details and interactions. -->
${inlineScripts(fragments[1])}
</main>
<div class="reference-after" aria-hidden="true"></div>
<!-- Context only: the original homepage's wheel inertia and progress layer. -->
${inlineScripts(fragments[2])}
<script>
// Export harness only. Start at this module instead of displaying the empty preceding spacer.
addEventListener('load', () => {
  requestAnimationFrame(() => {
    const section = document.querySelector('tokkey-bigger-models');
    scrollTo({ top: section.getBoundingClientRect().top + scrollY, behavior: 'instant' });
  });
}, { once: true });
</script>
</body>
</html>
`;
}

await fs.writeFile(path.join(output, 'model-cards-reference.html'), await html(true));
const portableSource = await html(false);
await fs.writeFile(path.join(output, 'model-cards-with-assets.html'), portableSource);
await fs.writeFile(path.join(output, 'model-cards-code-for-gemini.txt'), `TOKKEY 模型卡片板块：当前实现的完整参考代码

说明：下方是可编辑 HTML + CSS + JavaScript。图片位于同包 assets/，避免在文本里塞入 Base64。
双击 model-cards-reference.html 可直接预览，图片已嵌入；字体沿用官网 Google Fonts，需要联网加载。
提取自本地 design/website-redesign（基于 origin/master b306e2f）。模型板块本轮尚未改版。
此参考包含原始固定导航、惯性滚动和上下滚动空间，以便复现导航遮挡标题及滚动切换问题。
前后留白和 load 时滚动到模型板块只是演示外壳，不是官网新增设计。

当前交互：桌面固定展示；滚动进度超过 50% 切到 48GB，反向回到 16GB；按钮也能直接切换。
卡片轮播、悬停倾斜/提起、点击翻面、参数背面及键盘操作均在代码中。
1024px 以下改用手机/平板布局，此时不使用桌面的滚动切换，保留按钮切换。

请只优化模型卡片这一板块。固定导航用于提供上下文，不是本轮改版对象。
请输出完整 HTML（含 CSS/JS）及改动说明，明确桌面、矮屏和手机端的排版与交互。
模型名称、性能数字和兼容性是原始内容，不能据此推断它们已被核实。

===== 可编辑 HTML + CSS + JavaScript 开始 =====

${portableSource}

===== 代码结束 =====
`);
const readme = `# 给 Gemini 的 Tokkey 模型卡片参考包

## 最方便的用法

先给 Gemini 上传 model-cards-code-for-gemini.txt 和你的问题截图。它包含完整 HTML、CSS、JavaScript，并保留导航和惯性滚动上下文。

如果它需要看实际素材，把 assets 文件夹内的图片一起提供；完整文件都在本包内。model-cards-reference.html 已把图片嵌入，双击即可在浏览器独立打开；字体仍从官网同款 Google Fonts 加载，需要联网。

model-cards-with-assets.html 是同一参考的外链素材版，需要与 assets 文件夹一起保留。source 文件夹保存未改动的原始 Liquid/JS/CSS，便于 Codex 回接 Shopify 工程。

## 这些文件分别是什么

- 核心结构与样式：source/snippets/tokkey-bigger-models.liquid。
- 核心交互：source/assets/tokkey-bigger-models.js。
- 固定导航上下文：source/snippets/tokkey-topnav.liquid。
- 全局惯性滚动：source/assets/tokkey-motion.js 及对应 snippet。
- 演示页只截取上述模块，包含上下各一屏留白；默认打开时跳到模块起点，不包含已删除的旧首页首屏。

## 交互定位

- 桌面从 1024px 起；高度是 1156 × --z + 90vh。
- --z = min(1, 页面可用宽度 / 1920)。画布为 1920 × 1080。
- 桌面固定位置：top: calc((100vh - 1156px * var(--z)) / 2)。窗口较矮时可能为负数，应结合固定导航高度分析遮挡，而不是简单归因为 Windows 或 Mac。
- onScroll() 用 -rect.top / (rect.height - innerHeight) > 0.5 判断 16GB / 48GB；不是整页强制吸附。fit()、setMemory()、place() 负责重排。
- 导航有 --tk-topnav-h（桌面 76px，窄屏有其他断点）。它和模块 sticky top 是独立规则，需要一起考虑。
- s2-ctl / s2-seg / s2th 是切换按钮与白色滑块，s2hint 是滚动提示，Your Mac 是 s2-ctl em。
- 页面额外有惯性滚动，因此鼠标滚轮/触控板感受不完全相同。

## 可以复制给 Gemini 的要求

> 附件是当前 Tokkey 模型卡片板块的真实代码和截图。请基于它优化，保留 16GB/48GB 两个状态、模型内容、卡片交互和现有素材。重点检查不同窗口宽高与缩放下，固定导航与标题是否重叠，调整排版留白。按我提供的截图说明处理辅助小字和切换按钮对齐。不要修改固定导航和其他网页板块，也不要自行添加新的性能承诺。请输出完整 prototype.html（包含 CSS 和 JS），使用本包 assets 的原文件名；同时给出桌面/手机行为、动效参数和修改说明，便于 Codex 接回工程。请说明你是静态分析，还是已经实际运行检查，不要假定代码就是已验证的设计。

建议随截图提供浏览器视口宽×高、浏览器缩放百分比及系统显示缩放，避免只按操作系统名称判断问题。

## 本轮范围

这是当前状态的导出，不是 Gemini 优化后的版本。本地官网模型板块没有因本次打包而改动。此前确认的首屏删除和 Deposit Now 绿色按钮保留在主工程中。
`;
await fs.writeFile(path.join(output, 'README.zh-CN.md'), readme);
await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify({
  sourceBranch: 'design/website-redesign', baseCommit: 'b306e2fc860dab7780087d97d56e0e9f35609e02',
  exportedAt: new Date().toISOString(),
  sources: sourceFiles.map(filename => ({ filename, sha256: createHash('sha256').update(sources[filename]).digest('hex') })),
  assets: [...assetNames],
}, null, 2));
console.log(output);
console.log(`Exported ${sourceFiles.length} source files, ${assetNames.size} assets, standalone HTML and code text.`);
