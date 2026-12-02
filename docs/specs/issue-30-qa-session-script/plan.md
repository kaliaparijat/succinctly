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

## Phases

### Phase 0 — Docs and gating
- [x] 0.1 Issue #30 opened
- [x] 0.2 Spec and this plan written; branch `issue-30` from merged main
- [ ] 0.3 Spec + plan reviewed and approved. **Stop here.**

### Phase 1 — Pure helpers (no I/O, no secrets)
- [ ] 1.1 Red: `__tests__/qaSession.test.ts` for `validateBaseUrl` (accepts localhost/127.0.0.1 with and without port and `*.vercel.app`; rejects other hosts, `http://x.vercel.app.evil.com`, userinfo tricks, non-http(s), garbage)
- [ ] 1.2 Green: `scripts/lib/qaSession.ts` `validateBaseUrl` (commit)
- [ ] 1.3 Red/green: `toStorageState(cookies, baseUrl, existing?)` converts captured cookies to Playwright's `{cookies, origins}` shape for the base URL's host, maps options (`path`, `maxAge`→`expires`, `sameSite`, `secure` from the URL scheme), and replaces only that host's cookies while keeping others (commit)
- [ ] 1.4 Red/green: `redact(text, secrets)` removes every secret value from any string; used on all output and errors (commit)
- [ ] 1.5 `npm run test`, `npm run lint`, `npm run build`. **Stop here for review.**

### Phase 2 — The script
- [ ] 2.1 Red/green: `signInAndCapture(env, fetchImpl?)` with the Supabase client injected/mocked in tests: success returns the captured cookies; a bad password rejects with an error that contains no secret (commit)
- [ ] 2.2 `scripts/qa-login.ts` CLI: parse arg, `validateBaseUrl`, load env files, sign in, write state file (0600, directory created, merged), self-check `/library` with `redirect: 'manual'`, print path + status only; every error goes through `redact` (commit)
- [ ] 2.3 `package.json`: `"qa:login": "node scripts/qa-login.ts"` (own commit, so the reviewed diff for the checklist is obvious)
- [ ] 2.4 Manual: run against `http://localhost:3000` (dev server up) and the issue-29/30 preview URL; confirm file mode, merged hosts, and that nothing sensitive is printed. **Stop here for review.**

### Phase 3 — Permission and agent wiring
- [ ] 3.1 `.claude/settings.json`: allow only `npm run qa:login`, narrowest pattern that matches `-- <url>` (confirm the matching syntax first; own commit with the justification in the message)
- [ ] 3.2 Local, untracked: update `.claude/agents/browser-qa.md` so the main `playwright` MCP args are `["-y","@playwright/mcp@latest","--isolated","--storage-state",".claude/qa-evidence/auth/state.json"]`, and add one line to its instructions: if redirected to `/signin`, report "session expired, re-run `npm run qa:login -- <url>`" and stop. Record the snippet in the spec
- [ ] 3.3 Short workflow note (README or CLAUDE.md): run `npm run qa:login -- <url>` before dispatching `browser-qa`. **Stop here for review.**

### Phase 4 — End-to-end verification
- [ ] 4.1 Run `qa:login` against the preview, dispatch `browser-qa` against the QA deck with no user action; it must reach `/library` signed in and read cards
- [ ] 4.2 Negative checks: wrong URL host rejected; delete the state file and confirm the agent reports "session expired" rather than guessing; confirm no credential text appears in any tool output or transcript
- [ ] 4.3 Record results and the agent snippet in the spec's Verification Notes; tick the acceptance criteria; open the PR with the `package.json` and `.claude/settings.json` changes called out

## Risks
- The state file is a credential. Mitigated by gitignore, 0600, path-only handoff, and a dedicated low-value QA account; still treat it as sensitive.
- `.claude/settings.json` is auto-approved config, so a too-broad rule is a real exposure. Phase 3.1 starts by confirming the pattern semantics rather than guessing.
- The MCP loads the state at launch; a long QA run past refresh-token expiry would fail mid-run. Normal runs are minutes, so accepted.
- Preview URLs change per branch/PR; the script is cheap to re-run, and the merged state file keeps earlier hosts.
- If the Playwright MCP version in `browser-qa.md` (`@latest`) changes flag behavior, Phase 4 catches it on the next run.
