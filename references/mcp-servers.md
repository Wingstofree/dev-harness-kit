# 选装 MCP：SSH Manager 与 MySQL（脱敏说明）

kit 只携带启动模板，不含任何真实地址、账号、密码或密钥。两个 MCP 均来自上游开源包，凭据永远只存在于被 gitignore 的本地文件或工具自身的 vault 中。

## SSH Manager（mcp-ssh-manager）

- 用途：让 agent 通过 SSH 执行命令、传输文件、管理服务器；内置审批、加密 vault 与审计。
- 上游安装：`npm install -g mcp-ssh-manager`，或用 `npx -y mcp-ssh-manager` 免安装启动。
- MCP 条目（模板：`mcp/ssh-manager.json.tpl`）：

```json
{ "mcpServers": { "ssh-manager": { "command": "npx", "args": ["-y", "mcp-ssh-manager"] } } }
```

- 主机与凭据：由工具自己的 vault 管理（通过其 CLI 添加服务器），不要把主机、密码写进 MCP 条目或项目文件。
- 风险提示：`ssh_execute`、`ssh_execute_sudo`、部署、`ssh_db_import` 等属于高风险工具面，建议在权限策略中要求人工确认。

## MySQL（mysql-mcp-server）

- 用途：只读查询 MySQL；每个环境一个 MCP 条目。
- 上游安装：`npx -y mysql-mcp-server`。
- MCP 条目（模板：`mcp/mysql.json.tpl`），env 需要：`MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_USER`、`MYSQL_PASSWORD`、`MYSQL_DATABASE`。
- 建议：dev 与 prod 分开命名（如 `mysql-dev` / `mysql-prod`）；生产环境只授予只读账号权限。
- 凭据只写在 `.qoder/settings.local.json`（项目级，已被忽略）或 `~/.qoder/settings.json`（全局，用户明确要求时才写）。

## 安装与卸载

- 安装：走 dev-harness-kit 的 §3 流程，或手动把模板合并进对应 settings 的 `mcpServers`。
- 卸载：删除对应 `mcpServers` 条目；SSH vault 内容按 mcp-ssh-manager 上游文档清理。
