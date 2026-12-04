# 首页设计交接

交付分支：`design/homepage-redesign-2026-12-04`。PR 以 `master` 为基线供前端审阅，
不自动合并或发布 Shopify。设计最初基于 `b306e2f`，交付同步至 `7321886`，保留了
上游工程文章、Blog / Docs 标题及基准说明的更新。

## 本轮最终效果

- 移除旧图片首屏，以分层产品 Hero 开始；中央 CTA 改为绿色 `Deposit Now`。
- 模型卡片增加导航避让、响应式两屏留白、首屏底部渐隐；保留内存切换、滚动切换、
  拖拽、自动轮播、悬停和翻面；取消全页滚轮拦截，减少 Hero 重复布局计算。
- 游戏案例删除顶部标签及重复介绍；保留“1,500+ 行、单文件、无依赖”，
  对比表精简为四行，明确本机处理、准备完成后离线使用及无按 token 计费的 API 费用。
- 移除尚无素材的视频占位屏、旧硬件拆解、旧调度框图 / Full-Half 面板及独立软件对比屏。
- 技术区保留主板协同动画，接入 TokenFlow 系统蓝图、三组交互实验、原始基准抽屉及硬件说明。
  计算在宿主 Mac 执行；Key 交付内核库与离线身份。保留 GGUF decode 短板与量化格式差异。
- 付定金板块移到 `Pay once. Not per token.` 正上方。

## 前端如何打开设计

从本分支获取代码，在仓库根目录使用 Node.js 22.12+、pnpm 11.25.0：

```sh
pnpm install --frozen-lockfile
pnpm preview:sync
pnpm preview
```

打开 `http://127.0.0.1:4173/`；技术区锚点为 `/#tf-blueprint`，其他页面目录为 `/__preview/`。
这是启动服务者电脑上的本地地址，不能作为远程共享链接。前端在自己的电脑运行即可预览。
`preview:sync` 从公开官网补齐 11 项素材，缓存不提交 Git。浏览器检查默认使用已安装的 Edge；
如需 Chrome，设置 `PREVIEW_BROWSER=chrome`。Google Fonts 与 YouTube 仍需联网。

`preview/`、`docs/`、`_design_handoff/` 和开发依赖是审阅辅助，不应作为 Shopify 主题运行文件上传。
正式变更位于 `sections/`、`snippets/` 及 `assets/`；没有调整商家保存配置或商品变体。

## 设计源文件与截图

- [模型卡片任务与实现说明](../_design_handoff/home-model-cards/IMPLEMENTATION-model-cards.md)
- [技术区任务与实现说明](../_design_handoff/home-technical-sections/IMPLEMENTATION-technical.md)
- [桌面首屏，1440px](design-review/home-desktop-1440.png)
- [手机首屏，390px](design-review/home-mobile-390.png)
- [桌面系统蓝图，1440px](design-review/blueprint-desktop-1440.png)
- [手机技术实验，390px](design-review/lab-mobile-390.png)
- [桌面内存实验，1440px](design-review/residency-desktop-1440.png)
- [桌面付定金与费用对比衔接，1440px](design-review/deposit-cost-desktop-1440.png)

原始 HTML 原型和高清透明 PNG 保存在 `_design_handoff/`；仅供视觉参考，未把独立原型的导航、
演示占位和自动滚动脚本带入主题。

## 验证与上线边界

交付前重新运行 `pnpm preview:check`、`pnpm theme:check`、JavaScript 语法检查与
`git diff --check`，具体结果同时写在 PR 中。

目前已知 Theme Check 有 2 个既有 ParserBlockingScript 错误，位于
`templates/product.deposit.liquid:17`、`:22`。第一个外部脚本输出被后续内联代码立即使用，
不可仅加 defer；需要结合 Shopify Files 中的完整脚本审阅。当前 61 个警告包含保留历史
snippets 产生的 3 条未引用提示，未通过忽略规则掩盖结果。

尚需前端确认：

- Shopify 真实主题渲染、Shopify Files、商品实际模板绑定、表单、购物车与支付；本地预览不执行交易。
- 预约页本地使用仓库旧 `product.deposit` 模板，与线上当前商品页不同。
- 跨浏览器 / 真机性能、实际模型兼容范围，以及价格、许可与技术营销文案的最终确认。
- 游戏案例使用预置源码播放构建过程，属于交互演示，不是网页现场调用 125B 模型的实测。
- 费用计算器保留原型价格示例，尚未校验为当前各服务的实际报价。
- 未部署 Shopify；由前端负责人确认分支同步关系、完成审查后决定合并与发布。
