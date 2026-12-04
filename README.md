# dev-harness-kit

> 轻量、文件式、证据驱动的 AI 编码工作层脚手架 —— 一条指令装进任意项目。
> A lightweight, file-based AI coding harness bootstrap kit — install a minimal work layer into any project.

[中文](#中文) | [English](#english)

---

## 中文

### 它是什么

给已有项目快速装上"可被 AI agent 稳定复用"的工作层：指针式入口、索引式记忆、会话接力、确定性 hooks、自检脚本。设计上刻意保持极小：

- **机制，不含领域知识**：不捆绑任何技术栈规范，领域 skill 由各项目自己长；
- **不用向量库**：索引 + Grep 精确命中，代码类记忆（表名/类名/路径）语义检索并不占优；
- **AGENTS.md 原生**：入口文件遵循开放 AGENTS.md 约定，按需加载，不预载全部记忆。

### 安装后会得到什么

| 文件 | 作用 |
|---|---|
| `AGENTS.md` | 指针入口 + 不可协商规则（先读记忆、不存凭证、归档纪律等） |
| `.qoder/memory/MEMORY.md` | 记忆索引：一行一个主题文件，关键词列是可 Grep 的精确标识符 |
| `.qoder/memory/active-context.md` | 会话接力：当前目标 / 进行中 / 下一步 / 未决问题，每阶段覆盖 |
| `.qoder/hooks/auto-git-add.mjs` | 会话快照与 Stop 时自动 `git add` 新文件（排除构建产物、测试、密钥） |
| `.qoder/hooks/memory-ledger.mjs` | PreCompact / Stop 追加会话台账（零判断，仅追溯） |
| `.qoder/hooks/inject-context.mjs` | SessionStart 自动注入 active-context.md |
| `.qoder/hooks/notify.ps1` | Windows 完成提醒（弹窗 + 提示音） |
| `.qoder/settings.json` | 上述 hooks 的事件配置（按 name 幂等合并） |
| `.gitignore` 追加块 | 忽略 `.qoder/` 与 `.agents/`，个人工作层不污染仓库 |

### 快速开始

方式一（推荐，交给 agent）：把本仓库安装为用户级 skill 后，在目标项目中新开会话并说"给这个项目初始化 AI 工作层"。

安装过程的对话与报告默认使用中文（跟随你的输入语言；仅输入命令时默认中文）。

安装完成后可选做一次**证据式记忆初始化**：只记录仓库内可验证的构建/测试命令与模块根（逐条带证据路径），生成 `project-map.md` 并登记索引；不写推断、评价或业务描述。

```bash
# 安装 skill（全局，一次即可）——目录名即 skill 名
ln -s /path/to/dev-harness-kit ~/.agents/skills/dev-harness-kit   # Windows 用 mklink /J 或直接复制
```

方式二（确定性脚本，可人工审查）：

```bash
git clone https://github.com/Wingstofree/dev-harness-kit.git
cd your-project
node /path/to/dev-harness-kit/bin/bootstrap.mjs --dry-run   # 只看计划，不改文件
node /path/to/dev-harness-kit/bin/bootstrap.mjs --apply     # 幂等安装，冲突项跳过
node /path/to/dev-harness-kit/bin/doctor.mjs                # 安装后自检
```

### 可选组件

- **MCP（SSH / MySQL）**：`mcp/` 提供脱敏启动模板。真实地址、账号、密码只在安装时由你输入，写入被 gitignore 的 `.qoder/settings.local.json`，绝不进入仓库。详见 `references/mcp-servers.md`。
- **随附 skill**：`skills/req-clarify`（需求澄清工作流）。安装规则会先检查本机是否已有，避免重复副本漂移。

### 设计原则与案例

- 原则（记忆规模阈值、正本+转发桩、hook 边界、反模式）：`references/principles.md`
- 落地案例（脱敏）：`references/worked-example.md`
- 组件清单：`manifest.json`（版本、来源、目标、平台）

### 更新与卸载

- 更新：`git pull` 后重跑 `bootstrap.mjs --apply`（幂等）与 `doctor.mjs`。
- 卸载：删除上表文件，并从 `.qoder/settings.json` 移除对应 hooks 条目。

---

## English

### What it is

A tiny, opinionated bootstrap kit that installs a reusable AI work layer into an existing project: a pointer-style `AGENTS.md`, indexed file-based memory, a session handoff file, deterministic hooks, and a doctor script.

Design stance:

- **Mechanism only** — no domain knowledge, no language-specific standards;
- **No vector database** — an index plus exact `Grep` beats semantic retrieval for identifiers like table or class names;
- **AGENTS.md native** — a thin entry file that loads memory on demand instead of preloading everything.

### What gets installed

| File | Purpose |
|---|---|
| `AGENTS.md` | Entry point + non-negotiable rules (read memory first, never store credentials, archive discipline) |
| `.qoder/memory/MEMORY.md` | Memory index: one topic file per row, keywords are grep-able identifiers |
| `.qoder/memory/active-context.md` | Session handoff: goal / in progress / next steps / open questions, overwritten each phase |
| `.qoder/hooks/auto-git-add.mjs` | Snapshot at session start and `git add` of newly created files on Stop (excludes builds, tests, secrets) |
| `.qoder/hooks/memory-ledger.mjs` | Appends a zero-judgment session ledger line on PreCompact/Stop |
| `.qoder/hooks/inject-context.mjs` | Injects `active-context.md` at SessionStart |
| `.qoder/hooks/notify.ps1` | Windows task-done notification (balloon + sound) |
| `.qoder/settings.json` | Hook wiring, merged idempotently by hook `name` |
| `.gitignore` block | Ignores `.qoder/` and `.agents/` so the personal layer never pollutes the repo |

### Quick start

Option A (recommended): install this repo as a user-level skill, open a new session in the target project, and ask the agent to "bootstrap the AI work layer".

The bootstrap conversation defaults to Chinese unless you use another language; script output is Chinese.

After installation, an optional evidence-based memory seed can be created: a `project-map.md` recording only verifiable build/test commands and module roots, each with an evidence path. No guesses, reviews or business descriptions are written.

Option B (deterministic scripts):

```bash
git clone https://github.com/Wingstofree/dev-harness-kit.git
cd your-project
node /path/to/dev-harness-kit/bin/bootstrap.mjs --dry-run
node /path/to/dev-harness-kit/bin/bootstrap.mjs --apply
node /path/to/dev-harness-kit/bin/doctor.mjs
```

### Optional components

- **MCP (SSH / MySQL)**: sanitized launcher templates under `mcp/`. Real hosts and credentials are entered at install time and written only to the gitignored `.qoder/settings.local.json`.
- **Bundled skill**: `skills/req-clarify`, a requirement-clarification workflow; the installer checks for existing copies first to avoid drift.

### Principles & example

- Principles: `references/principles.md`
- Sanitized case study: `references/worked-example.md`
- Component manifest: `manifest.json`

### Update & uninstall

- Update: `git pull`, then re-run `bootstrap.mjs --apply` (idempotent) and `doctor.mjs`.
- Uninstall: delete the installed files and remove the corresponding hook entries from `.qoder/settings.json`.
