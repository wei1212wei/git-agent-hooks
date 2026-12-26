# git-agent-hooks (Zero-Dependency Native Git Guardrails, Node 18+, MIT)

[![CI](https://github.com/wei1212wei/git-agent-hooks/actions/workflows/ci.yml/badge.svg)](https://github.com/wei1212wei/git-agent-hooks/actions/workflows/ci.yml)

**Zero-Husky, zero-`npm install`** native Git `pre-commit` and `pre-push` guardrails that protect **every repository** across **Claude Code, Cursor, Codex, Copilot, Windsurf, and human terminals** — activated in one command via `git config core.hooksPath .githooks`.

- **Why Git-Layer Hooks?** Agent-specific hooks (like `.claude/hooks/`) only fire inside one CLI. Native Git hooks enforce hard safety boundaries regardless of which editor, agent, or terminal runs `git commit` or `git push`.
- **Browser-Local Secret & Hook Studios (Zero Uploads, MIT):**
  - [Log & Prompt Secret Redactor + .env.example Sanitizer](https://wei1212wei.github.io/env-secret-redactor/)
  - [Claude Code Hooks & Permissions Studio](https://wei1212wei.github.io/claude-hooks-builder/)
  - [All 27 Free Zero-Backend Dev Tools](https://wei1212wei.github.io/)

---

## What It Blocks Automatically (<40ms, 0 Dependencies)

### 1. `.githooks/pre-commit` (Staged Diff & File Audit)
- **Sensitive filenames**: Blocks staging `.env`, `.env.*`, `*.pem`, `*.key`, `id_rsa`, `id_ed25519` (while still allowing `.env.example` / `.env.sample`).
- **Staged secret leaks**: Scans added diff lines (`git diff --cached`) for Anthropic, OpenAI, Google/Gemini, GitHub, AWS, Stripe, Slack, JWT, private PEM headers, and DB credential URLs.
- **Merge conflict markers**: Blocks committing unresolved `<<<<<<<`, `=======`, `>>>>>>>` markers.
- **Accidental oversized files**: Flags staged files over `500 KB` (configurable via `GIT_GUARD_MAX_KB`).

### 2. `.githooks/pre-push` (Protected Branch Guard)
- **Fast loop on feature branches, hard block on `main` / `master` / `production`**: Reads Git's native `pre-push` stdin refspecs (`local_ref local_sha remote_ref remote_sha`) and blocks direct pushes to `refs/heads/main`, `refs/heads/master`, or `refs/heads/production` — while letting feature branch pushes flow smoothly!
- Escape hatch for intentional human releases: `ALLOW_MAIN_PUSH=1 git push origin main`.

---

## 20-Second Install

```bash
# 1. Clone (zero npm dependencies!)
git clone https://github.com/wei1212wei/git-agent-hooks.git /tmp/git-agent-hooks

# 2. Copy .githooks + src into your repo & enable native core.hooksPath
cp -R /tmp/git-agent-hooks/.githooks /tmp/git-agent-hooks/src ./
node /tmp/git-agent-hooks/scripts/install.mjs

# 3. Verify with real temp-repo git commit & pre-push integration tests
node --test /tmp/git-agent-hooks/test/hooks.test.mjs
```

---

## Full Zero-Dependency AI & Indie Dev Starter Stack (All MIT + Green CI)

| Repository | Purpose |
| :--- | :--- |
| [git-agent-hooks](https://github.com/wei1212wei/git-agent-hooks) | Universal native `.githooks` (`pre-commit` secrets/conflicts + `pre-push` main guard — works in every editor/agent) |
| [claude-code-guardrails-kit](https://github.com/wei1212wei/claude-code-guardrails-kit) | Claude Code `.claude/settings.json` + fail-closed `PreToolUse` bash & branch hooks (`v1.0.1`) |
| [mcp-server-minimal-starter](https://github.com/wei1212wei/mcp-server-minimal-starter) | Pure Node 18+ JSON-RPC 2.0 stdio MCP server (`0` npm deps) with E2E stdio tests |
| [llm-prompt-eval-starter](https://github.com/wei1212wei/llm-prompt-eval-starter) | Zero-dep LLM prompt regression runner with hard-fail `assert` vs soft `warn` severities (`v1.1.0`) |
| [ai-context-budget-cli](https://github.com/wei1212wei/ai-context-budget-cli) | Terminal & CI repo token budget, agent-rule bloat & secret-leak auditor |
| [chrome-mv3-zero-backend-starter](https://github.com/wei1212wei/chrome-mv3-zero-backend-starter) | Review-friendly Chrome MV3 boilerplate + `privacy.html` + CWS preflight CLI |

---

## Want 50 Production AI Coding Prompts + 10 Lean Stack Rules + CLI Secret Redactor?

Grab our **[2026 AI Coding Agent Playbook & 50-Prompt Vault](https://weiwave3.gumroad.com/l/ai-coding-vault/LAUNCH25)** (**$3.75 one-time** — 25% off $5 with code `LAUNCH25`):
- 10 concise (`<35`-line) stack-specific `AGENTS.md` / `CLAUDE.md` templates
- 50 copy-paste engineering prompts (architecture, debugging, refactoring, security review & TDD — Markdown + PromptSlash JSON)
- Standalone zero-dependency Node CLI log secret redactor

*(Free `$0+` Starter Pack also available at https://weiwave3.gumroad.com/l/dpxrvc)*

## License
MIT
