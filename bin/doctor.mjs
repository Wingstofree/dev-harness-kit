#!/usr/bin/env node
// 校验已安装的 dev-harness-kit 工作层。
// 用法: node bin/doctor.mjs [--project <dir>]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const projectIdx = args.indexOf('--project');
const cwd = projectIdx >= 0 && args[projectIdx + 1] ? resolve(args[projectIdx + 1]) : process.cwd();
const isWin = process.platform === 'win32';

const results = [];
function check(level, name, ok, detail) {
  results.push({ level, name, ok, detail: detail || '' });
}

function git(dir, argv) {
  return execFileSync('git', argv, {
    cwd: dir,
    encoding: 'utf8',
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

let root;
try {
  root = git(cwd, ['rev-parse', '--show-toplevel']);
  check('FAIL', 'git 仓库', true);
} catch {
  check('FAIL', 'git 仓库', false, '不在 git 仓库内');
}

if (!root) {
  report();
}

function readJsonSafe(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function collectHookNames(settings) {
  const map = new Map();
  const hooks = settings && settings.hooks;
  if (!hooks || typeof hooks !== 'object') return map;
  for (const [event, groups] of Object.entries(hooks)) {
    if (!Array.isArray(groups)) continue;
    for (const group of groups) {
      for (const hook of (group && group.hooks) || []) {
        if (!hook || !hook.name) continue;
        if (!map.has(hook.name)) map.set(hook.name, new Set());
        map.get(hook.name).add(event);
      }
    }
  }
  return map;
}

check('FAIL', 'AGENTS.md 入口', existsSync(join(root, 'AGENTS.md')), '缺少入口文件');
check('FAIL', '记忆索引 MEMORY.md', existsSync(join(root, '.qoder/memory/MEMORY.md')), '缺少 .qoder/memory/MEMORY.md');
check('WARN', '活动上下文 active-context.md', existsSync(join(root, '.qoder/memory/active-context.md')), '缺少 .qoder/memory/active-context.md');

const hookFiles = ['auto-git-add.mjs', 'memory-ledger.mjs', 'inject-context.mjs'];
for (const name of hookFiles) {
  const file = join(root, '.qoder/hooks', name);
  const exists = existsSync(file);
  check('FAIL', `hook 文件 ${name}`, exists, '缺少文件');
  if (exists) {
    const ret = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', windowsHide: true });
    const ok = ret.status === 0;
    const detail = ok ? '' : (ret.stderr || '').split('\n')[0];
    check('FAIL', `语法 ${name}`, ok, detail);
  }
}
if (isWin) {
  check('WARN', 'hook 文件 notify.ps1', existsSync(join(root, '.qoder/hooks/notify.ps1')), '缺少（Windows 完成提醒）');
}

const settingsPath = join(root, '.qoder/settings.json');
const settings = readJsonSafe(settingsPath);
check('FAIL', 'settings.json 解析', !!settings, '缺少或非法 .qoder/settings.json');
if (settings) {
  const names = collectHookNames(settings);
  const inEvent = (name, event) => !!(names.get(name) && names.get(name).has(event));
  check('FAIL', 'hook 条目 SessionStart/baseline', inEvent('auto-git-add-baseline', 'SessionStart'));
  check('FAIL', 'hook 条目 UserPromptSubmit/baseline', inEvent('auto-git-add-baseline', 'UserPromptSubmit'));
  check('FAIL', 'hook 条目 Stop/stage', inEvent('auto-git-add-stage', 'Stop'));
  check('WARN', 'hook 条目 SessionStart/inject', inEvent('inject-active-context', 'SessionStart'));
  check('WARN', 'hook 条目 PreCompact/ledger', inEvent('memory-ledger-precompact', 'PreCompact'));
  check('WARN', 'hook 条目 Stop/ledger', inEvent('memory-ledger-stop', 'Stop'));
  if (isWin) check('WARN', 'hook 条目 Stop/notify', inEvent('win-task-done', 'Stop'));
}

let ignoreOk = false;
try {
  const content = readFileSync(join(root, '.gitignore'), 'utf8');
  ignoreOk = content.includes('.qoder/') && content.includes('.agents/');
} catch {
  ignoreOk = false;
}
check('FAIL', 'gitignore 覆盖 .qoder/ 与 .agents/', ignoreOk);

let ignored = false;
try {
  git(root, ['check-ignore', '-q', '.qoder/settings.local.json']);
  ignored = true;
} catch {
  ignored = false;
}
check('FAIL', 'settings.local.json 已被忽略', ignored, '凭据文件会被提交');

const ledger = join(root, '.qoder/memory/.ledger.log');
if (existsSync(ledger)) {
  const size = statSync(ledger).size;
  check('INFO', '会话台账', true, `${size} 字节（内容请自行查看）`);
} else {
  check('INFO', '会话台账', true, '尚无台账（首次 Stop/PreCompact 时创建）');
}

function report() {
  const LEVELS = { PASS: '通过', FAIL: '失败', WARN: '警告', INFO: '信息' };
  let failed = 0;
  for (const item of results) {
    const status = item.level === 'INFO' ? LEVELS.INFO : item.ok ? LEVELS.PASS : LEVELS[item.level];
    if (!item.ok && item.level === 'FAIL') failed += 1;
    const detail = item.detail && (!item.ok || item.level === 'INFO') ? ` — ${item.detail}` : '';
    console.log(`[${status}] ${item.name}${detail}`);
  }
  console.log(failed ? `\n${failed} 项检查失败。` : '\n所有必需检查通过。');
  process.exit(failed ? 1 : 0);
}

report();
