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
- Writes the cookies for the base URL's host into `.claude/qa-evidence/auth/state.json` (already gitignored via `.claude/qa-evidence/`), mode 0600, merging with cookies for other hosts already in the file so one state file covers `localhost` and each preview.
- Self-checks: requests `<base-url>/library` with those cookies and `redirect: 'manual'`; anything but a 200 is a failure.
- Prints only the state-file path and a one-line status. It never prints credentials, tokens or cookie values, including in error messages.

Who runs it: `browser-qa` has no Bash tool (tools are Read, Grep, Glob and MCP), and its Playwright MCP loads the state file when the agent starts, before the agent could run anything. So the **dispatcher** (the main session, or the user) runs `npm run qa:login -- <url>` immediately before spawning `browser-qa`. This refines the issue's "agent re-runs on expiry": on an expired or rejected session the agent reports "session expired, re-run `qa:login`" and the dispatcher re-runs and re-dispatches. Supabase's refresh token keeps a session valid across a normal QA run.

## Scope
- `scripts/qa-login.ts` (CLI) and `scripts/lib/qaSession.ts` (pure helpers), run with `node` (Node 24 strips types natively; needs Node ≥ 22.18).
- `package.json`: one script, `qa:login`.
- `.claude/settings.json`: one allow rule for `npm run qa:login`.
- `__tests__/qaSession.test.ts`.
- Local, untracked: `.claude/agents/browser-qa.md` (it is gitignored by design) switches the main Playwright MCP to `--isolated --storage-state .claude/qa-evidence/auth/state.json`. The exact snippet is recorded in this spec's Verification Notes because the file itself isn't in the PR.
- A short note on the workflow in `README.md` (or CLAUDE.md, whichever already documents QA).

## Non-Goals
- WebKit and Firefox state: the same file works for them once their MCPs launch with the same flags; installing the WebKit browser (`npx @playwright/mcp install-browser webkit`) is a separate step, noted but not part of this change.
- Creating or resetting the QA user, or changing its privileges.
- Any change to app auth, `proxy.ts`, or Supabase config.
- Using the service-role key. The script only uses the public anon key and the QA user's own password.

## Security Requirements
- The permission rule allows only the exact command shape `npm run qa:login -- <url>`; no broad `node` or file-read allowance.
- The base URL is validated against an allowlist before anything runs: `http://localhost[:port]`, `http://127.0.0.1[:port]`, or `https://*.vercel.app`. Anything else is rejected. (The credentials only ever go to the Supabase URL from `.env.local`; the base URL receives just the self-check request and its cookies.)
- State file: gitignored, mode 0600, never printed or read back by an agent; agents get the path only.
- The script never logs or echoes credentials, tokens or cookie values; tests assert that error and status output contains none of them.
- The script is sensitive code: an agent able to edit it could make it print the password. Changes to it are reviewed in the PR; the PR description calls out the new `package.json` script and the widened `.claude/settings.json` (per the code review checklist).
- The QA account stays a dedicated test user with no real data.

## Acceptance Criteria
- [ ] `npm run qa:login -- http://localhost:3000` writes `.claude/qa-evidence/auth/state.json` (mode 0600) and prints only the path and a status line
- [ ] Same against a Vercel preview URL; both hosts' cookies coexist in the one file
- [ ] The self-check fails loudly (non-zero exit, no secrets in output) on a wrong password, an unreachable URL, and a URL outside the allowlist
- [ ] Output and error text never contain the email, password, access/refresh tokens or cookie values (asserted by tests)
- [ ] A Playwright MCP launched with `--isolated --storage-state <file>` opens `/library` signed in, with no sign-in step
- [ ] `browser-qa` runs a QA task against the QA deck unattended, with no user action and no credential file read
- [ ] The permission rule is limited to `npm run qa:login`; the diff touches no app auth code
- [ ] Used for real: `browser-qa` verifies the fix for #29

## Verification Notes
(Filled in during Phase 4.)
