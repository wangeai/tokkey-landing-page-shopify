# Codex 任务单：重构首页技术架构与硬件原理板块（三屏叙事）

请严格遵守仓库根目录 `AGENTS.md`，并在当前设计分支 `design/website-redesign` 上完成以下改动。
完整视觉、交互、SVG 与动效参考见同目录的 **`tokkey-tech-redesign-v8-final.html`**（注意：参考文件中的 `<header class="tk-topnav">` 仅用于独立预览外壳，**不要覆盖**仓库现有的 `snippets/tokkey-topnav.liquid`）。
底部硬件收口卡所需的新版透明底硬件图见同目录的 **`tk-dp-key-new.webp`**（`626 × 509` RGBA 透明底 WebP，可放入 Shopify `assets/` 目录；若仓库已有设计师导出的更高清原生透明底 PNG/WebP，可直接替换同名引用）。

---

## 1. 改动范围与红线

### 本次修改范围
- **首页技术区三屏结构**（位于 `sections/tokkey-landing.liquid` 及其拆分 `snippets/` 与 `assets/`）：
  1. **第一屏（保留并微调文案）**：`tokkey-coordinated-ai` / `.c6-sec`（MacBook 主板硬件协同图）
  2. **第二屏（新增）**：`.bp-sec`（`#tf-blueprint`）— `What TokenFlow [ENGINE] does on every token.` 系统架构蓝图 + 右侧 3 张硬件风格联动卡片
  3. **第三屏（重构整合）**：`.tf-sec`（`#tokenflow-engine`）— `Downloadable isn’t runnable. TokenFlow [METAL] makes it native.` 3-Tab 交互实验区 + 折叠式原始基准数据抽屉 + 底部 `Why not just [$ pip install ▌] software?` 硬件收口条
- **精简与吸收的旧板块**：原 `snippets/tokkey-hw-why.liquid` 中冗长的 5 行对比表（含不严谨的 `On the key's own die`）及独立的 `Same Mac, different engine` 基准屏**不再单独保留**；其核心信息（`$ pip install` 动效胶囊、`Already happy with Ollama? Keep it.`、全量 M5 Pro 实测数据、GGUF 诚实短板披露及原始测试条件抽屉）已全部无损融合至第三屏中。

### 严格禁止（红线）
- **禁止修改**：顶部导航栏（`snippets/tokkey-topnav.liquid`）、首屏 Hero、首页模型卡片板块（`tokkey-bigger-models` / `.s2-sec`）、页脚及其他非技术板块。
- **零外部框架依赖**：100% 纯原生 HTML + Scoped CSS 变量 + 内联 SVG + 原生 Vanilla JS（不引入 React、Tailwind、Chart.js 或第三方动画库）。
- **科学性与工程事实红线（严禁篡改或夸大）**：
  - 所有 AI 推理计算均原生运行在宿主 Mac 的 Apple Silicon GPU 与统一内存上；Tokkey USB-C 硬件仅用于交付 Apple Silicon Metal 内核库与离线设备身份，**绝不宣称**“外置芯片提供算力”或“调度运行在 USB Key 裸片上（on the key's own die）”。
  - Tab 02 指标必须使用 **`Staged`**（副标 `Loaded ahead of Layer N+1`），**不得写** `Zero stall`（因 50% 内存预算下 Decode 保留率为 `72.1%`，异步预取隐藏的是大部分 I/O 延迟而非绝对零停顿）。
  - Tab 03 必须完整保留 GGUF 诚实短板说明（`Where we lose: Kapitsa decodes faster on GGUF (73.8 vs. 67.3 tok/s)`）以及底部折叠抽屉内的量化格式差异说明。
  - 所有实测基准数字均锚定 **Apple M5 Pro（48 GB 统一内存）· `Qwen3.6-35B-A3B`**，严禁修改数值。

---

## 2. 全局字体与样式变量规范

- **统一字体体系**：全页正文、标题与所有内联 SVG 内的文字统一使用 **`Inter`**（加载字重 `300, 400, 500, 600, 700`），开启光学字形优化：
  ```css
  --tf-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif;
  --tf-mono: 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11';
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  ```
  - `--tf-mono` 仅用于 `$ pip install` 终端胶囊、内联胶囊文字（`ENGINE`、`METAL`、`RESIDE · PREFETCH · DISPATCH`）、Tab 编号（`01`/`02`/`03`）及等宽对齐数字（`font-variant-numeric: tabular-nums`）。
