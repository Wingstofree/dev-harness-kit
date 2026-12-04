---
name: dev-harness-kit
description: 给任意项目初始化轻量 AI 工作层（AGENTS.md 入口与不可协商规则、索引式记忆与会话接力、确定性 hooks、doctor 自检），可选安装 SSH/MySQL MCP 与通用工作流 skill。当用户要求给项目初始化/安装 AI 工作层、复用 harness、bootstrap harness、搭建项目记忆与钩子时使用。只安装机制与模板，不携带领域知识或真实凭据。
---

# Dev Harness Kit（项目引导安装器）

把一套轻量、文件式、证据驱动的 AI 工作层装进当前项目。目标是让本项目会话具备：指针式入口、按需加载的记忆、确定性的零判断钩子。只安装机制，不写领域 skill、不提交 git。

## 输出语言

与用户沟通（安装计划、询问、报告）一律使用用户当前使用的语言；用户只输入命令（如 `/dev-harness-kit`）、无法判断语言时，默认使用中文。脚本输出为中文，直接转述即可，不要替换成英文。

## 0. 前置检查

1. 确认项目根：`git rev-parse --show-toplevel`。不在 git 仓库内时停止，向用户说明原因。
2. 记录平台：仅 Windows 安装完成提醒（`notify.ps1`）；其他平台跳过并在最终报告中注明。
3. 只读清点现状：`AGENTS.md` / `CLAUDE.md`、`.qoder/settings.json`、`.qoder/settings.local.json`（含 `mcpServers`）、`.qoder/hooks/`、`.qoder/memory/`、`.gitignore`。
4. 先输出安装计划。推荐先跑确定性脚本（相对本 SKILL.md 所在目录解析）：
   `node bin/bootstrap.mjs --project <项目根> --dry-run`
   脚本只读、不改文件；把它输出并入计划，冲突项（`跳过` 类动作）按 §1 逐项询问用户。

## 1. 生成与合并

模板相对本 SKILL.md 所在目录解析（`templates/`、`scripts/`），不相对 shell 工作目录。优先执行 `node bin/bootstrap.mjs --project <项目根> --apply` 完成下列安装；脚本不读凭据、不执行 git add/commit。

| 目标 | 来源 | 冲突策略 |
|---|---|---|
| `AGENTS.md` | `templates/AGENTS.md.tpl`（含不可协商规则） | 已存在：展示差异，询问合并或跳过 |
| `.gitignore` 追加块 | `templates/gitignore.block` | 已含等价内容则跳过 |
| `.qoder/memory/MEMORY.md` | `templates/MEMORY.md.tpl` | 目录已存在：只补 `MEMORY.md`，不重建、不删旧主题文件 |
| `.qoder/memory/active-context.md` | `templates/active-context.md.tpl` | 已存在则跳过（会话接力文件） |
| `.qoder/hooks/auto-git-add.mjs` | `scripts/auto-git-add.mjs` | 同名文件已存在：询问后再覆盖 |
| `.qoder/hooks/memory-ledger.mjs` | `scripts/memory-ledger.mjs` | 同上 |
| `.qoder/hooks/inject-context.mjs` | `scripts/inject-context.mjs` | 同上 |
| `.qoder/hooks/notify.ps1`（仅 Windows） | `scripts/notify.ps1` | 同上 |
| `.qoder/settings.json` | `templates/settings.json.tpl` | 已存在：按 事件+name 去重合并缺失条目，保留用户现有配置 |

规则：

- 不创建 `.qoder/settings.local.json`（本地凭据文件由用户自理），但确认 `gitignore.block` 已覆盖它。
- hooks 命令一律用项目根相对路径，例如 `node .qoder/hooks/auto-git-add.mjs baseline`。
- 平台不是 Windows 时，从 settings 中省略 notify 条目，其余照装。

## 2. 随附 skill（可选）

`skills/` 是随包分发的通用工作流 skill 快照，不含领域知识。当前包含：

| skill | 作用 |
|---|---|
| `req-clarify` | 需求澄清：批量提问确认边界，明确后才进入实现 |

安装规则（逐个判断）：

1. 先查本机任一 skill 根是否已有同名 skill：`~/.agents/skills/`、`~/.qoder/skills/`、`~/.claude/skills/`、项目 `.agents/skills/`、项目 `.qoder/skills/`。
2. 已存在则跳过并报告位置；同名但内容不同时展示差异并询问，不静默覆盖。
3. 不存在时，经用户确认后复制到 `~/.agents/skills/<name>/`（用户级，跨项目可用）；不装入项目仓库路径。
4. `skills/` 只是分发快照；本机已有全局正本时以正本为准，快照用于新机器/新成员首次安装。

