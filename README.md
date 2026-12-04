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

**一行安装（Windows，PowerShell）**——自动下载到 `%USERPROFILE%\.dev-harness-kit` 并注册全局 skill，装完即可在任意会话使用 `/dev-harness-kit`：

```powershell
irm https://raw.githubusercontent.com/Wingstofree/dev-harness-kit/main/install.ps1 | iex
```

- 网络受限：先把 `$env:DHK_ZIP_URL` 设为可达的 zip 地址，再执行上面的命令；
- 已有本地仓库：设置 `$env:DHK_REPO_DIR='D:\path\to\dev-harness-kit'` 后执行同一条命令。

**在目标项目中启用**：新开 CLI 会话 → `/dev-harness-kit`（或说"给这个项目初始化 AI 工作层"）。安装过程的对话与报告默认使用中文（跟随输入语言；仅输入命令时默认中文）。安装完成后 agent 会询问一次是否做证据式记忆初始化（只记录可验证的构建/测试命令与模块根，逐条带证据路径）。

**确定性脚本（可人工审查）**：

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

- 更新：一行安装的副本没有 git——删除 `%USERPROFILE%\.dev-harness-kit` 后重跑安装命令；自行 clone 的副本用 `git pull`，再重跑 `bootstrap.mjs --apply` 与 `doctor.mjs`。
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

**One-command install (Windows, PowerShell)** — downloads to `%USERPROFILE%\.dev-harness-kit` and registers the global skill, so `/dev-harness-kit` is ready in any new session:

```powershell
irm https://raw.githubusercontent.com/Wingstofree/dev-harness-kit/main/install.ps1 | iex
```

- Restricted network: set `$env:DHK_ZIP_URL` to a reachable zip, then run the same command;
- Existing local checkout: set `$env:DHK_REPO_DIR='D:\path\to\dev-harness-kit'` and run the same command.

**Use in a target project**: open a new CLI session and run `/dev-harness-kit` (or say "bootstrap the AI work layer"). The bootstrap conversation defaults to Chinese unless you use another language. After installation the agent asks once whether to create an evidence-based memory seed (only verifiable build/test commands and module roots, each with an evidence path).

**Deterministic scripts (auditable)**:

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

- Update: the one-command copy has no git — delete `%USERPROFILE%\.dev-harness-kit` and re-run the install command; a local clone can `git pull`, then re-run `bootstrap.mjs --apply` and `doctor.mjs`.
- Uninstall: delete the installed files and remove the corresponding hook entries from `.qoder/settings.json`.