- **核心颜色 Token**（建议挂载在技术区外层容器作用域内）：
  - `--tf-bg: #000000`
  - `--tf-green: #4abe18` / `--tf-green-2: #9cf27a`
  - `--tf-red: #f25f5c`（仅用于 Tab 02 `Standard mmap` 阻塞态与 `$ pip install` 红色删除线）
  - `--tf-ink: #f5f5f7` / `--tf-muted: #98989f` / `--tf-line: rgba(255, 255, 255, 0.085)`
- **锚点避让顶部固定导航**：对带 `id` 的 `<section>` 设置 `scroll-margin-top: calc(var(--tk-topnav-h, 76px) + 12px);`。
- **统一大标题模板（`.tk-display`）**：对齐首屏“Run bigger AI models on the memory you already have”的轻灰（`#808080`, weight `300`）与纯白粗体（`#fff`, weight `600`）节奏，`clamp(32px, 3.15vw, 58px)/1.18`，`letter-spacing: -0.034em`，句末绿色句点 `.tk-dot`（`#4abe18`）。

---

## 3. 分屏详细实现规范

### 3.1 第一屏：`tokkey-coordinated-ai`（`.c6-sec`）
- **保留原有**：完整保留现有 MacBook 主板图（`tk-cl6-board.webp`）、绿色光晕（`tk-cl6-halo.svg`）、入场与循环动效及 1920px 响应式缩放逻辑。
- **唯一文案修正**：将左上角 `TK / 01 Tokkey` 节点说明统一修正为：
  ```html
  <p>Delivers the TokenFlow engine <br>&amp; Metal kernels.</p>
  ```
  确保与第二、三屏架构表述 100% 一致。

### 3.2 第二屏：系统架构蓝图（`.bp-sec` / `#tf-blueprint`）
- **标题区**：
  - H2（`.tk-display`）：`What`（轻灰）**`TokenFlow`**（纯白粗体）`[微芯片 SVG 图标 + ENGINE]`（`.tk-display__pill--chip`）`does on`（轻灰）**`every token`**（纯白粗体）`.`（绿色句点）。
  - 标题正下方（`.bp-subpill-row`, `margin-top: 18px`）：绿色引导胶囊 **`RESIDE · PREFETCH · DISPATCH`**（`12px`, `height: 30px`）。
- **左右双栏布局（`.bp-grid`）**：`grid-template-columns: minmax(0, 1.54fr) minmax(0, 0.56fr); gap: 22px; margin-top: 32px;`。
- **左栏：工业风系统蓝图（`.bp-frame` + `#bp-svg`, `viewBox="0 0 840 374"`）**：
  - 左侧独立外部设备：**`Tokkey Key`**（含 `Kernel Lib` 与 `Secure ID` + 绿点 LED），通过 `Launch` 虚线箭头接入右侧 `Host Mac · TokenFlow Runtime` 主框体。
  - 主框体内 4 个交互模块（统一使用大字号 `Inter` 正体，无冗余全大写等宽小字）：
    1. `Token Router`（`Predicts Layer N+1 experts`，`data-bp="prefetch"`）→ 虚线流向 `Prefetch Engine`
    2. `Prefetch Engine`（`Streams async from SSD`，`data-bp="prefetch"`）→ 虚线流向 `Memory Scheduler`
    3. `Memory Scheduler`（`Pins hot experts in RAM`，`data-bp="reside"`，含 10 格绿→灰热度柱与 `RAM` / `SSD` 两端标注）→ 虚线流向 `Metal Ops`
    4. `Metal Ops`（`Phase-aware`，`data-bp="dispatch"`，含 3×3 算子矩阵高亮格）
  - 右侧两条外部硬件总线（方向箭头务必严格一致）：
    - `SSD / RAM` → **向左箭头**指向 `Prefetch Engine`（异步读取预取）
    - `Metal Ops` → **向右箭头**指向 `Apple GPU`（原生算子派发）
  - 底部图注（`.bp-frame__cap`）：`Tokkey mounts the kernel library on launch; TokenFlow executes every token loop natively on Apple Silicon.`
