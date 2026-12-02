# QA Session Script

Issue: https://github.com/kaliaparijat/succinctly/issues/30

Branch: `issue-30`. Plan: `plan.md` (this folder).

## Problem
`browser-qa` can't verify anything behind sign-in. Its Playwright MCP starts with a fresh profile, the QA credentials are in `.env.qa.local`, and agents are not allowed to read that file. On PR #28 the first run was blocked on auth and the second only worked because the user signed in by hand in the agent's window. QA should run unattended and the model should never see the password.

## Decision
A script, `npm run qa:login -- <base-url>`, signs in as the QA user in its own Node process and writes a Playwright **storage-state** file. The Playwright MCP loads that file at launch (`--isolated --storage-state <path>`), so the browser starts signed in.

How it works:
- Reads `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` from `.env.local` and `QA_TEST_EMAIL` / `QA_TEST_PASSWORD` from `.env.qa.local` (Node's `process.loadEnvFile`; no new dependency).
- Signs in with `@supabase/ssr`'s `createServerClient` and a cookie adapter that captures what `setAll` receives. These are exactly the cookies the app's `proxy.ts` and `lib/supabase/server.ts` read, in the app's own format (chunking, encoding), so nothing is re-implemented.
- Writes the cookies for the base URL's host into `.claude/qa-evidence/auth/state.json` (already gitignored via `.claude/qa-evidence/`), mode 0600. One run, one host: the file is overwritten each time, no merging.
- Self-checks: requests `<base-url>/library` with those cookies and `redirect: 'manual'`; anything but a 200 is a failure.
- Prints only the state-file path and a one-line status. It never prints credentials, tokens or cookie values, including in error messages.

Who runs it: `browser-qa` has no Bash tool (tools are Read, Grep, Glob and MCP), and its Playwright MCP loads the state file when the agent starts, before the agent could run anything. So the **dispatcher** (the main session, or the user) runs `npm run qa:login -- <url>` immediately before spawning `browser-qa`. This refines the issue's "agent re-runs on expiry": on an expired or rejected session the agent reports "session expired, re-run `qa:login`" and the dispatcher re-runs and re-dispatches. Supabase's refresh token keeps a session valid across a normal QA run.

Lifecycle (one QA run): `qa:login` → dispatch `browser-qa` → `npm run qa:logout`. `qa:logout` deletes the state file and signs that session out server-side with a `local`-scope sign-out (revokes only this session, not the user's other sessions; to be confirmed in Phase 2). Deleting the file alone would not revoke the refresh token. A leftover file is therefore a short-lived, already-revoked artifact once cleanup has run.

Permission model (decided in review of #30): **no allow rule** is added to `.claude/settings.json`. `settings.json` rules are global (subagents inherit them) and cannot be scoped to `browser-qa`, and a command-pattern restriction in an agent's `tools:` is not supported by the docs. The dispatcher runs the script through the normal approval flow (or the user runs it with `! <command>`). One prompt per QA run is the accepted cost.

## Scope
- `scripts/qa-login.ts` (CLI) and `scripts/lib/qaSession.ts` (pure helpers), run with `node` (Node 24 strips types natively; needs Node ≥ 22.18).
- `scripts/qa-logout.ts` (delete the state file, sign the session out).
- `package.json`: two scripts, `qa:login` and `qa:logout`.
- `.claude/settings.json`: **deny** rules for editing the script files (defense in depth only, see Integrity). No allow rule.
- `__tests__/qaSession.test.ts`.
- Local, untracked: `.claude/agents/browser-qa.md` (it is gitignored by design) switches the main Playwright MCP to `--isolated --storage-state .claude/qa-evidence/auth/state.json`. The exact snippet is recorded in this spec's Verification Notes because the file itself isn't in the PR.
- A short note on the workflow in `README.md` (or CLAUDE.md, whichever already documents QA).

## Non-Goals
- WebKit and Firefox state: the same file works for them once their MCPs launch with the same flags; installing the WebKit browser (`npx @playwright/mcp install-browser webkit`) is a separate step, noted but not part of this change.
- Creating or resetting the QA user, or changing its privileges.
- Any change to app auth, `proxy.ts`, or Supabase config.
- Using the service-role key. The script only uses the public anon key and the QA user's own password.

## Security Requirements
- No standing permission: no allow rule for `qa:login`/`qa:logout` in `settings.json`; each run is approved when it is dispatched.
- The base URL is validated against an allowlist before anything runs: `http://localhost[:port]`, `http://127.0.0.1[:port]`, or `https://*.vercel.app`. Anything else is rejected. (The credentials only ever go to the Supabase URL from `.env.local`; the base URL receives just the self-check request and its cookies.)
- State file: gitignored, mode 0600, never printed or read back by an agent; agents get the path only. Deleted and the session revoked at the end of each run (`qa:logout`).
- The script never logs or echoes credentials, tokens or cookie values; tests assert that error and status output contains none of them.
- The script is sensitive code: an agent able to edit it (or `package.json`, which decides what `npm run qa:login` executes) could make it print the password or run anything as the user. A tampered script's reach is the user's whole account, not just the QA user, so the low-value QA account does not bound the risk. Protection is review of the PR plus the Integrity check below. A permission prompt shows only the command, not the code behind it, so approval is not integrity protection. The PR description calls out the new `package.json` scripts and the new `.claude/settings.json` deny rules (per the code review checklist).

### Integrity
- **Pre-flight (the real control):** before running `qa:login`, the dispatcher verifies that nothing it executes differs from the reviewed commit: `git diff --exit-code origin/main -- scripts package.json` and an empty `git status --porcelain scripts`. This catches edits to the script, its imports, or the `qa:login` entry in `package.json`, and untracked files dropped into `scripts/`. It fails closed: any difference aborts the run and is reported to the user. Documented as the dispatch step and run as part of the one approved command.
- **Defense in depth, not relied on:** `permissions.deny` for `Edit`/`Write` on `scripts/qa-login.ts`, `scripts/qa-logout.ts`, `scripts/lib/qaSession.ts` and `package.json`. As understood from the docs, these cover the built-in edit tools but not Bash (`sed`, redirects) unless the Bash sandbox is on; Phase 3 verifies this before the spec claims any protection from them.
- Rejected: `chmod 444` (the same agent can undo it) and hash pinning inside the repo (the hash is editable too).
- The QA account stays a dedicated test user with no real data.

## Acceptance Criteria
- [ ] `npm run qa:login -- http://localhost:3000` writes `.claude/qa-evidence/auth/state.json` (mode 0600) and prints only the path and a status line
- [ ] Same against a Vercel preview URL; the file holds only that run's host
- [ ] `npm run qa:logout` deletes the state file and revokes the session server-side; the old refresh token no longer works, while the user's other sessions as the QA user stay signed in
- [ ] The self-check fails loudly (non-zero exit, no secrets in output) on a wrong password, an unreachable URL, and a URL outside the allowlist
- [ ] Output and error text never contain the email, password, access/refresh tokens or cookie values (asserted by tests)
- [ ] A Playwright MCP launched with `--isolated --storage-state <file>` opens `/library` signed in, with no sign-in step
- [ ] `browser-qa` runs a QA task against the QA deck unattended, with no user action and no credential file read
- [ ] No allow rule for `qa:login`/`qa:logout` is added to `.claude/settings.json`; the diff touches no app auth code
- [ ] The pre-flight check fails closed: editing the script, its lib, the `package.json` entry, or adding an untracked file under `scripts/` each aborts the run (tried by hand)
- [ ] Deny-rule coverage verified: a built-in Edit of a protected file is blocked; whether a Bash write is blocked is recorded either way
- [ ] Used for real: `browser-qa` verifies the fix for #29

## Verification Notes
(Filled in during Phase 4.)
