# Plan: issue-30-qa-session-script

Source spec: `docs/specs/issue-30-qa-session-script/spec.md` (issue #30: https://github.com/kaliaparijat/succinctly/issues/30)
Own branch `issue-30` from main, own PR (`Closes #30`). Each phase is reviewed before the next starts and pushed after it completes. Tests are red/green per task; commits are atomic and each leaves tests green.

## Verified facts
- `proxy.ts` and `lib/supabase/server.ts` use `@supabase/ssr` `createServerClient` with a cookie `getAll`/`setAll` adapter, so the same adapter shape can capture the session cookies.
- `.gitignore` already ignores `.env*`, `.claude/qa-evidence/` and `.claude/agents/`.
- `@playwright/mcp` has `--storage-state <path>` "for isolated sessions", so it needs `--isolated`.
- `browser-qa` tools: Read, Grep, Glob, `mcp__playwright*`, `mcp__github`. No Bash.
- Node is v24.10 locally (`process.loadEnvFile`, native TypeScript stripping). `tsconfig` has `allowJs`, `strict`.
- `package.json` has no `qa:*` script; `.claude/settings.json` allows `npm run build|dev|lint` and some git/supabase commands.
- Per the docs (checked via claude-code-guide): subagents inherit the parent's permission rules, `settings.json` rules cannot be scoped per agent, and `tools:` takes whole tool names, not `Bash(pattern)`. Hence no allow rule; see the spec's Permission model and Integrity sections.

## Phases

### Phase 0 — Docs and gating
- [x] 0.1 Issue #30 opened
- [x] 0.2 Spec and this plan written; branch `issue-30` from merged main
- [ ] 0.3 Spec + plan reviewed and approved. **Stop here.**

### Phase 1 — Pure helpers (no I/O, no secrets)
- [ ] 1.1 Red: `__tests__/qaSession.test.ts` for `validateBaseUrl` (accepts localhost/127.0.0.1 with and without port and `*.vercel.app`; rejects other hosts, `http://x.vercel.app.evil.com`, userinfo tricks, non-http(s), garbage)
- [ ] 1.2 Green: `scripts/lib/qaSession.ts` `validateBaseUrl` (commit)
- [ ] 1.3 Red/green: `toStorageState(cookies, baseUrl)` converts captured cookies to Playwright's `{cookies, origins}` shape for the base URL's host and maps options (`path`, `maxAge`→`expires`, `sameSite`, `secure` from the URL scheme). One run, one host: no merging (commit)
- [ ] 1.4 Red/green: `redact(text, secrets)` removes every secret value from any string; used on all output and errors (commit)
- [ ] 1.5 `npm run test`, `npm run lint`, `npm run build`. **Stop here for review.**

### Phase 2 — The script
- [ ] 2.1 Red/green: `signInAndCapture(env, fetchImpl?)` with the Supabase client injected/mocked in tests: success returns the captured cookies; a bad password rejects with an error that contains no secret (commit)
- [ ] 2.2 `scripts/qa-login.ts` CLI: parse arg, `validateBaseUrl`, load env files, sign in, write state file (0600, directory created, overwritten), self-check `/library` with `redirect: 'manual'`, print path + status only; every error goes through `redact` (commit)
- [ ] 2.3 Red/green: `scripts/qa-logout.ts` removes the state file (no error if absent) and signs the session out with `local` scope. First confirm that `local` scope revokes this session's refresh token and leaves other sessions alone; if it doesn't, record that and stop for a decision (commit)
- [ ] 2.4 `package.json`: `"qa:login"` and `"qa:logout"` entries (own commit, so the reviewed diff for the checklist is obvious)
- [ ] 2.5 Manual: run against `http://localhost:3000` (dev server up) and a preview URL; confirm file mode, single host, nothing sensitive printed, and that `qa:logout` removes the file and the old refresh token stops working. **Stop here for review.**

### Phase 3 — Integrity, deny rules, agent wiring
- [ ] 3.1 Verify deny-rule semantics before writing any: does `permissions.deny` on `Edit(<file>)` block the built-in Edit/Write, and does a Bash `sed`/redirect to the same file get blocked or not (with and without the Bash sandbox)? Record the result in the spec
- [ ] 3.2 `.claude/settings.json`: **deny** `Edit`/`Write` for `scripts/qa-login.ts`, `scripts/qa-logout.ts`, `scripts/lib/qaSession.ts`, `package.json`, as defense in depth. No allow rule (own commit; message states it is not the primary control)
- [ ] 3.3 Pre-flight: put the check (`git diff --exit-code origin/main -- scripts package.json` and empty `git status --porcelain scripts`) in the documented dispatch command. Try by hand that each of these aborts it: edit the script, edit `scripts/lib/qaSession.ts`, change the `qa:login` entry in `package.json`, add an untracked file under `scripts/`
- [ ] 3.4 Local, untracked: update `.claude/agents/browser-qa.md` so the main `playwright` MCP args are `["-y","@playwright/mcp@latest","--isolated","--storage-state",".claude/qa-evidence/auth/state.json"]`, and add one line to its instructions: if redirected to `/signin`, report "session expired, re-run `npm run qa:login -- <url>`" and stop. Record the snippet in the spec
- [ ] 3.5 Workflow note (README or CLAUDE.md): run the pre-flight + `qa:login` before dispatching `browser-qa`, and `qa:logout` after. **Stop here for review.**

### Phase 4 — End-to-end verification
- [ ] 4.1 Pre-flight, `qa:login` against the preview, dispatch `browser-qa` against the QA deck with no user action; it must reach `/library` signed in and read cards; then `qa:logout`
- [ ] 4.2 Negative checks: wrong URL host rejected; delete the state file and confirm the agent reports "session expired" rather than guessing; confirm no credential text appears in any tool output or transcript; confirm the revoked session no longer works
- [ ] 4.3 Record results and the agent snippet in the spec's Verification Notes; tick the acceptance criteria; open the PR with the `package.json` scripts and `.claude/settings.json` deny rules called out

## Risks
- The state file is a credential. Mitigated by gitignore, 0600, path-only handoff, and a dedicated low-value QA account; still treat it as sensitive.
- A tampered script or `package.json` runs as the user with full reach. The pre-flight check is the control; the deny rules are belt and braces and may not cover Bash writes (verified in 3.1, not assumed).
- The pre-flight compares against `origin/main`; if the branch under review legitimately changes these files (as this PR does), the check is run against that PR's reviewed head instead. Defined in 3.3.
- The MCP loads the state at launch; a long QA run past refresh-token expiry would fail mid-run. Normal runs are minutes, so accepted.
- Preview URLs change per branch/PR; the script is cheap to re-run, and the merged state file keeps earlier hosts.
- If the Playwright MCP version in `browser-qa.md` (`@latest`) changes flag behavior, Phase 4 catches it on the next run.
