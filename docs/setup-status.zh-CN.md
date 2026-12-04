# 项目准备与交付记录

## 当前交付状态（2026-12-04）

- GitHub 连接账号 `fuziyi314` 已确认拥有仓库写入权限。
- 交付分支：`design/homepage-redesign-2026-12-04`，设计内容与检查说明见
  [前端交接说明](design-handoff-2026-12-04.zh-CN.md)。
- 已完成首页设计迭代和本地预览工具；Shopify 真实店铺、支付与模板绑定仍待工程师验证。
- 下文保留初始准备时的历史记录，其中旧权限、旧分支与“尚未修改页面”描述不代表当前状态。

## 初始准备历史

日期：2026-12-03（America/Los_Angeles）。

## 基线纠正

已确认仓库默认的 `main` 为旧版本，本次设计应基于 `origin/master` 的 `b306e2fc860dab7780087d97d56e0e9f35609e02`（`reduce image size for mobile`）。当前已创建并切换到 `design/website-redesign`，保留本地预览工具和文档。首页缺失的四个硬件板块与新版开盖动画已恢复。首页、Software、About、Blog、Docs、FAQ 的标题及桌面页面高度与线上一致。下文 `a79d93d` 和旧分支名称是首次准备时的历史记录，不应作为后续设计基线。

预约页仍是仓库的旧定金模板，工程文章有约 92px 页面高度差，均没有宣称与线上完全一致。更详细的源页面、截图和比较数据位于 `preview/.cache/live-comparison/`。

## 已完成

**后续更新：已建立无需 Shopify 授权的本地设计预览。** 首页地址为 `http://127.0.0.1:4173/`，页面目录为 `/__preview/`。已缓存 11 项补充素材，并检查 8 个页面的桌面与手机版。关键交互通过检查；详见 [预览说明](../preview/README.md)。下文的 Shopify 权限要求仍适用于连接真实商店。

- 从 `https://github.com/wangeai/tokkey-landing-page-shopify` 下载完整仓库与版本历史。
- 基线：`a79d93d1bca1c402cf72badd0565702c67ce0199`，来自 `main`。
- 创建本地分支：`design/website-redesign-setup`。
- 安装并锁定项目开发工具 `@shopify/cli` 5.2.0，验证版本命令成功；依赖安装成功。
- 增加预览、主题检查命令，中文设计工作流、页面地图和 PR 模板；补充本地依赖与认证文件的忽略规则。
- 本轮没有修改主题页面、样式、交互、购买流程或商家配置。准备文件尚未 commit 或 push。

## 检查结果

执行 `pnpm exec shopify theme check --output json`，退出码为 1：原主题报告 **2 个错误、58 个警告**，不是检查通过。

两个错误都属于 `ParserBlockingScript`，位于 `templates/product.deposit.liquid` 的第 17、22 行。第 17 行脚本定义的 `window.TK_BODY` 会被后面的内联脚本立即使用，不能只给它添加 `defer`，否则可能破坏定金页。需要工程师结合 Shopify Files 中的完整脚本审查执行顺序。

警告包括设置默认值与选项不一致、远程资源、未引用 snippet、文档参数与 CSS 作用域等，保留现状供后续分类处理。上述主题源文件本轮均未修改。

`git diff --check` 通过。未执行浏览器、真实商品、购物车和支付检查：尚未提供 Shopify 店铺地址与主题授权，也没有可用的真实页面预览。

## 下一步需要的外部条件

1. 当前 GitHub 连接报告仓库权限为 `pull: true`、`push: false`。公司需分别确认账号 Write 权限和连接授权，之后才能通过该连接推送与创建 PR。
2. 工程师提供 Shopify 店铺地址与必要的主题权限，使用开发主题或未发布主题建立预览。
3. 工程师确认仓库与线上基线、页面/商品模板绑定、Files 素材和自动同步关系。

准备好后，从仓库根目录运行：

```powershell
pnpm theme:dev --store YOUR-STORE.myshopify.com
```

按实际输出打开预览，再开始视觉改版。没有商店权限时仍可讨论页面结构、整理参考和设计要求；如需另做独立静态原型，应标明其与 Shopify 真实预览的差异。
