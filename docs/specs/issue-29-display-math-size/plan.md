# Plan: issue-29-display-math-size

Source spec: `docs/specs/issue-29-display-math-size/spec.md` (issue #29: https://github.com/kaliaparijat/succinctly/issues/29)
Own branch `issue-29` from merged main, own PR (`Closes #29`). Phases run back to back once the plan is approved (CLAUDE.md "Autonomy"); push and open the PR after the last one.

## Verified facts
- Display math: `MarkdownRenderer.tsx:20-25` renders `katex.renderToString(..., { displayMode: true })` inside `<div style={{ fontSize: '0.8em' }} className="overflow-x-auto">`.
- `app/globals.css:117-118`: `.katex { font-size: 1.05em }`, `.katex-display { margin: 0 }`.
- Existing test: `__tests__/MarkdownRenderer.test.tsx:16`, "renders a math block via KaTeX" (only checks `.katex` exists).

## Phases

### Phase 1 — Wrapper size
- [x] 1.1 Red: in `MarkdownRenderer.test.tsx`, a display-math block's wrapper has no inline `fontSize` (and still has `overflow-x-auto`)
- [x] 1.2 Green: drop `style={{ fontSize: '0.8em' }}` from the display-math wrapper (commit: test and change together, tests green)
- [x] 1.3 `npm run test`, `npm run lint`, `npm run build` (343 tests green; lint clean on touched files; build ok)

### Phase 2 — Live tuning and verification
- [ ] 2.1 Chrome DevTools at 390×844 and 1280×800: a card with a `$$…$$` formula, inline math and plain text. Compare `.katex` 1.05em / 1.15em / 1.21em by overriding the rule in DevTools first
- [ ] 2.2 Apply the chosen value in `app/globals.css` only if it differs from 1.05em (commit). Check inline math before/after
- [ ] 2.3 Check a long formula scrolls horizontally inside the card
- [ ] 2.4 Record the value and reasoning in the spec's Verification Notes; tick the acceptance criteria. Open the PR

## Risks
- `.katex` is shared by inline and display math, so raising it also enlarges inline math. If inline looks too big at the value display needs, scope the larger size to display math (`.katex-display .katex`) instead.
- The QA deck has no `$$` card; a test card is needed in Phase 2 (create it by hand in the QA account and delete it afterwards, or edit a throwaway card). jsdom cannot measure rendered size, so Phase 2 carries the visual verification.
