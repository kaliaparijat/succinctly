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
- [x] Display math has no `fontSize` set on its wrapper in `MarkdownRenderer`; a test asserts it (guards the cause only; jsdom loads no CSS, so it cannot prove the rendered size)
- [x] In the browser, display math renders at 1.05× the surrounding card text (the shared `.katex` rule), matching inline math, on mobile (390×844) and desktop (1280×800): computed 16.8px beside 16px
- [x] Inline math still looks right at the chosen `.katex` size (before/after compared)
- [x] A long display formula still scrolls horizontally (`overflow-x-auto`) instead of overflowing the card
- [x] The chosen `.katex` value and the reason are recorded in the Verification Notes below

## Verification Notes
Run 2026-12-22 against `npm run dev` on branch `issue-29`, Chrome DevTools, throwaway card in the QA deck (inline math, `$$\int_0^1 x^2\,dx=\frac13$$`, `$$E=mc^2$$`, and a 52-term `$$a+b+…$$`).

| Viewport | Card text | Display `.katex` | Inline `.katex` | Long formula (scrollWidth / clientWidth) |
|---|---|---|---|---|
| 1280×800 | 16px | 16.8px | 16.8px | 1499 / 612, `overflow-x: auto`, no page overflow |
| 390×844 (mobile, touch) | 16px | 16.8px | 16.8px | 1499 / 326, `overflow-x: auto`, no page overflow |

Before the fix display math was 16 × 0.8 × 1.05 = 13.4px (the 0.8em wrapper compounded with `.katex`).

**Chosen value: keep `.katex { font-size: 1.05em }` (no CSS change).** With the wrapper gone, the cap height of the math matches the Inter Tight text beside it. I compared 1.15em on desktop (18.4px): the math reads slightly large next to the text. Inline math was already at 1.05em (it never had the wrapper), so it is unchanged. Judged by eye in one browser (Chromium); not checked in WebKit or on a real phone.

Test data: the throwaway card (QA deck, id `ff26098d-95aa-4b15-b153-cfcd1ad6d3e5`) could not be deleted from the UI because the empty-card delete is still a TODO (#23); it needs removing from the database.
