#

# MVP: A modern flashcard app, built for the age of AI

## Mission Statement
The tool for everyone to learn, practice active recall and spaced repetition, leveraging AI to advance more quickly then traditional flashcards allow!  

## Project Overview
A mobile-first flashcard application built for active recall and spaced repetition.
The core differentiator is AI-graded free-text answers — users type their recall
response and an AI evaluates it for conceptual correctness against the card's
reference answer. This removes self-grading bias and makes spaced repetition
intervals more accurate.

Built for a wider audience from day one, with the developer as the primary
test user during early development. iOS app is a later-stage target; the MVP
is a responsive web app.

---

## The Problem Being Solved
Existing flashcard tools (Anki, Quizlet) require users to self-grade their
recall, which is unreliable. AI-evaluated active recall solves this — the model
grades conceptual understanding, not word-for-word matching, and feeds accurate
scores into the spaced repetition algorithm.

---

## Tech Stack

### Frontend
- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI approach:** Mobile-first, responsive

### Backend
- **Platform:** Next.js API routes / Server Actions (no separate backend)
- **Database:** Supabase (Postgres)
- **Auth:** Supabase Auth

### AI Grading Layer
- **Architecture:** Abstracted behind a single interface — provider is swappable
  via environment config without touching application logic
- **Current provider:** Claude (Anthropic) — swappable via `AI_PROVIDER` env var

---

## Core Data Model

### Users
Managed by Supabase Auth. Profile table for preferences.

### Decks
- id, user_id, title, palette, created_at

### Cards
- id, deck_id, question, reference_answer, position, created_at
- `reference_answer` is what the AI grades against

---

## Specs & Roadmap

- Upcoming features and improvements: `docs/specs/`
- Exploratory ideas: `docs/ideas/`
- Iteration 2 (AI grading, spaced repetition): `docs/ideas/iteration-2.md`

A spec is a single file (`docs/specs/<name>.md`) by default. Once a spec
picks up its own implementation-tracking artifacts during a real build-out
— a `plan.md` task breakdown, a `todo.md` checklist — give it its own
folder instead: `docs/specs/<name>/spec.md` alongside `plan.md`/
`todo.md`, rather than leaving those loose elsewhere in the repo. Don't
restructure a spec into a folder preemptively — monly once it actually has
more than the one file.

---

## Idea → Issue → Spec Workflow

Ideas start as rough brainstorms in `docs/ideas/`. When one is ready to build:

1. A GitHub issue is the durable, external record of what's being proposed and
   why. Short, descriptive title; labeled `enhancement` or `bug`. The developer
   often opens it as a problem statement; don't edit their issue body. Whoever
   opens it, the problem, the approaches considered and the decision made must
   end up recorded on the issue (in the body, or in a comment you post once the
   decision is made).
2. Before writing code, produce a spec and then a plan from it (the spec: problem,
   approaches considered, decision, scope, non-goals, behavior, acceptance
   criteria; the plan: phases of red-test-then-green tasks plus the browser
   check). Where they live depends on size:
   - **Small bug or change** (one phase, one clear fix): post the spec and plan
     as a single comment on the issue. No files in `docs/specs/`. Tick the plan's
     checklist by editing that comment; put verification results in the PR
     description.
   - **Feature, or a bug that is multi-phase, cross-cutting or needs a real
     design decision:** check in `docs/specs/issue-N-<name>.md` linking back to
     the issue URL (a folder with `spec.md` and `plan.md` once it has both; see
     "Specs & Roadmap"). If a small bug outgrows an issue comment, move the plan
     into the repo and link it from the issue.
3. The developer approves the plan (see "Plan approval") before code is written.
4. Branch and commits for the work are named `issue-N`.
5. Delete the original `docs/ideas/<name>.md` once promoted — the issue (and spec,
   if there is one) are the source of truth from that point on.

Put the "why" where a future reader will find it: in the issue and the commit
messages, and reference the issue number in a code comment where the reason isn't
obvious.

---

## Key Engineering Principles