- **右栏：3 张硬件风联动卡片（`.bp-rail` / `.bp-card`）**：
  - **视觉样式（无左侧竖条）**：静置态使用清晰的深炭灰渐变表面（`linear-gradient(180deg, #131519 0%, #0b0c0f 100%)`）、`border: 1px solid rgba(255, 255, 255, 0.16)`、顶部高光内阴影（`inset 0 1px 0 rgba(255, 255, 255, 0.11)`）；标题右侧配 7px 硬件状态指示灯 `.bp-card__led`（静置态带柔和凹槽环，激活/悬停态亮起 `#4abe18` 绿光并配合卡片微上浮 `translateY(-2px)` 与右上角柔和绿光晕）。
  - **3 张卡片与目标 Tab 一一对应**：
    - `Reside`（`data-bp-card="reside"`, `data-jump-tab="residency"`）→ `Inspect memory matrix ↓`
    - `Prefetch`（`data-bp-card="prefetch"`, `data-jump-tab="prefetch"`）→ `Inspect prefetch pipeline ↓`
    - `Dispatch`（`data-bp-card="dispatch"`, `data-jump-tab="kernels"`）→ `Inspect Metal kernels ↓`
  - **交互规范**：
    - 鼠标悬停/聚焦任一右侧卡片或左侧蓝图模块时，同步高亮对应节点与数据流虚线（其余模块柔和降暗至 `opacity: 0.36`）。
    - **整张 `.bp-card`** 设为可点击（`role="button" tabindex="0"`，底部提示文字用 `<span>` 避免嵌套交互元素），点击或按 `Enter`/`Space` 后平滑滚动至 `#tokenflow-engine` 并自动激活对应 Tab；点击左侧蓝图模块同理。

### 3.3 第三屏：交互式技术实验区 + 原始数据抽屉 + 硬件收口（`.tf-sec` / `#tokenflow-engine`）
- **标题与导语**：
  - H2（`.tk-display`）：`Downloadable isn’t runnable.`（轻灰）**`TokenFlow`**（纯白粗体）`[METAL 胶囊]` **`makes it native`**`.`（绿色句点）。
  - 导语（`.tk-lede`）：`max-width: 780px; text-wrap: balance;` 自然排成匀称 2 行：`Free runners stop at loading weights. TokenFlow co-designs memory residency, async prefetch, and Metal kernels so 35B+ MoE models stay responsive on unified memory.`
- **3-Tab 头部（`.tf-tabs`）**：
  - `01 Budgeted Residency` / `02 Lookahead Prefetch` / `03 Phase-Aware Kernels`
  - 标题字号 **`19px` 半粗体（`font-weight: 600`）**，编号 `14px`，内边距 `26px 34px`；支持 `ArrowLeft` / `ArrowRight` 键盘切换。
- **双栏实验面板（`.tf-panel`）**：`grid-template-columns: minmax(0, 1.42fr) minmax(0, 0.92fr); min-height: 468px;`；左侧 `.tf-vis` 无冗余双层嵌套边框，右侧 `.tf-info` 采用开放式无框 KPI 排版（仅用细竖线分隔两项 KPI，`white-space: nowrap` 防折行）。
  - **Tab 01 (`Budgeted Residency`)**：
    - 切换器：`Full Residency` vs `50% Memory (RGE=0.5)`（默认激活 `0.5`）。
    - 左侧：8 张舒展专家卡片（4×2 网格：`E1`–`E4` 驻留 `RAM`，`E5`–`E8` 按需 `SSD`）+ 中间绿色虚线预算分割线；右上提示 `Top 50% in RAM · cold experts on SSD`。
    - 右侧：`Prefill retained` `96.1%`（`2,716.86 tok/s`）、`Decode retained` `72.1%`（`82.19 tok/s`）+ 两条吞吐对比条（基准 `2,828.12` / `114.03 tok/s`）+ 两句精炼原理解释。
  - **Tab 02 (`Lookahead Prefetch`)**：
    - 切换器：`TokenFlow Lookahead`（默认）vs `Standard mmap`。
    - 左侧：`viewBox="0 0 560 250"` 三轨大字号时序图（`Router` / `SSD I/O` / `GPU`），3 层清晰节拍（`Layer N / N+1 / N+2`）；`Prefetch N+1` 严格在 `Layer N+1` 启动前完成并接入左边缘；切换至 `Standard mmap` 显示红色 `GPU stall` 与 `Page-in`。
    - 右侧：KPI 1 `Pipeline mode`（`Parallel` / `Serial`）、KPI 2 `Layer handoff`（**`Staged`** `Loaded ahead of Layer N+1` / `Blocked` `Waits on SSD read`）+ 两句精炼原理解释（无多余底部重复段落）。
  - **Tab 03 (`Phase-Aware Kernels`)**：
    - 切换器：`Prefill Phase`（默认）vs `Decode Phase`。
    - 左侧：2 列 `Phase Router` → `Prefill Metal Kernel`（`Tile-fused GEMM · High throughput`） / `Decode Metal Kernel`（`Vectorized GEMV · Low latency`）SVG 路由图（`viewBox="0 0 560 156"`）+ 下方 M5 Pro 48 GB 实测对比柱状图（Prefill：`2,828.12` vs `2,556.90` vs `2,241.20`；Decode：`114.03` vs `92.06` vs `108.00`）。
    - 右侧：KPI 1 `2,828`（Decode 为 `114.0`）、KPI 2 `+26.2%`（`vs Lily · +10.6% vs mlx-vlm`；Decode 为 `+23.9%`，`vs mlx-vlm · +5.6% vs Lily`）+ 原理解释 + 底部诚实 GGUF 短板注脚（`2.24× faster prefill vs. Kapitsa (2,314 vs. 1,031 tok/s). Where we lose: Kapitsa decodes faster on GGUF (73.8 vs. 67.3 tok/s).`）。
