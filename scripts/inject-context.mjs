#!/usr/bin/env node
// SessionStart hook: inject .qoder/memory/active-context.md as additionalContext.
// Prints nothing when the file is absent or empty; never throws.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_CHARS = 4000;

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
    root = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd,
      encoding: 'utf8',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim() || cwd;
  } catch {
    root = cwd;
  }

  let text = '';
  try {
    text = readFileSync(join(root, '.qoder', 'memory', 'active-context.md'), 'utf8');
  } catch {
    process.exit(0);
  }

  text = text.replace(/^\uFEFF/, '').trim().slice(0, MAX_CHARS);
  if (!text) process.exit(0);

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'SessionStart',
        additionalContext: '【活动上下文 active-context.md】\n' + text,
      },
    })
  );
} catch {
  // Injection must never break the session.
}
process.exit(0);
