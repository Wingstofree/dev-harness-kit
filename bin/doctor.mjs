#!/usr/bin/env node
// Verify an installed dev-harness-kit work layer.
// Usage: node bin/doctor.mjs [--project <dir>]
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
  check('FAIL', 'git repository', true);
} catch {
  check('FAIL', 'git repository', false, 'not inside a git repository');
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

check('FAIL', 'AGENTS.md', existsSync(join(root, 'AGENTS.md')), 'missing entry file');
check('FAIL', 'memory index', existsSync(join(root, '.qoder/memory/MEMORY.md')), 'missing .qoder/memory/MEMORY.md');
check('WARN', 'active context', existsSync(join(root, '.qoder/memory/active-context.md')), 'missing .qoder/memory/active-context.md');

const hookFiles = ['auto-git-add.mjs', 'memory-ledger.mjs', 'inject-context.mjs'];
for (const name of hookFiles) {
  const file = join(root, '.qoder/hooks', name);
  const exists = existsSync(file);
  check('FAIL', `hook ${name}`, exists, 'missing file');
  if (exists) {
    const ret = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', windowsHide: true });
    const ok = ret.status === 0;
    const detail = ok ? '' : (ret.stderr || '').split('\n')[0];
    check('FAIL', `syntax ${name}`, ok, detail);
  }
}
if (isWin) {
  check('WARN', 'hook notify.ps1', existsSync(join(root, '.qoder/hooks/notify.ps1')), 'missing (Windows reminder)');
}

const settingsPath = join(root, '.qoder/settings.json');
const settings = readJsonSafe(settingsPath);
check('FAIL', 'settings.json parse', !!settings, 'missing or invalid .qoder/settings.json');
if (settings) {
  const names = collectHookNames(settings);
  const inEvent = (name, event) => !!(names.get(name) && names.get(name).has(event));
  check('FAIL', 'hook entry SessionStart/baseline', inEvent('auto-git-add-baseline', 'SessionStart'));
  check('FAIL', 'hook entry UserPromptSubmit/baseline', inEvent('auto-git-add-baseline', 'UserPromptSubmit'));
  check('FAIL', 'hook entry Stop/stage', inEvent('auto-git-add-stage', 'Stop'));
  check('WARN', 'hook entry SessionStart/inject', inEvent('inject-active-context', 'SessionStart'));
  check('WARN', 'hook entry PreCompact/ledger', inEvent('memory-ledger-precompact', 'PreCompact'));
  check('WARN', 'hook entry Stop/ledger', inEvent('memory-ledger-stop', 'Stop'));
  if (isWin) check('WARN', 'hook entry Stop/notify', inEvent('win-task-done', 'Stop'));
}

let ignoreOk = false;
try {
  const content = readFileSync(join(root, '.gitignore'), 'utf8');
  ignoreOk = content.includes('.qoder/') && content.includes('.agents/');
} catch {
  ignoreOk = false;
}
check('FAIL', 'gitignore covers .qoder/ and .agents/', ignoreOk);

let ignored = false;
try {
  git(root, ['check-ignore', '-q', '.qoder/settings.local.json']);
  ignored = true;
} catch {
  ignored = false;
}
check('FAIL', 'settings.local.json is ignored', ignored, 'credentials file would be committed');

const ledger = join(root, '.qoder/memory/.ledger.log');
if (existsSync(ledger)) {
  const size = statSync(ledger).size;
  check('INFO', 'session ledger', true, `${size} bytes (last: read file manually)`);
} else {
  check('INFO', 'session ledger', true, 'no ledger yet (created on first Stop/PreCompact)');
}

function report() {
  let failed = 0;
  for (const item of results) {
    const status = item.level === 'INFO' ? 'INFO' : item.ok ? 'PASS' : item.level;
    if (!item.ok && item.level === 'FAIL') failed += 1;
    const detail = item.detail && (!item.ok || item.level === 'INFO') ? ` — ${item.detail}` : '';
    console.log(`[${status}] ${item.name}${detail}`);
  }
  console.log(failed ? `\n${failed} check(s) failed.` : '\nAll required checks passed.');
  process.exit(failed ? 1 : 0);
}

report();
