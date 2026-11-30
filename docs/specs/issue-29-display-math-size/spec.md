# Display Math Size

Issue: https://github.com/kaliaparijat/succinctly/issues/29

Branch: `issue-29`. Plan: `plan.md` (this folder). Follow-up to #26 / PR #28.

## Problem
Display math (`$$…$$`) renders smaller than the surrounding card text (about 13px beside 16px). Its size was tuned for the old 24px serif and never revisited when #26 moved card text to Inter Tight 16px.

- `MarkdownRenderer.tsx:25` wraps display math in `style={{ fontSize: '0.8em' }}`.
- `app/globals.css:117` sets `.katex { font-size: 1.05em }`, overriding KaTeX's own 1.21em default, and it compounds with the wrapper: 0.8 × 1.05 ≈ 0.84em.

## Decision
Display math sits at the card text's base size: remove the `0.8em` wrapper size so the shared `.katex` rule is the only multiplier. The exact `.katex` value is chosen by eye in the browser (candidates: 1.05em as is, 1.15em, KaTeX's 1.21em) on a card with both display and inline math, then recorded here. Sizing stays in the shared styles, not in per-viewer props (as in #26).

## Scope
`MarkdownRenderer.tsx`, `app/globals.css` (only if the `.katex` value changes), and `__tests__/MarkdownRenderer.test.tsx`.

## Non-Goals
- Inline math (`$…$`) is reported fine. If the live tuning shows the shared `.katex` change affects it, check it explicitly rather than assuming.
- No KaTeX version, font or CSS-import change; no change to `lib/markdown.ts` parsing.

## Acceptance Criteria
- [ ] Display math has no `fontSize` set on its wrapper in `MarkdownRenderer`; a test asserts it
- [ ] In the browser, display math reads at the same visual size as the text around it on mobile (390×844) and desktop (1280×800)
- [ ] Inline math still looks right at the chosen `.katex` size (before/after compared)
- [ ] A long display formula still scrolls horizontally (`overflow-x-auto`) instead of overflowing the card
- [ ] The chosen `.katex` value and the reason are recorded in the Verification Notes below

## Verification Notes
(Filled in during Phase 2.)
