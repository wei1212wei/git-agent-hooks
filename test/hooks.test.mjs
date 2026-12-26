import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditStagedFiles, auditPrePushRefs } from '../src/guard.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('auditStagedFiles blocks .env, synthetic API keys, merge conflicts & oversized files while allowing .env.example', () => {
  // Dynamically assemble synthetic token at runtime to avoid static secret scanner false positives
  const fakeKey = ['sk', 'ant', 'api03', 'abcdefghijklmnopqrstuvwxyz123456'].join('-');

  const clean = auditStagedFiles([
    { path: '.env.example', bytes: 120, addedLines: ['API_KEY=YOUR_API_KEY', 'PORT=3000'] },
    { path: 'src/app.js', bytes: 400, addedLines: ['export const ok = true;'] },
  ]);
  assert.equal(clean.ok, true);

  const bad = auditStagedFiles([
    { path: '.env.local', bytes: 50, addedLines: ['FOO=bar'] },
    { path: 'src/config.js', bytes: 200, addedLines: [`const k = "${fakeKey}";`, '<<<<<<< HEAD'] },
    { path: 'assets/dump.json', bytes: 600 * 1024, addedLines: ['{}'] },
  ]);
  assert.equal(bad.ok, false);
  const codes = new Set(bad.violations.map((v) => v.code));
  assert.ok(codes.has('SENSITIVE_FILENAME'));
  assert.ok(codes.has('SECRET_LEAK_ANTHROPIC_KEY'));
  assert.ok(codes.has('MERGE_CONFLICT_MARKER'));
  assert.ok(codes.has('OVERSIZED_FILE'));
});

test('auditPrePushRefs blocks direct pushes to main/master while allowing feature branches & explicit override', () => {
  const blocked = auditPrePushRefs('refs/heads/main 1111111 refs/heads/main 0000000\n');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.violations[0].code, 'PROTECTED_BRANCH_PUSH');

  const allowedFeat = auditPrePushRefs('refs/heads/feat/login 1111111 refs/heads/feat/login 0000000\n');
  assert.equal(allowedFeat.ok, true);

  const override = auditPrePushRefs('refs/heads/main 1111111 refs/heads/main 0000000\n', { allowMainPush: true });
  assert.equal(override.ok, true);
});

test('real temp Git repo integration: pre-commit blocks secret & passes clean commit; pre-push blocks main', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'git-agent-hooks-'));
  try {
    fs.cpSync(path.join(repoRoot, '.githooks'), path.join(tmp, '.githooks'), { recursive: true });
    fs.cpSync(path.join(repoRoot, 'src'), path.join(tmp, 'src'), { recursive: true });
    if (process.platform !== 'win32') {
      fs.chmodSync(path.join(tmp, '.githooks', 'pre-commit'), 0o755);
      fs.chmodSync(path.join(tmp, '.githooks', 'pre-push'), 0o755);
    }

    const git = (args) => execFileSync('git', args, { cwd: tmp, encoding: 'utf8' });
    git(['init', '-b', 'main']);
    git(['config', 'user.email', 'test@example.com']);
    git(['config', 'user.name', 'Test User']);
    git(['config', 'core.hooksPath', '.githooks']);

    // 1. Clean commit succeeds
    fs.writeFileSync(path.join(tmp, 'hello.txt'), 'safe content\n');
    git(['add', 'hello.txt']);
    const cleanCommit = spawnSync('git', ['commit', '-m', 'init'], { cwd: tmp, encoding: 'utf8' });
    assert.equal(cleanCommit.status, 0, cleanCommit.stderr);

    // 2. Staged synthetic secret is blocked by pre-commit hook
    const fakeGh = ['ghp', '1234567890abcdefghijklmnopqrstuvwxyz'].join('_');
    fs.writeFileSync(path.join(tmp, 'leak.txt'), `TOKEN=${fakeGh}\n`);
    git(['add', 'leak.txt']);
    const blockedCommit = spawnSync('git', ['commit', '-m', 'accidental leak'], { cwd: tmp, encoding: 'utf8' });
    assert.notEqual(blockedCommit.status, 0);
    assert.ok(blockedCommit.stderr.includes('SECRET_LEAK_GITHUB_TOKEN'));

    // 3. pre-push script blocks main refspec
    const prePushRes = spawnSync(process.execPath, [path.join(tmp, '.githooks', 'pre-push')], {
      cwd: tmp,
      input: 'refs/heads/main 1111111 refs/heads/main 0000000\n',
      encoding: 'utf8',
    });
    assert.equal(prePushRes.status, 1);
    assert.ok(prePushRes.stderr.includes('PROTECTED_BRANCH_PUSH'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
