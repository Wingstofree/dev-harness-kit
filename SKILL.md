---
name: osp-harness-kit
description: 给任意项目初始化轻量 AI 工作层（AGENTS.md 指针入口、索引式记忆、git 自动暂存与 Windows 完成提醒 hooks、gitignore 卫生）。当用户要求给项目初始化/安装 AI 工作层、复用 harness、bootstrap harness、搭建项目记忆与钩子时使用。只安装机制与模板，不携带领域知识。
---

# OSP Harness Kit（项目引导安装器）

把一套轻量、文件式、证据驱动的 AI 工作层装进当前项目。目标是让本项目会话具备：指针式入口、按需加载的记忆、确定性的零判断钩子。只安装机制，不写领域 skill、不改 MCP 配置、不提交 git。

## 0. 前置检查

1. 确认项目根：`git rev-parse --show-toplevel`。不在 git 仓库内时停止，向用户说明原因。
2. 记录平台：仅 Windows 安装完成提醒（`notify.ps1`）；其他平台跳过并在最终报告中注明。
3. 只读清点现状：`AGENTS.md` / `CLAUDE.md`、`.qoder/settings.json`、`.qoder/hooks/`、`.qoder/memory/`、`.gitignore`。
4. 先输出安装计划（创建/合并/跳过清单）。任何目标文件已存在时逐项询问用户，不覆盖。

## 1. 生成与合并

模板相对本 SKILL.md 所在目录解析（`templates/`、`scripts/`），不相对 shell 工作目录。

| 目标 | 来源 | 冲突策略 |
|---|---|---|
| `AGENTS.md` | `templates/AGENTS.md.tpl` | 已存在：展示差异，询问合并或跳过 |
| `.gitignore` 追加块 | `templates/gitignore.block` | 已含等价内容则跳过 |
| `.qoder/memory/MEMORY.md` | `templates/MEMORY.md.tpl` | 目录已存在：只补 `MEMORY.md`，不重建、不删旧主题文件 |
| `.qoder/hooks/auto-git-add.mjs` | `scripts/auto-git-add.mjs` | 同名文件已存在：询问后再覆盖 |
| `.qoder/hooks/notify.ps1`（仅 Windows） | `scripts/notify.ps1` | 同上 |
| `.qoder/settings.json` | `templates/settings.json.tpl` | 已存在：按 hook `name` 去重合并缺失条目，保留用户现有配置 |

规则：

- 不创建 `.qoder/settings.local.json`（本地凭据文件由用户自理），但确认 `gitignore.block` 已覆盖它。
- hooks 命令一律用项目根相对路径，例如 `node .qoder/hooks/auto-git-add.mjs baseline`。
- 平台不是 Windows 时，从 settings 中省略 notify 条目，其余照装。

## 2. 验证（必须执行）

1. `node --check .qoder/hooks/auto-git-add.mjs`
2. Windows 下校验 PowerShell 语法：
   `powershell -NoProfile -Command "$null=[scriptblock]::Create([IO.File]::ReadAllText('<项目根>/.qoder/hooks/notify.ps1'))"`
3. 校验 `.qoder/settings.json` 可被 JSON 解析：
   `node -e "JSON.parse(require('fs').readFileSync('.qoder/settings.json','utf8'))"`
4. `git status --porcelain` 确认 `.qoder/`、`.agents/` 不再出现（忽略已生效）。
5. 输出安装报告：已安装、已合并、已跳过（含原因）、平台限制。

## 3. 交付说明

- 下次会话起生效：先读 `.qoder/memory/MEMORY.md`，按任务只读 1–3 个主题文件。
- 记忆归档规则见 `references/principles.md`；真实落地案例见 `references/worked-example.md`。
- 卸载：删除上表生成的文件，并从 `settings.json` 移除对应 hooks 条目。

## 4. 明确不做

- 不写任何领域开发规范 skill（领域知识由各项目自行沉淀）。
- 不修改 MCP 服务器、权限策略与模型配置。
- 不执行 `git add` / `git commit`。

## 5. 何时不用

- 项目不是 git 仓库，或用户只想要单点配置（如只要记忆不要 hooks）。
- 目标机器非 Windows 且用户坚持要求完成提醒。
