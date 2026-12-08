# 首页技术区交付说明

本次按 `HANDOFF-homepage-technical.md` 和所附最终 HTML 接入当前设计分支。
原附件 `tokkey_homepage_technical_architecture_final.html` 在此目录存为任务单引用的
`tokkey-tech-redesign-v8-final.html`。原始高清透明 PNG 另存为 `tokkey-key-original.png`。

## 页面组成

1. 保留 `tokkey-coordinated-ai` 的主板图片、视频、光晕、缩放和循环逻辑；修正 Tokkey
   节点文案，技术标题统一使用 Inter，并让减弱动画模式直接进入 done/lit 终态。
2. 用 `tokkey-technical` 替换首页对 `tokkey-hw-inside` 的渲染：系统蓝图、三张联动卡片、
   Residency / Prefetch / Kernels 三个实验、原始数据抽屉及硬件收口条。
3. 原 `tokkey-hw-inside`、`tokkey-hw-why` 文件仅作历史参考，不在首页渲染；旧裸片调度
   框图、Full/Half 面板和独立软件对比屏不会显示。现行技术表述以新组件为准。

## 工程接入

- `snippets/tokkey-technical.liquid`：正式模板和单个 `{% stylesheet %}`；所有导入样式与
  自定义变量均限定在 `.tokkey-technical`，没有带入原型导航、全局 reset 或第一屏替代动画。
- `assets/tokkey-technical.js`：沿用当前主题的原生 custom element 模式；实例内查询，
  AbortController 清理监听，IntersectionObserver 暂停离屏装饰动画，断开后可重复连接。
- `assets/tk-dp-key-new.webp`：直接提取原型内嵌的 626×509 RGBA WebP，39,558 字节，
  保留透明通道，没有重绘或用白底素材代替。
- 初始八张专家卡片在 Liquid 中输出；Tab 使用 roving tabindex、hidden 面板和方向键 /
  Home / End；蓝图节点、整张卡片支持 Enter / Space 跳转，焦点转至对应 Tab。
- 三组 KPI 具有各自的 live region。手机允许蓝图在自身容器内横向滚动，其余内容不溢出。
- 保留交接文件所有基准数值、格式差异和 GGUF decode 短板说明；没有重新测量模型性能。
- 架构文章入口按交接要求使用站内 `/pages/blog`。

## 验证结果

- `pnpm preview:check`：退出码 0；16 个页面视图、12 项交互全部通过。
- 专项浏览器检查：1440×1000、1920×1080、375×812、390×844；蓝图高亮、卡片和 SVG
  节点跳转、所有开关及数值、键盘 Tab、抽屉、图片、减弱动画和重复连接全部通过。
- 已与所附 HTML 的蓝图和实验区截图对照，并检查手机预取图、原始数据表及硬件图边缘。
- `pnpm theme:check`：退出码 1；2 个错误、61 个警告。两个错误仍为
  `templates/product.deposit.liquid:17` / `:22` 的既有 ParserBlockingScript。
  相比本次修改前的 60 个警告，新增 1 条来自保留历史 `tokkey-hw-inside` 的 OrphanedSnippet；
  新组件没有报告问题。没有修改检查配置或隐藏既有结果。
- `node --check` 和 `git diff --check` 通过。

本次仅本地预览，未部署 Shopify，也未提交或推送 GitHub。Shopify 店内实际渲染尚待前端验收。
