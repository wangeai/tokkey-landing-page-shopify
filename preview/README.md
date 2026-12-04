# Tokkey 本地设计预览

无需 Shopify 账号、店铺权限或 GitHub 写入权限。预览读取当前仓库，不改变线上网站。

## 打开和启动

- 首页：<http://127.0.0.1:4173/>
- 页面目录：<http://127.0.0.1:4173/__preview/>
- 页面里按 `Alt + P` 返回目录。

在仓库根目录运行：

```powershell
pnpm install --frozen-lockfile
pnpm preview:sync
pnpm preview
```

`preview:sync` 下载 11 项公开的补充素材，存放在被 Git 忽略的 `preview/.cache/media/`。当前已全部缓存，不需要每次启动都重新下载。仓库内已有的图片、字体、开盖动画帧和脚本直接从 `assets/` 读取。

本机服务需保持运行。修改 `sections/`、`snippets/`、`assets/` 等源文件后，浏览器自动刷新。也可以直接 `node preview/server.mjs` 启动，或传入 `--port 4174` 使用其他端口。

## 覆盖范围

| 页面 | 地址 | 来源 |
| --- | --- | --- |
| 完整首页 | `/` | `templates/index.json` 及其 section/snippet |
| Software | `/pages/software` | `templates/page.software.json` |
| About | `/pages/about` | `templates/page.about.json` |
| Blog | `/pages/blog` | `templates/page.blog.json` |
| Docs | `/pages/docs` | `templates/page.docs.json` |
| FAQ | `/pages/faq` | `templates/page.faq.json`，含保存的问答 |
| 工程文章 | `/pages/running-large-moe-models-faster-on-mac` | 对应 JSON 模板及 section |
| 定金页模板 | `/products/tokkey-deposit-reservation` | 仓库 `templates/product.deposit.liquid` |

设计最初以 `origin/master` 的 `b306e2fc860dab7780087d97d56e0e9f35609e02` 为基线，交付分支为 `design/homepage-redesign-2026-12-04`，交付时同步 `master` 的 `7321886`。最初使用旧 `main` 导致内容缺失的问题已纠正。初始还原时曾逐页对照公开官网；当前首页已进行设计迭代，不能再将其视为线上页面的完全复制。

公开网站用于补齐视频及 Files 资源地址，不把线上源码覆盖进仓库。2026-12-03 核对时，公开预约页使用 Horizon 商品页外观，与仓库保留的 `product.deposit.liquid` 不同。本地定金页用于审阅该模板，不代表当前线上商品页。工程文章所有标题对应，页面高度仍有约 92px 差异，需要单独排查；不能将这些页面宣称为完全一致。

购买入口只跳转到本地提示页面，表单提交被拦截，不执行真实业务。YouTube 播放器和 Google Fonts 仍需要联网；其他已缓存媒体从本地提供。

## 实现与交接

- `render.mjs` 通过 LiquidJS 读取模板组成、商家保存的主题设置和翻译；仅将 Shopify 的 schema/doc/style 作者标签适配为本地可渲染内容。
- CSS 与 JavaScript 直接来自当前主题源文件；设计修改保存在主题中，预览适配器负责本地渲染。
- `server.mjs` 提供本地页面、媒体范围请求和自动刷新；仅监听 `127.0.0.1`。
- `client.js` 只提供预览刷新和业务提交拦截，不属于正式主题。
- `sync-media.mjs` 记录补充媒体的来源；可用 `pnpm preview:sync` 在其他电脑重新下载。
- 完成视觉设计后，工程师审查实际变更的主题文件；`preview/` 是辅助工具，不需要上传到 Shopify 主题资源中。

这是面向 Tokkey 定制页面的视觉预览适配层，不是完整 Shopify 模拟器。新增 Shopify 服务端标签或商品业务前，需要扩展适配或回到真实开发主题验证。

## 验证

运行服务后执行：

```powershell
pnpm preview:check
```

另外可运行 `node preview/compare-live.mjs`，逐页比较线上与本地的标题、板块和页面高度，并保存首页桌面/手机截图到 `preview/.cache/live-comparison/`。页面可运行的检查不能代替这一版本一致性检查。

检查工具使用已安装的 Microsoft Edge，无需下载浏览器。可通过环境变量 `PREVIEW_BROWSER=chrome` 选择 Chrome，或用 `PREVIEW_URL` 指定预览地址。

已验证桌面 1440×1000 与手机 390×844 的 8 个页面：HTTP 正常、未发现缺图、未捕获脚本运行错误、未发现横向溢出。已检查模型切换、价格滑块、影片弹层开关、Blog 分类筛选、FAQ 展开及本地购买拦截。截图与 JSON 检查报告保存在 `preview/.cache/checks/`。

尚未通过 Shopify 验证商品模板绑定、购物车、支付、商店 App 或运营后台配置。
