#!/usr/bin/env node
// Activate .githooks via native git config core.hooksPath (Zero Husky, Zero npm deps)

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const hooksDir = path.resolve('.githooks');
if (!fs.existsSync(hooksDir)) {
  console.error('Error: .githooks directory not found in current repository root.');
  process.exit(1);
}

for (const hookName of ['pre-commit', 'pre-push']) {
  const p = path.join(hooksDir, hookName);
  if (fs.existsSync(p) && process.platform !== 'win32') {
    fs.chmodSync(p, 0o755);
  }
}

execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { stdio: 'inherit' });
console.log('✓ Enabled native Git guardrails via `git config core.hooksPath .githooks`.');
