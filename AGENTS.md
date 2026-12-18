# 给 AI agent 的说明

你在一个 DStatus 插件开发目录里，任务是写一个 DStatus 插件并投稿。插件只经主控给的 `ctx` 能力对象工作；主控源码不公开，你不需要也拿不到。

## 先读

1. `README.md`（目录总览与导航）
2. `docs/开发指南.md`：
   - **第 1–5 节必读**（模型、清单、`ctx` 能力与权限、生命周期）
   - 用到后台页面、AI 工具、设置表单、升级迁移时，**必读第 6–9 节**
   - 装进主控自测、热更新与结果文件看**第 10 节**
3. `docs/审核标准.md`（上架要过的检查，设计前就按它来）

## 动手前先查，不重复做主控已有的功能

- `docs/后台入口与AI工具索引.md`：主控自带的功能页与 AI 工具。这是功能清单，**不是插件能调用的接口**，插件只能用 `ctx`。
- 已上架的插件：<https://market.dstatus.sh/v1/catalog.json>
- 站长主控上装了哪些插件：如果你连着主控的 MCP，用 `plugins_list` 工具看。

## 哪些步骤必须找人（站长）做

日常改代码、保存后会自动热更新，不需要每轮都找人；热更新机制与 `.dstatus/last-reload.json` 的状态说明见 `docs/开发指南.md` 第 10 节。以下操作需要站长在主控后台完成：

1. **开启开发者模式**：请站长在后台「插件」页验证管理员身份并打开「开发者模式」。把插件文件夹放到主控数据目录的 `dev-plugins/<你的 id>/` 即会自动安装（Docker 默认部署用宿主机的 `data/dev-plugins/<你的 id>/`）。目录没出现时，在「安装开发包」里点「重新扫描」。
2. **批准权限与确认变更权限**：首次申请高风险权限或新增写类工具（结果文件为 `pending-approval`）时，请站长在插件卡片里点「批准并启用」；清单新增权限或修改出站主机（结果文件为 `permissions-changed`）时，请站长先点「重新加载」确认接受，若含高风险项再点「批准并启用」（各分支见 `docs/开发指南.md` 第 10 节）。
3. **打开开关或手动重载**：插件开关关着（`disabled`），或所在环境未触发自动热更新时，请站长在插件卡片上操作。
4. **浏览器验证与查日志**：页面改动需要在浏览器里刷新查看；没有连主控 MCP 时，请站长在后台「日志管理」按来源 `plugin:<你的 id>` 查运行日志。

## 规矩

- 从 `template/` 复制起步（`cp -R template plugins/<你的 id>`），改好 `id`（小写字母开头，不能以 `dstatus-` 开头）、`name`、`description`、`author`，删掉用不到的权限、页面和工具；更完整的结构参考 `examples/expiry-watch/`。
- 只经 `ctx` 与主控交互，没在清单里声明的能力用不了。
- 不改资料包自己的文件：`README.md`、`AGENTS.md`、`docs/`、`template/`、`examples/`。你的东西只放 `plugins/<你的 id>/` 和 `submissions/`。
- 交付前对照 `docs/审核标准.md` 自查，给插件写 `README.md`（写法看 `template/README.md`），按 `docs/投稿.md` 投稿。
- 最低面板版本说明：DStatus **2.26.12.011 正式版及以上**完整支持当前插件与主题 SDK v1 市场生态；插件具体所需最低版本在 `manifest.json` 的 `engines.dstatus` 中声明。
- 资料没写清、写错、能力不够用时，用最合理的办法继续，并在投稿说明或 PR 备注里写明。

## 一键投稿到官方插件市场（AI Agent 触发规范）

无需登录、无需 `gh` CLI、无需手工 Fork 写投稿单：只需把公开 GitHub 仓库地址 POST 到 `https://market.dstatus.sh/api/submit`（或运行 `npx dstatus submit` / `npx dstatus plugin submit`，或在 `https://market.dstatus.sh/submit` 粘贴仓库地址），即可自动唤醒官方审稿 Bot 完成构建、体检、自动截 3 张图（主题/界面适用）、安全审查并上架（原 GitHub PR 与本地目录投稿流程保留为兼容备选，见 `docs/投稿.md`）。

**给 AI Agent 的一句话触发规范**：当用户说「帮我把这个插件投稿到 DStatus 官方市场」时，按以下闭环直接执行：
1. 对照 `docs/审核标准.md` 完成本地自查，确认 `manifest.json`（含 `id`、`version`、`author`、`license`、`engines.dstatus`）与 `README.md` 完整且已在本地验证；
2. 确认代码已提交并推送到公开 GitHub 仓库；
3. 运行 `npx dstatus submit`（或直接向 `https://market.dstatus.sh/api/submit` 发送 JSON `POST { "repo": "https://github.com/<owner>/<repo>", "ref": "<可选分支或tag>" }`）；
4. 轮询返回的 `statusUrl` 向用户反馈审核状态与最终结果；若自动审稿返回不合格项，按提示在本地修复、推送后重新提交。