## 3. 选装 MCP（SSH / MySQL）

`mcp/` 只提供脱敏的启动模板，不含任何地址、账号或密码：

| 模板 | 对应 MCP | 启动方式 |
|---|---|---|
| `mcp/ssh-manager.json.tpl` | SSH 服务器管理（命令执行/文件传输，高风险工具面） | `npx -y mcp-ssh-manager` |
| `mcp/mysql.json.tpl` | MySQL 只读查询（每环境一个条目，如 dev/prod） | `npx -y mysql-mcp-server` + env |

安装规则：

1. 先问用户要不要装、装哪个、写到哪里：默认写目标项目 `.qoder/settings.local.json` 的 `mcpServers`（已被 gitignore 忽略）；用户明确要全局时才写 `~/.qoder/settings.json`。
2. 真实值（host/端口/账号/密码/库名）必须由用户当场提供，只写入上述本地文件；严禁写入仓库文件、skill、记忆或任何输出内容。
3. SSH 服务器清单与凭据由 mcp-ssh-manager 自己的加密 vault 管理；MCP 条目只负责启动，不承载主机信息。
4. MySQL 建议每个环境独立条目（如 `mysql-dev`、`mysql-prod`），生产环境只用只读账号。
5. 装完验证：对应 settings 文件可 JSON 解析，且 `git status` 不出现该文件。

细节与卸载方式见 `references/mcp-servers.md`。

## 4. 验证（必须执行）

1. 首选自检脚本：`node bin/doctor.mjs --project <项目根>`，要求 "所有必需检查通过"。
2. 脚本不可用时手工核对：`node --check` 各 hook 脚本；`.qoder/settings.json` 可 JSON 解析；Windows 下 `notify.ps1` 语法通过；`git status --porcelain` 不出现 `.qoder/`、`.agents/`。
3. 若安装了 MCP：确认写入的 settings 文件 JSON 合法且仍被 git 忽略。
4. 输出安装报告：已安装、已合并、已跳过（含原因）、平台限制。

## 5. 可选：项目记忆初始化

安装完成并通过验证后，询问用户一次："是否做一次简报式记忆初始化？"（推荐做，可跳过；跳过则不写任何记忆内容）。

若用户同意，只记录仓库内可直接验证的事实，生成一个 `project-map.md` 主题文件（模板：`templates/project-map.md.tpl`，相对本 SKILL.md 所在目录解析）：

1. 构建/测试命令：以项目里真实存在的脚本、配置文件为依据（如 `pom.xml`、`package.json` 的 scripts、`Makefile`），不推测。
2. 模块根目录与入口文件：只写实际存在的目录与文件，使用相对路径。
3. 每条事实带证据路径；无法验证的信息一律不写。
4. 禁止写入：框架/版本推断、架构评价、业务描述、凭证、地址、现库统计。

完成后：

- 在 `.qoder/memory/MEMORY.md` 索引登记一行（主题文件、覆盖范围、关键词）；
- 在 `.qoder/memory/active-context.md` 的"下一步"写一句建议；
- 若项目已有同名主题文件，合并而非覆盖。

## 6. 交付说明

- 下次会话起生效：会话开始自动注入 `active-context.md`；随后先读 `MEMORY.md` 索引，按任务只读 1–3 个主题文件。
- `PreCompact` / `Stop` 时自动向 `.qoder/memory/.ledger.log` 追加一行会话台账（零判断，仅供追溯）。
- 若做了记忆初始化：确认 `MEMORY.md` 已登记 `project-map.md`。
- 记忆归档规则见 `references/principles.md`；真实落地案例见 `references/worked-example.md`。
- 卸载：删除 §1 表格中的文件，并从 `settings.json` 移除对应 hooks 条目。

## 7. 明确不做

- 不写任何领域开发规范 skill（领域知识由各项目自行沉淀；随附通用工作流 skill 见 §2）。
- 默认不修改 MCP 服务器、权限策略与模型配置；用户明确选择时按 §3 安装 MCP（凭据只进被忽略的本地文件）。
- 不执行 `git add` / `git commit`。

## 8. 何时不用

- 项目不是 git 仓库，或用户只想要单点配置（如只要记忆不要 hooks）。
- 目标机器非 Windows 且用户坚持要求完成提醒。
