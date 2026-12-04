# Codex 任务单：优化首页「Bigger models on the same Mac」板块

请严格遵守仓库根目录 `AGENTS.md`，并在当前设计分支 `design/website-redesign` 上完成以下改动。
完整视觉与动效参考见同目录的 `tokkey-model-cards-v2.html`（注意：参考文件中的 `.reference-before` / `.reference-after` 占位块与页面 `load` 自动滚动脚本仅用于独立预览外壳，**不要合入正式主题**）。

## 1. 改动范围与红线
- **仅修改**：首页模型卡片板块（`tokkey-bigger-models` / `.s2-sec`，位于 `sections/tokkey-landing.liquid` 及对应的 `assets/` 样式与脚本文件）。
- **禁止修改**：
  - 顶部固定导航栏（`snippets/tokkey-topnav.liquid`）
  - 首页其他板块
  - 模型名称、参数文案与数据
  - 既有核心交互能力（桌面端滚动过半自动切换 16GB/48GB、按钮切换、水平拖拽切换、自动轮播、悬停抽卡 3D 倾斜与光晕、点击翻面查看参数、键盘可访问性、`prefers-reduced-motion` 支持）
- **样式变量约束**：将本板块的卡片背景、描边、强调色和缓动曲线抽成 `.s2-sec` 作用域内的 CSS 变量（`--s2-surface`、`--s2-border`、`--s2-accent`、`--s2-ease`、`--s2-ease-swap`），便于后续全站初版完成后统一做全局视觉收口。

## 2. DOM 改动
1. 在 `<tokkey-bigger-models class="s2-sec">` 内新增一层吸顶包装容器 `<div class="s2-sticky">`，包裹原有的 `<div class="s2-c">...</div>`。
2. 在 `.s2-ctl` 中删除 `<em>Your Mac</em>` 和 `<span class="s2hint" ...>...</span>`，只保留 `<div class="s2-seg" role="group" aria-label="Mac memory">`；同步清理 JS 中对 `this.hint` 的引用。

## 3. 桌面端排版、吸顶与遮罩修复（`@media (min-width: 1024px)`）

### 3.1 保持原全宽缩放（不缩小文字、卡片与 MacBook）
- JS `fit()` 继续使用 `--z = Math.min(1, document.documentElement.clientWidth / 1920)`，**不要按高度缩小**，确保大标题（`62.638px`）、`320px` 卡片和 `1120px` MacBook 维持原始视觉体量，且 MacBook 右边缘紧贴视口右边缘不悬空。

### 3.2 吸顶容器严格避让导航栏
- `.s2-sec`：`height: calc(100svh + 90svh); overflow: clip;`
- `.s2-sticky`：
  ```css
  .s2-sticky {
    position: sticky;
    top: var(--tk-topnav-h, 76px);
    height: calc(100svh - var(--tk-topnav-h, 76px));
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  /* 右半区底部安全渐隐，避免极矮视口下硬切 MacBook */
  .s2-sticky::after {
    content: "";
    position: absolute;
    left: 42%;
    right: 0;
    bottom: 0;
    height: 80px;
    background: linear-gradient(180deg, rgb(0 0 0 / 0), #000);
    pointer-events: none;
    z-index: 4;
  }
  ```
- `.s2-c`：改为 `position: relative; width: 1920px; height: 780px; flex: none; transform: scale(var(--z)); transform-origin: center center;`（移除原先可能算出负数的 `top: calc((100vh - 1156px * var(--z)) / 2)`、`margin-left: 50%` 和负 `margin-bottom`）。

### 3.3 收紧内部垂直节奏（1920×780 设计画布坐标）
- `.s2-h`：`left: 179px; top: 36px;`（保持原字号 `62.638px`、行高 `76.21px`）
- `.s2-ctl`：`left: 179px; top: 214px; z-index: 5;`（与大标题及首张卡片严格左对齐）
- `.s2-deck`：`left: 0; top: 0; width: 1920px; height: 780px;`
- `.s2-macro`：`left: 800px; top: 72px; width: 1120px; height: 776px;`（右边缘对齐 `1920px`）
- `.s2-hair`：`left: 664px; top: 556px; width: 524px;`（对准 Tokkey 硬件接口与前排卡片中心）
- `.s2-glow`：`left: 1240px; top: 468px;`

### 3.4 MacBook 图片多边纯黑渐隐（消除原图 92% 处底部渲染硬边）
- 移除 `.s2-macro img` 上原有的 `mask-image` / `mask-composite`（保留 `mix-blend-mode: screen;`），改在 `.s2-macro::after` 叠加纯黑渐变遮罩：
  ```css
  .s2-macro::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      linear-gradient(90deg, #000 0%, rgb(0 0 0 / 0) 32%),
      linear-gradient(180deg, #000 0%, rgb(0 0 0 / 0) 24%),
      linear-gradient(0deg, #000 0%, #000 13%, rgb(0 0 0 / 0.65) 21%, rgb(0 0 0 / 0) 34%);
  }
  ```

### 3.5 JS 卡组几何、悬停与卡片描边微调
- `SETS` 更新为：
  - 16GB：`{ order: ['q9', 'mc', 'q35'], x: 179, y: 318, dx: 170, dy: 44 }`
  - 48GB：`{ order: ['q27', 'q35', 'mc', 'fl', 'q122'], x: 179, y: 318, dx: 100, dy: 24 }`
- `FAN` 更新为：`{ x: 400, y: 96 }`
- `place()` 中让位偏移改为：`x + aside * 90, y + aside * 28`
- 悬停抬升微调为 `.s2-card.s2hov .s2-in { --s2-lift: -56px; --s2-sc: 1.08; }`（避免悬停时遮挡上方 `16GB / 48GB` 按钮）
- `.s2f, .s2d` 边框从 `#dcdcdc` 调整为 `1px solid var(--s2-border)`（`rgb(255 255 255 / 0.18)`），叠加顶部微高光 `box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14), 0 4px 64px #000;`。

## 4. 移动端与平板端（`@media (max-width: 1023px)`）
- `.s2-sticky`：`position: static; height: auto; display: block;`
- `.s2-sticky::after`：`display: none;`（或仅在 `@media (min-width: 1024px)` 内定义）
- `.s2-c`：`padding: calc(var(--tk-topnav-h, 56px) + 40px) 24px 64px;`（保证小屏下标题不贴导航栏）
- `.s2-ctl`：`position: static; margin-top: 24px; justify-content: flex-start;`

## 5. 验收与检查
1. 改完后运行 `pnpm preview:check` 和 `pnpm theme:check`，确保全部通过。
2. 在本地预览 `http://127.0.0.1:4173/` 检查以下视口：Windows 矮屏（`1528×698`、`1280×680`）、MacBook（`1440×860`）、标准桌面（`1920×1080`）和移动端（`390×844`）：
   - 顶部导航栏与大标题零重叠，上方留白舒适；
   - 大标题、320px 卡片与右侧 MacBook 保持原始尺寸，MacBook 紧贴屏幕右边缘；
   - MacBook 顶部与底部柔和淡入纯黑，无任何水平裁切硬边；
   - `16GB / 48GB` 按钮与大标题严格左对齐，已移除 `YOUR MAC` 和 `Scroll...` 文案；
   - 滚动过半自动切换 16GB/48GB、悬停抽卡与点击翻面等交互全部正常。
