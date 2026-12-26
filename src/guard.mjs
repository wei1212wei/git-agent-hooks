// Pure Zero-Dependency Git Pre-Commit & Pre-Push Guardrail Evaluators (Node 18+, MIT)

const SENSITIVE_FILE_RE = /(?:^|\/)(?:\.env(?:\.(?!example$|sample$|template$)[^/]+)?|[^/]+\.(?:pem|key|p12|pfx)|id_rsa|id_ed25519)$/i;

const SECRET_RULES = [
  { id: 'PEM_PRIVATE_KEY', rx: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { id: 'ANTHROPIC_KEY', rx: /\bsk-ant-[a-zA-Z0-9_-]{20,}\b/ },
  { id: 'OPENAI_KEY', rx: /\bsk-(?!ant-)(?:proj-|svcacct-)?[a-zA-Z0-9_-]{20,}\b/ },
  { id: 'GOOGLE_API_KEY', rx: /\bAIza[0-9A-Za-z_-]{30,45}\b/ },
  { id: 'GITHUB_TOKEN', rx: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/ },
  { id: 'AWS_ACCESS_KEY', rx: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: 'STRIPE_SECRET', rx: /\b(?:sk_live|rk_live|whsec)_[0-9a-zA-Z]{16,}\b/ },
  { id: 'SLACK_TOKEN', rx: /\bxox[baprs]-[0-9a-zA-Z-]{16,}\b/ },
  { id: 'JWT_TOKEN', rx: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },
  { id: 'DB_CREDENTIALS_URL', rx: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s"'`]+:[^@\s"'`]+@[^\s"'`]+/i },
];

const CONFLICT_RE = /^(?:<{7}\s|={7}$|>{7}\s)/;

export const PROTECTED_REFS = new Set([
  'refs/heads/main',
  'refs/heads/master',
  'refs/heads/production',
]);

/**
 * Audit staged files (each: { path, bytes, addedLines: string[] })
 */
export function auditStagedFiles(stagedFiles, options = {}) {
  const maxBytes = (Number(options.maxKb) > 0 ? Number(options.maxKb) : 500) * 1024;
  const violations = [];

  for (const file of stagedFiles || []) {
    const rel = String(file.path || '').replace(/\\/g, '/');
    if (SENSITIVE_FILE_RE.test(rel)) {
      violations.push({
        code: 'SENSITIVE_FILENAME',
        path: rel,
        detail: `Refusing to commit sensitive file "${rel}". Add it to .gitignore (use .env.example for templates).`,
      });
    }

    if (Number(file.bytes) > maxBytes) {
      violations.push({
        code: 'OVERSIZED_FILE',
        path: rel,
        detail: `Staged file "${rel}" is ${(file.bytes / 1024).toFixed(1)} KB (limit ${(maxBytes / 1024).toFixed(0)} KB).`,
      });
    }

    for (const line of file.addedLines || []) {
      if (CONFLICT_RE.test(line)) {
        violations.push({
          code: 'MERGE_CONFLICT_MARKER',
          path: rel,
          detail: `Unresolved Git merge conflict marker found in "${rel}".`,
        });
        break;
      }
    }

    const addedJoined = (file.addedLines || []).join('\n');
    for (const rule of SECRET_RULES) {
      if (rule.rx.test(addedJoined)) {
        violations.push({
          code: `SECRET_LEAK_${rule.id}`,
          path: rel,
          detail: `Potential ${rule.id} detected in staged additions of "${rel}".`,
        });
      }
    }
  }

  return { ok: violations.length === 0, violations };
}

/**
 * Audit Git pre-push stdin lines: `<local_ref> <local_sha> <remote_ref> <remote_sha>`
 */
export function auditPrePushRefs(stdinText, options = {}) {
  if (options.allowMainPush) {
    return { ok: true, violations: [] };
  }
  const protectedSet = options.protectedRefs ? new Set(options.protectedRefs) : PROTECTED_REFS;
  const violations = [];
  const lines = String(stdinText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    const parts = line.split(/\s+/);
    const localRef = parts[0] || '';
    const remoteRef = parts[2] || '';
    if (protectedSet.has(remoteRef)) {
      violations.push({
        code: 'PROTECTED_BRANCH_PUSH',
        ref: remoteRef,
        detail: `Direct push (${localRef || 'HEAD'} -> ${remoteRef}) is blocked. Push a feature branch & open a PR, or re-run with ALLOW_MAIN_PUSH=1 for an intentional human release.`,
      });
    }
  }

  return { ok: violations.length === 0, violations };
}