1. **AI provider is always abstracted.** No provider SDK imported outside of provider-specific adapter files.
2. **Mobile-first always.** Build and test on mobile viewport first. Desktop is an enhancement.
3. **No AI calls on the client.** All AI grading happens in Server Actions or API routes. API keys never touch the browser.
4. **Spaced repetition accuracy depends on grading quality.** The AI grading prompt is the most important logic in the app — iterate carefully.
5. **Ship and use it.** The developer is the primary test user. If it's not useful enough to use personally, it's not ready for others.
6. **Type refactors: look repo-wide, propose, and let the developer decide.** Whenever a type refactor
   is requested or introduced at one place (e.g. replacing a repeated `'question' | 'answer'` union
   with a named type), also search the rest of the repo for the same duplication or pattern. Present
   what you found as a concrete changeset (files and the change in each) and ask the developer for
   permission before applying it. Don't silently widen the change, and don't silently skip it. Whether
   a repo-wide update is worth the effort is a judgment call between you and the developer; the
   developer gives final consent. Consistency is the goal, so recommend the repo-wide change unless
   it is a significant effort or risk, and say so if it is.

---

## Code Review Checklist

When reviewing any PR, always check:

1. **`package.json` scripts** — verify `build`, `dev`, `lint`, `test` don't contain unexpected commands. `.claude/settings.json` auto-approves `npm run build` etc., so a malicious script runs without a prompt.
2. **`.claude/settings.json` changes** — any PR that widens the allowlist needs explicit justification.
3. **`app/actions/` and API routes** — no unexpected external calls or env var leaks.
4. **New dependencies** — check for typosquatting before `npm install`.

---

## Planning and Testing

- Tests are part of each implementation task, not a closing step. For any task that changes
  behavior, write the failing test first, make it pass with the smallest change, then move on.
- A plan's end-to-end or manual check (e.g. a live browser run) supplements the unit and component
  tests. It never replaces them.
- Plans and todo lists for a spec follow this order per behavior change: red test, green
  implementation, then the next task.
- Commit atomically: one logical change per commit (e.g. a migration, a server action and its
  tests, a UI change and its tests), each leaving the tests green. Never squash a whole feature
  into a single commit before opening a PR.

### Plan approval

The spec and plan are reviewed and approved by the developer before any code is written
(see "Idea → Issue → Spec Workflow" for where they live). After that, "Autonomy" below applies.

---

## Autonomy

Once a plan is approved, work through all its phases without stopping between them.
When the last phase is done: push the branch and open a PR (short body, `Closes #N`;
verify `closingIssuesReferences`). No need to ask first.

Always ask before: merging, force-pushing, deleting branches or issues, closing any
issue other than the one the PR targets, or changing `.claude/settings.json`.

Stop and ask whenever a decision is genuinely the developer's (scope, approach, a
failing test you can't explain).

---

## PR Descriptions
Keep them short — a summary of a few bullets and a test plan, not a
restatement of the diff. Skip sections that don't apply rather than writing
"N/A." Save narrative detail (why a decision was made, alternatives
considered) for the spec/commit, not the PR body.

---

## Design Reference
All design tokens, screen specs, animations, and component breakdown:
`design_handoff_succinctly/README.md`

Auth screen: V3 (form sits on Butter-yellow flashcard; flips 480ms to toggle sign-in/sign-up)
Study mode iteration 1: flip card only (no AI grading, no typing)

**Screenshots in `design_handoff_succinctly*/screens/` are not reliable for
geometry.** They're exported at a fixed capture size that doesn't match the
prototype's own stated viewport targets, so they can visually misrepresent
proportions (e.g. a full-bleed card has read as short/square in a capture
that didn't match the 390×844 target). Treat the HTML prototype and its
README as the source of truth for layout; screenshots are fine for visual
tokens (color/type/spacing) only.

**When a spec cites a design screen for *dynamic* layout behavior** (fills
available space, responsive, flex-based — as opposed to static visual
tokens), state that behavior explicitly in the spec's own Behavior/
Acceptance Criteria section rather than just pointing at "Screen N." A
screenshot only shows one viewport size; even a correctly-captured one
can't distinguish a fixed-height element from one that expands to fill its
container — only prose (or reading the actual layout code) encodes that
distinction. This is how `mobile-study-viewer.md` and
`mobile-card-editor.md` ended up shipping a fixed-height card instead of
the intended full-bleed one: "full-bleed" was mentioned once in each
spec's Problem section but never became its own checkable Acceptance
Criterion.
