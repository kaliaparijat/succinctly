# Study Viewer Typography

Issue: https://github.com/kaliaparijat/succinctly/issues/26

Branch: `issue-26`. Plan: `plan.md` (this folder). Split off the card-scrolling bug: https://github.com/kaliaparijat/succinctly/issues/27.

## Problem
Viewing and editing a card use different typography.

- The viewers render Instrument Serif (27px mobile, fluid 20–40px desktop, centered, negative letter-spacing). The editor textarea is JetBrains Mono (12.5px mobile / 14px desktop, line height 1.65). The mono box comes from `design_handoff_succinctly/card_editor_improvements/README.md:103` and is specified for the raw-Markdown textarea only; the handoff sets rendered content in serif.
- Bold looks broken: `.rt strong` keeps `font-weight: 400` and draws a faint highlighter underline, because Instrument Serif is loaded at 400 only.
- List items are styled differently from text blocks (bug from #18): `MarkdownRenderer` puts `rt` only on text blocks, so `.rt strong` and `.rt .ic` skip `<ul>`/`<li>`.
- `MarkdownRenderer` centers single-text-block cards and the placeholder; the viewers also center their text container.
- The 12.5px mobile textarea makes iOS Safari auto-zoom on focus.

## Decision
One shared card type style for the textarea and the Markdown renderer: **Inter Tight, 16px, line height 1.5, left- and top-aligned**. Saving a card changes only what Markdown renders, never the face's font family, size, weight, line height or alignment. This matches Slack, Trello, GitHub and LinkedIn (proportional fonts, same in editing and reading).

Chosen after a side-by-side comparison (JetBrains Mono 14/16/18/20px, Instrument Serif 27px, Inter Tight 14/15/16px; mobile 390px and a 640×420 desktop card):

- Mono is wide: about 30% more vertical space than Inter Tight at the same size, so long cards scroll sooner.
- 14px looked small on a phone; 16px is the iOS no-zoom threshold and the readable phone size.
- Instrument Serif is a display face with no bold weight; centered text rejected.

Values live behind CSS variables (`--card-font`, `--card-font-size`, `--card-line-height`) applied through one `.card-text` class. A per-breakpoint size is a media-query override; a per-user font is setting the variable on a wrapper. No prop threading.

## Scope
`MarkdownRenderer.tsx`, `MarkdownFace.tsx` (textarea class), `CodeBlock.tsx`, `DesktopStudyViewer.tsx`, `MobileStudyViewer.tsx`, `DesktopCardEditor.tsx`, `MobileCardEditor.tsx`, `app/layout.tsx`, `app/globals.css`, and their tests.

## Non-Goals
- Fixing the card-scrolling bug (#27).
- Per-deck or per-user font setting, content-based font switching.
- Any change to UI labels, the toolbar, the Q/A toggle, hints or code highlighting colors (mono stays for labels and code).
- Changing the Markdown parser or the stored string.

## Behavior
- **Typography:** the editing textarea and the rendered face (`MarkdownRenderer` root) both carry `.card-text`: Inter Tight, 16px, line height 1.5, normal letter-spacing. Same family, size, weight and line height in both states.
- **Alignment (dynamic):** text is left-aligned and top-aligned in both states, with no vertical centering (`my-auto` removed). The renderer no longer centers single-block cards or the placeholder. The text fills the card's available width and the face scrolls vertically when the content is long (the existing `overflow-y-auto` scroller and padding are kept).
- **Bold / italic:** real Inter Tight 700 and italic; the highlighter underline is removed. This needs Inter Tight 700 and italic styles loaded in `app/layout.tsx`.
- **Lists:** `<ul>`/`<li>` render exactly like text blocks (`rt`, inherited font, no `0.92em`), so bold and inline code inside list items match.
- **Code:** inline code is JetBrains Mono at 0.88em; code blocks at 0.85em of the base. Both scale with `--card-font-size`; the separate `size`/`codeSize` props are retired.
- **Math:** KaTeX keeps its own font; checked for acceptable look next to Inter in verification.
- **Layout unchanged:** padding, card size and the toolbar/header stay as in #20 and #18. Toggling view ↔ edit must not shift a single-paragraph card's text.

## Acceptance Criteria
- [x] Textarea and rendered face share `.card-text`; one test asserts both
- [x] Inter Tight 16px, line height 1.5 in the textarea and rendered face on mobile and desktop (checked at 390×844 and 1280×800)
- [x] Rendered text, list items and placeholder are left-aligned; no centering in `MarkdownRenderer` or the viewers
- [x] Rendered text is top-aligned in both viewers (no `my-auto`); a long card still scrolls inside the existing scroller
- [x] Bold renders at weight 700, italic is a real italic; highlighter removed
- [x] Bold and inline code inside list items render like in text blocks
- [x] Inline code and code blocks scale with the base size; `size`/`codeSize` props removed from `MarkdownRenderer`, `MarkdownFace` and callers
- [ ] Mobile textarea computed font size is 16px (no iOS focus zoom; confirmed on a real phone via the Vercel preview)
- [x] Toggling view ↔ edit does not resize the card and does not shift a single-paragraph card's text
- [x] KaTeX math looks acceptable next to the new font
- [x] Desktop size decided (16px or 15px override) and recorded in the Verification Notes below

## Verification Notes
Run 2026-11-29 against `npm run dev`, QA deck (card 1: bold/italic, Python code block, list, KaTeX), Chrome DevTools.

- **Mobile 390×844:** rendered root is Inter Tight, 16px / 24px, left-aligned, top-aligned; `strong` weight 700; italic is a real italic. No scroller overflow on the short card.
- **Desktop 1280×800:** same 16px / 24px; list items bold at 700; KaTeX (`n(2n+1)`) sits inline next to the text acceptably.
- **View ↔ edit:** textarea is Inter Tight 16px / 24px, left-aligned. Desktop: textarea left 333.9 vs rendered 334.0, top offset from scroller 26.0 in both. Mobile: left 31.9 vs 32.0, 18px from scroller in both. The mobile edit view sits ~13px lower on the page only because the toolbar makes the header taller.
- **Desktop size decision:** 16px kept, no media-query override (reads well; one size everywhere).
- **iOS zoom:** mobile textarea computed font size is 16px, so it can't trigger focus zoom; still to be confirmed on a real phone via the Vercel preview (4.3).
- **Observation:** a code block is slightly wider than the text column (starts ~17px left of the text edge); not changed by this work.
- Not exercised in the browser: inline code inside list items, and a long card that overflows the scroller (covered by unit tests only).
