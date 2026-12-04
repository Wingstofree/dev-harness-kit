#!/usr/bin/env node
// Zero-judgment session ledger. Runs on PreCompact/Stop, appends one line, never throws, never prints.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const LIMIT = 256 * 1024;

function git(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

try {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    input = {};
  }

  const cwd = input.cwd || process.env.QODER_PROJECT_DIR || process.cwd();
  let root = cwd;
  try {
    root = git(cwd, ['rev-parse', '--show-toplevel']) || cwd;
  } catch {
    root = cwd;
  }

  const file = join(root, '.qoder', 'memory', '.ledger.log');
  mkdirSync(dirname(file), { recursive: true });
  const stat = statSync(file, { throwIfNoEntry: false });
  if (stat && stat.size > LIMIT) writeFileSync(file, '');

  let head = '';
  try {
    head = git(root, ['rev-parse', '--short', 'HEAD']);
  } catch {
    head = '';
  }

  const event = String(input.hook_event_name || 'Stop');
  const session = String(input.session_id || '')
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .slice(0, 32);
  const line = [new Date().toISOString(), event, session, head].filter(Boolean).join(' ');
  appendFileSync(file, line + '\n');
} catch {
  // Ledger must never break the hook.
}
process.exit(0);
