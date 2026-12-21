# Plan: issue-31-card-header-jump

Source spec: `docs/specs/issue-31-card-header-jump/spec.md`
(issue #31: https://github.com/kaliaparijat/succinctly/issues/31)
Delivered on the `issue-31` branch. Each phase is reviewed before the next starts, and pushed after it completes.

## Context
The viewer card header's right slot is 14px tall in view mode and 26/30px in edit mode; the header grows and the body shifts. Fix: reserve the toolbar height on the slot in both modes (spec, option 2).

## Verified facts
- Desktop header: `DesktopStudyViewer.tsx` CardFace, `px-5 py-3`, toolbar `size` default 26.
- Mobile header: `MobileStudyViewer.tsx` CardFace, padding `18px 22px 14px`, toolbar `size={30}`, plus Done pill (≈24px tall).
- Body is `absolute inset-0` inside `flex-1 min-h-0 relative`, so any header growth moves it.
- jsdom has no layout, so unit tests assert the reserved height (class/style) rather than measured pixels; real measurement is the browser check.

## Phases

### Phase 0 — Docs and gating
- [x] 0.1 Issue #31 filed; approach chosen (fixed slot height)
- [x] 0.2 Spec and this plan written; branch `issue-31` from main
- [x] 0.3 Spec + plan reviewed and approved

### Phase 1 — Fix (desktop and mobile)
Note: one `describe.each` test covers both breakpoints, so 1.1/1.3 and 1.2/1.4 landed as a single commit (test + both fixes), green.

- [x] 1.1 Red: `StudyViewer.test.tsx` — desktop: right slot of the face header has `h-[26px]` in view mode and in edit mode
- [x] 1.2 Green: wrap the right slot in `<div className="flex items-center h-[26px]">` in `DesktopStudyViewer.tsx` (commit)
- [x] 1.3 Red: same assertion for mobile, `h-[30px]`, in view and edit mode (Done pill present in edit)
- [x] 1.4 Green: same wrap in `MobileStudyViewer.tsx` (commit)

### Phase 2 — Browser verification
- [x] 2.1 Chrome DevTools, 1280×800: measure header and body-text `getBoundingClientRect().top` before/after double-click, question and answer faces (confirm the bug first by measuring on `main` behavior, then the fix)
- [x] 2.2 Same at 390×844
- [x] 2.3 Record numbers in the spec's Verification Notes; tick acceptance criteria

## Risks
- Slot height is a literal that mirrors the toolbar `size`; if the toolbar size changes, this must too. A comment at each site notes the coupling. Not extracting a shared constant unless you want one.
- Desktop uses `py-3` with a 1px border; the slot-based approach avoids depending on those.

## Verification
Per phase: `npm run test` (StudyViewer first), `npm run lint`, `npm run build`. Confirm the diff touches no `package.json`, `.claude/settings.json` or `app/actions`.
