# DStatus 插件开发资料

给要为 DStatus 主控写插件的人，也给替人写插件的 AI。插件只经主控给的 `ctx` 能力对象工作，不需要也拿不到主控源码；纯 JavaScript（CommonJS），不需要构建工具。

拿到这份资料：克隆本仓库，或运行 `npx dstatus@latest plugin init <目录>`（内容相同，自动 `git init`）。让 AI agent 来写，就告诉它：「运行上面的命令，按目录里的 AGENTS.md 开发一个 XX 插件」。

## 这里有什么

| 路径 | 内容 |
|---|---|
| `AGENTS.md` | 给替你写插件的 AI agent 的说明（必读顺序、哪些步骤要找人、规矩） |
| `docs/开发指南.md` | 完整说明：清单、能力（ctx）与权限、后台页面、AI 工具、设置表单、升级迁移、自测与热更新 |
| `docs/审核标准.md` | 上架官方插件市场要过的检查，动手前先看一遍 |
| `docs/投稿.md` | 怎么投稿、怎么更新 |
| `docs/图标清单.md` | 清单与页面能用的图标 |
| `docs/后台入口与AI工具索引.md` | 主控自带的功能页与 AI 工具，动手前先查，别重复做 |
| `docs/sdk/dstatus-plugin-ctx.d.ts` | 后端 `ctx` 能力对象 TypeScript 类型声明（只读副本，供编辑器补全与 JSDoc 引用） |
| `docs/ui-sdk/v1/` | 页面 SDK 类型声明（`dstatus-plugin-ui.d.ts`）与设计套件样式（`kit.css`）的只读副本，没有主控也能查 |
| `template/` | 样板「节点备注」：每样能力用一次，复制改名就能开始 |
| `examples/expiry-watch/` | 更接近真实插件的例子「到期提醒」 |
| `plugins/` | 你的插件放这里，一个插件一个目录 |
| `submissions/` | 投稿单模板与投稿记录 |

## 起步与导航

1. 读 `docs/开发指南.md`：**第 1–5 节必读**；用到后台页面、AI 工具、设置表单、升级迁移时**必读第 6–9 节**。
2. 复制 `template/` 到 `plugins/<你的 id>/` 起步，或参考 `examples/expiry-watch/`。
3. 在主控后台「插件」页开启开发者模式，把插件文件夹放进数据目录的 `dev-plugins/`（Docker 默认部署为宿主机上的 `data/dev-plugins/<你的 id>/`）。插件自动安装，修改这个文件夹里的代码会热更新；查看状态与日志见开发指南第 10 节。
4. 对照 `docs/审核标准.md` 自查，给插件写 `README.md`（写法看 `template/README.md`），按 `docs/投稿.md` 投稿。

## 约定

- 协议版本固定 `2`。主控新增能力时会写明从哪个版本起有，用清单的 `engines.dstatus` 声明最低版本。
- 后台页面引用主控提供的 `/plugin-ui-sdk/v1/` 设计套件与页面 SDK；离线查阅类型声明与样式类看 `docs/ui-sdk/v1/dstatus-plugin-ui.d.ts` 与 `docs/ui-sdk/v1/kit.css`（只读副本，与运行中主控一致）。
- `template/` 与 `examples/` 的代码可以随意复制修改（MIT）。
