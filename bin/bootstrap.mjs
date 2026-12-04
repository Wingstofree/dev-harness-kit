#!/usr/bin/env node
// Idempotent, non-destructive installer for the dev-harness-kit work layer.
// Usage: node bin/bootstrap.mjs [--dry-run | --apply] [--project <dir>]
import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const kitRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const projectIdx = args.indexOf('--project');
const cwd = projectIdx >= 0 && args[projectIdx + 1] ? resolve(args[projectIdx + 1]) : process.cwd();
const isWin = process.platform === 'win32';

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
} catch {
  console.error('不在 git 仓库内。请在目标项目内运行，或使用 --project <目录>。');
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(join(kitRoot, 'manifest.json'), 'utf8'));
const settingsTpl = JSON.parse(readFileSync(join(kitRoot, 'templates/settings.json.tpl'), 'utf8'));

function platformOk(comp) {
  return !comp.platforms || comp.platforms.includes(process.platform);
}

function readJsonSafe(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function collectHookKeys(settings) {
  const keys = new Set();
  const hooks = settings && settings.hooks;
  if (!hooks || typeof hooks !== 'object') return keys;
  for (const [event, groups] of Object.entries(hooks)) {
    if (!Array.isArray(groups)) continue;
    for (const group of groups) {
      for (const hook of (group && group.hooks) || []) {
        if (hook && hook.name) keys.add(event + ':' + hook.name);
      }
    }
  }
  return keys;
}

function mergeHooks(settings, tpl) {
  let changed = 0;
  settings.hooks = settings.hooks || {};
  const existing = collectHookKeys(settings);
  for (const [event, groups] of Object.entries(tpl.hooks || {})) {
    for (const group of groups) {
      for (const hook of group.hooks || []) {
        if (!hook || !hook.name) continue;
        if (hook.name === 'win-task-done' && !isWin) continue;
        const key = event + ':' + hook.name;
        if (existing.has(key)) continue;
        settings.hooks[event] = settings.hooks[event] || [];
        settings.hooks[event].push({ hooks: [hook] });
        existing.add(key);
        changed += 1;
      }
    }
  }
  return changed;
}

function settingsTemplateForPlatform() {
  const tpl = JSON.parse(JSON.stringify(settingsTpl));
  if (!isWin && tpl.hooks) {
    for (const event of Object.keys(tpl.hooks)) {
      tpl.hooks[event] = tpl.hooks[event].filter(
        (group) => (group.hooks || []).every((hook) => hook.name !== 'win-task-done')
      );
      if (!tpl.hooks[event].length) delete tpl.hooks[event];
    }
  }
  return tpl;
}

const plan = [];
for (const comp of manifest.components) {
  if (comp.type !== 'template' && comp.type !== 'script') continue;
  if (comp.handledBy === 'agent') continue;
  if (!platformOk(comp)) {
    plan.push({ action: 'skip-platform', comp });
    continue;
  }

  const target = join(root, comp.target);
  const exists = existsSync(target);

  if (comp.mode === 'append-block') {
    const block = readFileSync(join(kitRoot, comp.source), 'utf8');
    const current = exists ? readFileSync(target, 'utf8') : '';
    plan.push({ action: current.includes('# 个人 AI 工作层') ? 'skip-equivalent' : 'append', comp });
    continue;
  }

  if (comp.mode === 'merge-hooks') {
    const settings = exists ? readJsonSafe(target) : null;
    if (exists && !settings) {
      plan.push({ action: 'skip-conflict', comp, reason: '现有 settings.json 不是合法 JSON' });
      continue;
    }
    const pending = exists ? mergeHooks(JSON.parse(JSON.stringify(settings)), settingsTpl) : 0;
    plan.push({ action: exists ? (pending ? 'merge-hooks' : 'skip-equivalent') : 'create', comp, pending });
    continue;
  }

  plan.push({ action: exists ? 'skip-exists' : 'create', comp });
}

const ACTION_LABELS = {
  create: '创建',
  append: '追加',
  'merge-hooks': '合并hooks',
  'skip-exists': '跳过(已存在)',
  'skip-equivalent': '跳过(等价)',
  'skip-platform': '跳过(平台)',
  'skip-conflict': '跳过(冲突)',
};

for (const item of plan) {
  const note = item.reason
    ? `（${item.reason}）`
    : item.pending
      ? `（新增 ${item.pending} 个 hook）`
      : '';
  console.log(`[${ACTION_LABELS[item.action] || item.action}] ${item.comp.target}${note}`);
}

if (!apply) {
  console.log('\n仅演练，未改动文件。加 --apply 执行安装。');
  process.exit(0);
}

let changes = 0;
for (const item of plan) {
  const comp = item.comp;
  const target = join(root, comp.target);

  if (item.action === 'create') {
    mkdirSync(dirname(target), { recursive: true });
    if (comp.mode === 'merge-hooks') {
      writeFileSync(target, JSON.stringify(settingsTemplateForPlatform(), null, 2) + '\n');
    } else if (comp.type === 'script') {
      copyFileSync(join(kitRoot, comp.source), target);
    } else {
      writeFileSync(target, readFileSync(join(kitRoot, comp.source)));
    }
    changes += 1;
    continue;
  }

  if (item.action === 'append') {
    const block = readFileSync(join(kitRoot, comp.source), 'utf8');
    const current = existsSync(target) ? readFileSync(target, 'utf8') : '';
    const prefix = current && !current.endsWith('\n') ? '\n' : '';
    appendFileSync(target, prefix + block);
    changes += 1;
    continue;
  }

  if (item.action === 'merge-hooks') {
    const settings = readJsonSafe(target);
    if (!settings) continue;
    const changed = mergeHooks(settings, settingsTpl);
    if (changed) {
      writeFileSync(target, JSON.stringify(settings, null, 2) + '\n');
      changes += 1;
    }
  }
}

console.log(`\n已应用 ${changes} 处变更。下一步：node bin/doctor.mjs --project "${root}"`);
