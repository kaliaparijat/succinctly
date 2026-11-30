# Plan: issue-26-study-viewer-typography

Source spec: `docs/specs/issue-26-study-viewer-typography/spec.md`
(issue #26: https://github.com/kaliaparijat/succinctly/issues/26)
Delivered on the `issue-26` branch in its own PR. Each phase is reviewed before the next starts, and pushed after it completes.

## Context

The viewers render Instrument Serif centered and the editor textarea is JetBrains Mono. This plan puts both on one shared `.card-text` class (Inter Tight 16px, line height 1.5, left/top-aligned) driven by CSS variables, and fixes bold, lists and inline code on the way.

## Verified facts

- `app/layout.tsx`: Inter Tight loads weights 300/400/500/600, no 700, no italic.
- `MarkdownRenderer.tsx`: `rt font-display` on text blocks only; `<ul className="font-display …" style={{fontSize:'0.92em'}}>` has no `rt`; `center = blocks.length === 1 && text` centers single-block cards; the placeholder is `font-display text-center`.
- Textarea class strings (`font-mono … leading-[1.65]`): `DesktopCardEditor.tsx:87,113`, `MobileCardEditor.tsx:90,116`, `DesktopStudyViewer.tsx:221`, `MobileStudyViewer.tsx:248`.
- Viewers render the face in a `font-display text-center … my-auto` wrapper with fluid or `text-[27px]` sizing and `size="inherit"` (`DesktopStudyViewer.tsx:226-233`, `MobileStudyViewer.tsx:253-260`).
- `.rt strong` is `font-weight:400` plus highlighter; `.rt .ic` is `0.62em` (sized for serif) in `app/globals.css`.
- Existing assertions that change (red first): `__tests__/MarkdownRenderer.test.tsx` (centering, `0.92em`, `size` prop), `__tests__/CardEditor.test.tsx` (`font-mono`, `text-[14px]`, `text-[12.5px]`), `__tests__/StudyViewer.test.tsx` (`my-auto` at ~593–602).

## Phases

### Phase 0 — Docs and gating
- [x] 0.1 Issue #26 (enhancement) and #27 (scroll bug) opened
- [x] 0.2 Spec and this plan written; branch `issue-26` from merged main
- [ ] 0.3 Spec + plan reviewed and approved. **Stop here.**

### Phase 1 — Foundations: fonts, variables, `.rt` rules
- [x] 1.1 ~~Red renderer test~~ moved to 2.1: it can't go green until the Phase 2 renderer change, and Phase 1 is CSS/font config that jsdom can't test (every commit stays green)
- [x] 1.2 `layout.tsx`: Inter Tight weights add `700`, style `normal`/`italic` (commit: fonts)
- [x] 1.3 `globals.css`: `--card-font`, `--card-font-size: 16px`, `--card-line-height: 1.5`, `.card-text`; `.rt strong` weight 700 with highlighter removed; `.rt .ic` 0.88em (commit: variables and `.rt` rules)

### Phase 2 — Renderer
Note: `size`/`codeSize` stay as optional overrides here (inline size only when passed) so callers keep working until 3.5 retires them.

- [x] 2.1 Red: update `MarkdownRenderer.test.tsx` (single text block left-aligned, placeholder not centered, no `0.92em`, `<ul>` has `rt`, root has `card-text`)
- [x] 2.2 Green: `MarkdownRenderer.tsx` — root `card-text`, drop `center`/`textAlign`, text blocks and `<ul>` inherit the font, placeholder drops `font-display text-center` (commit)
- [x] 2.3 Red/green: `CodeBlock.tsx` default size becomes relative (0.85em) (commit)

### Phase 3 — Textareas, viewers, editors, prop retirement
- [x] 3.1 Red: `CardEditor.test.tsx` expects `card-text` (not `font-mono`/px sizes) with `min-h-[6em]` and placeholder classes; add the parity test (textarea and rendered root share `card-text`)
- [x] 3.2 Green: replace the textarea class strings at the six sites with `card-text text-[var(--card-ink)] caret-[var(--card-ink)] placeholder:opacity-[0.35]` (commit)
- [x] 3.3 Red: `StudyViewer.test.tsx` expects no `my-auto`/centering and a top-aligned scroller
- [x] 3.4 Green: remove the `font-display text-center … my-auto` wrappers and the fluid / `text-[27px]` sizing in both viewers (commit)
- [x] 3.5 Retire `size`/`codeSize` from `MarkdownRenderer`, `MarkdownFace` and the callers; update tests (own commit, revertable)

### Phase 4 — Browser verification and tuning
- [x] 4.1 Chrome DevTools at 390×844 and 1280×800 on the QA deck: short card, long answer with list/bold/inline code/code block, a KaTeX card
- [x] 4.2 Desktop 15 vs 16px (override the variable in a media query only if needed); KaTeX check; view↔edit text shift check
- [ ] 4.3 Real phone via the Vercel preview: no iOS zoom on textarea focus
- [x] 4.4 Record results in the spec's Verification Notes; tick the acceptance criteria

## Risks and known divergence
- Multi-block spacing: the renderer separates blocks with a `0.55em` gap while raw Markdown shows a blank line (about 1.5em), so multi-paragraph cards shift slightly between edit and render. Revisit in Phase 4.
- Short cards are top-aligned, so they look sparser on a tall desktop card (accepted).
- Confirm `[field-sizing:content]` plus `min-h-[6em]` still behaves with the new line height.

## Verification
Per phase: `npm run test` (touched files first), `npm run lint`, `npm run build`. Phase 4 browser checks as above. Confirm the diff touches no `package.json`, `.claude/settings.json` or `app/actions`. 
