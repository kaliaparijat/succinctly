# Card header jump on view ↔ edit

Issue: https://github.com/kaliaparijat/succinctly/issues/31

Branch: `issue-31`. Plan: `plan.md` (this folder).

## Problem
Double-clicking a card in the study viewer (desktop) or tapping into edit (mobile) makes the card content jump. The face header's right slot changes between modes:

- View: one 11px deck-name `<span>` (row ≈ 14px tall).
- Edit: `FormatToolbar` (26px buttons desktop; 30px buttons plus a Done pill mobile).

The header has no fixed height, so it grows by ≈12px (desktop) / ≈16px (mobile) and the absolutely positioned body below it moves down with it. Sites: `DesktopStudyViewer.tsx` (CardFace header) and `MobileStudyViewer.tsx` (CardFace header).

## Alternatives considered
1. `visibility:hidden` toolbar in view mode: stable, but keeps dead buttons in the DOM and tab order (needs `inert`/`aria-hidden`) and still has to coexist with the deck name.
2. **Fixed height on the header's right slot (chosen):** the slot is exactly as tall as the toolbar in both modes. Nothing extra in the DOM, no accessibility cost.
3. Absolutely positioned toolbar overlay: removes the shift, but the deck name and toolbar would compete for the same space.

## Decision
Wrap the header's right slot in a container whose height equals the toolbar's button size (`26px` desktop, `30px` mobile), vertically centering its content. The header row is then `max(label, slot)` = slot height in both modes. The height is set on the slot, not the header, so it is independent of header padding and border.

## Scope
`DesktopStudyViewer.tsx`, `MobileStudyViewer.tsx` (CardFace headers) and `__tests__/StudyViewer.test.tsx`.

## Non-Goals
- The card editors (`DesktopCardEditor`, `MobileCardEditor`): both faces are always in edit mode there, so no mode change occurs.
- Changing toolbar size, header padding or typography.
- Animating the toolbar in or out.

## Behavior
- **Header height (dynamic):** the header's height is identical in view and edit mode, on both faces (question, answer) and both breakpoints. The right slot reserves the toolbar height at all times; it does not depend on which content is currently rendered.
- **Body position:** the body (text / textarea) starts at the same y-offset in both modes; entering or leaving edit mode moves no pixel of the card content, including after the 480ms flip.
- **Mobile:** same guarantee at 390×844, including the Done pill (shorter than the toolbar, so it must not raise the row).
- The slot height tracks the toolbar `size` prop; if the toolbar size changes, the slot changes with it.

## Acceptance Criteria
- [ ] Desktop header slot has the same fixed height in view and edit mode (test)
- [ ] Mobile header slot has the same fixed height in view and edit mode (test)
- [ ] Measured in a real browser: header height equal in both modes, desktop 1280×800 and mobile 390×844, question and answer faces
- [ ] Body (text) top offset unchanged on entering edit mode (browser check)
- [ ] No change to toolbar, Done pill, or deck-name appearance

## Verification Notes
(filled in during Phase 2)
