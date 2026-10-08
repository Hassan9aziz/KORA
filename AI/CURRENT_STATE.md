# CURRENT STATE

Documentation checkpoint: 2026-10-08. Runtime inventory originated 2026-10-04; source inspection during the October 8 discussion confirmed the demo data and lack of real saving. No runtime verification was performed in this documentation pass.

This describes what the repository actually does today. It is not the product vision.

## Stack

* React 19 + Vite 8 + TypeScript
* Styling: Tailwind CSS v4 import plus a large custom stylesheet in `src/index.css`
* Almost all UI and demo data live in `src/App.tsx`
* Package manager: pnpm
* Origin: Figma Make scaffold (`figma-make-app` in `package.json`)

There is no routing, no persistence layer, no document store, and no tests.

## WORKING

* Desktop shell: top bar, Index (left), editor (center), Outline (right)
* Index and Outline can be hidden; edge tabs restore them
* Focus mode hides both side panels
* Nested Index tree with expand/collapse and selection
* Switching selected Index items changes the center document
* Outline navigation scrolls to heading sections on the demo manuscript (`human-condition`)
* Light/dark theme, compact Index density, hierarchy guides
* Keyboard: Ctrl/Cmd+K command menu, Ctrl/Cmd+P search modal, Escape closes overlays
* `contentEditable` writing surface (session-only)

## PARTIAL / ILLUSTRATIVE

These look real in the UI but do not persist or mutate real data:

* Search: filters a hardcoded list of four passages
* Create / rename: toasts only; the Index tree is a constant
* Favorites / recent: static buttons
* Context menu actions: open works; rename/favorites/copy/trash are toasts
* Saving indicator: a timer after typing; nothing is written to disk or localStorage
* Internal link callout: opens another demo document in session
* Version history, share, and collaborator UI: prototype copy
* Formatting toolbar: visual only
* Outline add/expand: toasts only; outline is a hardcoded array, not derived from the document

## NOT IMPLEMENTED

* Local files or local database
* Autosave that survives refresh
* Export, import, backup, recovery
* Stable document model beyond in-memory demo IDs
* Real editor (blocks, selection formatting, images)
* Outline generated from document headings
* Workspace-wide search of real content
* Internal links as a data system
* Collaboration, sync, accounts, AI features

## Important mismatch

The UI says "Saved locally" / "All changes saved in this session". That is not true after a refresh. Writing is lost when the page reloads.

Priority order in the master context still applies: reliable local writing first, then editor, then document model.

## Active handoff — 2026-10-08

**Completed this session:** Documentation only. Replaced the dated browser-storage-first roadmap with progression milestones M0–M7, recorded the desktop/large-file plan, and preserved deferred ideas. App code was not changed; no tests, builds, launches, or performance checks were run.

**Current milestone:** M0 documentation written. M1 desktop and large-document feasibility is next and has not started.

**Requirements captured:** Direct access to an existing Markdown folder in OneDrive; personal Windows desktop use; customizable appearance; single files of 300,000+ words; preserve portable text and responsiveness. No mandatory hosting or AI. The user welcomes discussion/questions.

**Proposed, not finalized:** Tauri desktop shell and CodeMirror 6 editor, retaining React and the existing visual structure. No installation or benchmark evidence exists. Electron remains an alternative if evaluation gives a reason to prefer it.

**Next concrete action:** Review M1 and DESKTOP_PLAN with the owner, resolve the proposed shell/editor direction, and inspect development prerequisites before the smallest desktop/editor slice. Arrange a representative copy/generated workload when evaluation is authorized. A private folder path is not required to build a folder picker.

**Open decisions:** Initial source-editing/preview experience, acceptable measured performance, recovery location/retention, relevant Markdown extensions and external-edit behavior. Ask at the milestone where each matters; none blocks documenting the plan.

**Deferred:** Plugins and creator/algorithm-assisted consolidation; daily-dump/thoughts/plans assistance and AI; mobile, sharing, and a Kora sync service. See FUTURE_IDEAS and roadmap dependencies.

**Evidence discipline:** Source-present does not mean runtime-verified. Future checks need authorization when not already given. Record file/build/machine context and results rather than calling a feature complete because its UI exists.