- **折叠式原始测试条件抽屉（`<details class="tf-raw">`）**：
  - 默认折叠，置于 `.tf-stage` 最底端。展开后左侧列出硬件/量化格式/RGE=0.5/部署边界 4 条透明说明，右侧展示完整 5 行原始数据表（`TokenFlow affine`、`mlx-vlm`、`Lily`、`TokenFlow GGUF Q4`、`Kapitsa same GGUF`）。
- **底部硬件收口卡（`<aside class="tf-keystrip">`）**：
  - `margin-top: 72px; grid-template-columns: 350px minmax(0, 1fr);`
  - 左侧展示台：暗色径向底座 + 透明底硬件图 **`tk-dp-key-new.webp`**（`width: 244px`，悬停微上浮放大）。
  - 右侧内容区（`padding: 48px 56px 44px; gap: 36px`）：
    - 标题：`Why not just` + 终端胶囊 `$ <s>pip install</s><i></i>`（红色删除线 + 绿色呼吸光标，最低保持 `opacity: 0.16` 不完全熄灭）+ **`software?`**
    - 导语：**`Already happy with Ollama? Keep it.`** `Tokkey is for the models that don’t fit in your memory—or the ones that barely fit and stall. Your Mac still does the math; the key delivers the engine.`
    - 三列价值支柱（`Plug-in kernel library` / `One key, every Mac` / `Hardware-bound privacy`）+ 底部链接 `Read the TokenFlow architecture deep dive →`（指向 `/pages/blog`）。

---

## 4. 响应式、无障碍与上线前验收清单

- **响应式断点**：
  - `<= 1180px`：`.bp-grid`、`.tf-panel`、`.tf-keystrip` 转为单列堆叠；`.bp-rail` 转为 3 列横排。
  - `<= 1023px`：`.bp-rail`、`.tf-tabs`、`.tf-raw__body`、`.tf-pillars` 转为单列；`.bp-frame__stage` 支持横向安全滚动（`.bp-svg` `min-width: 620px`）；`.tf-matrix` 转为 2 列（2×4）。
  - `<= 480px`：收紧 `.tf-kpis` 间距至 `16px`，`.tf-kpi__val` 缩放至 `clamp(24px, 7vw, 32px)` 防溢出。
- **减弱动画（`prefers-reduced-motion: reduce`）**：关闭所有虚线流动、光标闪烁与过渡动效；首屏 `.c6-sec` 直接展示 `.done.lit` 终态。
- **验收检查项**：
  1. 桌面端（1440px / 1920px）与移动端（375px / 390px）均无横向滚动条、无文字折行溢出、无顶部导航遮挡。
  2. 第二屏悬停/聚焦任意卡片或蓝图节点，两侧同步高亮；点击整张卡片或按回车键准确平滑滚动并切至第三屏对应 Tab。
  3. 第三屏三个 Tab 及其内部状态切换器（`RGE=1.0/0.5`、`TokenFlow/mmap`、`Prefill/Decode`）所有数字、进度条、SVG 路径与文案同步更新无报错。
  4. 折叠抽屉默认闭合，展开/收起正常；`tk-dp-key-new.webp` 边缘无黑边或白边，与暗色底座自然融合。
  5. 检查全页字体渲染，确认正文与 SVG 均为 `Inter`，无遗留外部框架依赖。
