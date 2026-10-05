# CURRENT STATE

Date: 2026-10-04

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
