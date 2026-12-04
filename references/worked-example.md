# 落地案例（脱敏）

来源：某企业设备管理系统（Java + 低代码平台），单人维护，日均多次 agent 会话。

## 安装后的结构

```
<project>/
  AGENTS.md                  # 8 行指针入口
  .qoder/
    settings.json            # SessionStart/UserPromptSubmit 快照 + Stop 暂存 + Stop 提醒
    hooks/auto-git-add.mjs
    hooks/notify.ps1
    memory/MEMORY.md         # 索引，50+ 篇主题文件
  .agents/skills/<project>-development/   # 领域规范正本（references + 检查脚本）
~/.agents/skills/<project>-development/   # 1KB 转发桩，指回项目正本
```

## 一次典型会话

1. 会话开始读 `AGENTS.md` → 读 `MEMORY.md` 索引 → 只挑 1–2 篇主题文件。
2. 开发任务按领域 skill 的"定位 → 小范围改 → 复验"流程执行。
3. Stop：新生成文件自动 `git add`（排除构建产物、测试、密钥、AI 工作层）；同时弹完成提醒。
4. 结束前把新结论按"范围/证据/日期"归档一个主题文件，并在索引更新一行。

## 治理战果（一次收敛，2026-12）

- 领域规范三处分叉 → 项目内唯一正本 + 两个转发桩；删除的两份为旧版全文。
- 卸载装有 311 skills / 97 commands / 71 agents 的插件整包（实际只用过 1 个 skill），清理 103MB 缓存。
- 会话注入 skill 清单从约 330 条降到 11 条。
- 记忆（50+ 文件 / 约 380KB）全程未上向量库：Grep 精确标识符的命中率与延迟均优于语义检索。

## 复用时要注意

- 不要把案例中的领域规范带进新项目；kit 只装机制。
- 记忆索引的关键词列是检索质量的瓶颈，装完后前几周持续调整。
- 完成提醒仅 Windows；其他平台用等价桌面通知替换。
