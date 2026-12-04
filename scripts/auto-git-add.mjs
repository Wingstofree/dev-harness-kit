#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const mode = process.argv[2] === 'baseline' ? 'baseline' : 'stage';
const batchSize = 100;
const logLimit = 256 * 1024;

const excludePatterns = [
  /^\.git\//,
  /(^|\/)(target|build|out|dist|classes)\//i,
  /(^|\/)(log|logs|tmp|temp)\//i,
  /(^|\/)logging\.path_[^/]*\//,
  /\.(class|log|tmp|temp|bak|swp|orig|rej|pid|hprof)$/i,
  /(^|\/)hs_err_pid[^/]*$/i,
  /(^|\/)(\.flattened-pom\.xml|dependency-reduced-pom\.xml|pom\.xml\.versionsBackup)$/i,
  /(^|\/)\.idea\//,
  /(^|\/)\.settings\//,
  /(^|\/)(\.classpath|\.project|\.DS_Store|Thumbs\.db)$/i,
  /\.iml$/i,
  /(^|\/)\.(qoder|claude|agents|codebuddy|codex)\//,
  /(^|\/)\.env(\.|$)/i,
  /\.(pem|key|jks|p12|pfx)$/i,
  /(^|\/)(credentials?|secrets?)(\/|\.|$)/i,
  /(^|\/)src\/test\//,
  /(^|\/)(test|tests|__tests__)\//,
  /(Test|Tests|IT)\.java$/,
  /\.(test|spec)\.(js|jsx|ts|tsx|mjs|cjs)$/i,
];

function readHookInput() {
  try {
    return JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return {};
  }
}

function git(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function listUntracked(root) {
  const output = git(root, ['ls-files', '-o', '--exclude-standard', '-z']);
  return output.split('\0').filter(Boolean);
}

function stateFile(gitDir, sessionId) {
  const safeId = String(sessionId || 'default').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100);
  return join(gitDir, 'qoder-auto-add', `${safeId}.json`);
}

function writeLog(file, message) {
  try {
    mkdirSync(dirname(file), { recursive: true });
    const stat = statSync(file, { throwIfNoEntry: false });
    if (stat && stat.size > logLimit) writeFileSync(file, '');
    appendFileSync(file, `${new Date().toISOString()} ${message}\n`);
  } catch {
    // Logging must never break the hook.
  }
}

function stageFiles(root, files, logFile) {
  const added = [];
  for (let index = 0; index < files.length; index += batchSize) {
    const batch = files.slice(index, index + batchSize);
    try {
      git(root, ['add', '--', ...batch]);
      added.push(...batch);
      continue;
    } catch {
      // Fall back to per-file adds so one bad path does not block the batch.
    }
    for (const file of batch) {
      try {
        git(root, ['add', '--', file]);
        added.push(file);
      } catch (error) {
        writeLog(logFile, `FAILED ${file}: ${String(error.message || error).split('\n')[0]}`);
      }
    }
  }
  if (added.length) writeLog(logFile, `STAGED ${added.join(', ')}`);
}

function main() {
  const input = readHookInput();
  const cwd = input.cwd || process.env.QODER_PROJECT_DIR || process.cwd();
  const root = git(cwd, ['rev-parse', '--show-toplevel']).trim();
  if (!root) return;

  let gitDir;
  try {
    gitDir = git(root, ['rev-parse', '--absolute-git-dir']).trim();
  } catch {
    gitDir = resolve(root, git(root, ['rev-parse', '--git-dir']).trim());
  }

  const file = stateFile(gitDir, input.session_id);
  const current = listUntracked(root);

  if (mode === 'baseline') {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(current));
    return;
  }

  let baseline;
  try {
    const saved = JSON.parse(readFileSync(file, 'utf8'));
    baseline = new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return;
  }

  const fresh = current.filter((path) => {
    if (baseline.has(path)) return false;
    if (excludePatterns.some((pattern) => pattern.test(path.replace(/\\/g, '/')))) return false;
    const stat = statSync(resolve(root, path), { throwIfNoEntry: false });
    return !!stat && (stat.isFile() || stat.isSymbolicLink());
  });

  if (fresh.length) {
    stageFiles(root, fresh, join(dirname(file), 'auto-add.log'));
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(current));
}

try {
  main();
} catch (error) {
  if (process.env.QODER_AUTO_ADD_DEBUG) console.error(error);
}
process.exit(0);
