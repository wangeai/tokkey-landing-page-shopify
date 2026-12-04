# tokkey-landing-page-shopify

Tokkey 官网的 Shopify 主题源码，基于 Horizon 4.5.0，包含定制首页、Software、About、Blog、Docs、FAQ 和定金页。

**本次设计迭代基线是 `master`。** 最初从 `b306e2f` 开始，交付时同步至 `7321886`，保留前端最新的工程文章与基准说明修改。交付分支为 `design/homepage-redesign-2026-12-04`；请通过 PR 审查，由工程师决定合并与 Shopify 发布。

本轮设计变更、预览步骤、截图及已知问题见 [前端交接说明](docs/design-handoff-2026-12-04.zh-CN.md)。

## 设计师从这里开始

阅读 [中文设计迭代工作流](docs/design-workflow.zh-CN.md)。可以直接通过「网页预览 → 对话修改 → 检查 → GitHub 审查」迭代，Figma 按需要使用。

## 不需要 Shopify 权限的设计预览

已加入读取现有 Liquid 源码的本地预览。页面目录：`http://127.0.0.1:4173/__preview/`；首页：`http://127.0.0.1:4173/`。

```powershell
pnpm install --frozen-lockfile
pnpm preview:sync
pnpm preview
```

第一次运行 `preview:sync` 下载公开的补充素材；已缓存后不必重复下载。修改页面、样式或动效文件后，浏览器会自动刷新。停止服务后地址不可访问，重新运行 `pnpm preview` 即可。

预览包括首页、Software、About、Blog、Docs、FAQ、工程文章和仓库的定金页模板。商品后台、表单提交、购物车和付款没有接入。公开网站当前的商品页与仓库的 `product.deposit` 模板不同，预约页预览不能代表当前线上商品页。详见 [预览说明](preview/README.md)。

## 连接 Shopify 的真实主题预览

需要 Node.js 22.12 或更高版本、pnpm、Git，以及有主题访问权限的 Shopify 账号。项目开发工具不会加入访客网页的运行依赖。

```powershell
pnpm install --frozen-lockfile
pnpm theme:check
pnpm theme:dev --store YOUR-STORE.myshopify.com
```

将 `YOUR-STORE.myshopify.com` 替换为公司提供的商店域名。首次预览按 Shopify CLI 提示完成账号授权；不要把密码或访问令牌提交到仓库。CLI 会输出本机预览地址和可分享的预览链接。默认使用开发主题，不要传入线上主题 ID 或 `--allow-live`。

这是 Shopify Liquid 主题，不能通过双击 HTML 或普通静态服务器完整运行。商店页面、商品、模板绑定和 Shopify 后台 Files 也需要存在；GitHub 中的主题源码不包含全部店铺内容。

## 页面入口

| 内容 | 入口或主要文件 |
| --- | --- |
| 首页 | `templates/index.json` → `sections/tokkey-landing.liquid` |
| Software | `templates/page.software.json` → `sections/tokkey-software.liquid` |
| About | `templates/page.about.json` → `sections/tokkey-about.liquid` |
| Blog / Docs / FAQ | 对应的 `templates/page.*.json` 和 `sections/tokkey-*.liquid` |
| 定金页 | `templates/product.deposit.liquid`、`templates/product.deposit2.json`，实际使用哪个模板需在商店确认 |
| 共享外壳、导航、页脚 | `layout/tokkey.liquid`、`snippets/tokkey-topnav.liquid`、`snippets/tokkey-footer.liquid` |
| 样式与交互 | `assets/tokkey.css`、`assets/tokkey-*.js`，以及对应 Liquid 文件中的样式 |

修改前遵守 [AGENTS.md](AGENTS.md)。源码与线上是否一致、GitHub 分支是否自动同步 Shopify，均由工程师确认。
