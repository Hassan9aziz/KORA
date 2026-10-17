# Kora Changelog

All notable changes to Kora are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/), adapted for product development.

---

## [Unreleased]

### Planned
- See ROADMAP.md for the active milestone queue; avoid duplicating it here.

## [2026-10-16]

### Performance and native failure follow-up
- Added a visible, reversible wrapping fallback for exceptionally long lines without changing Markdown bytes or saved preferences. Installed extreme-file open/edit/save improved from about 14.7 s to 3.79 s; opening alone took 590 ms. Choosing wrapping still permits slow layout.
- Reject read-only native saves before preparing a replacement, with a clearer error. Added changed-line safeguard and real filesystem regression tests.
- Passed type checking, 15 core, 7 browser and 8 native tests; rebuilt and installed the updated 0.2.0 package.
- Verified durable-draft recovery after forced termination, explicit-save review, read-only/moved-file retries and external conflicts, including a synthetic folder under OneDrive. Remote sync/offline hydration and native OS dialogs remain unverified.
- Added a repeatable installed-app safety script and documented its isolation/cleanup limits in tests/native/README.md.

- Completed Rust/MSVC/Windows SDK setup and generated Cargo's root-package version correction (0.1.0 to 0.2.0; no dependency upgrades).
- Added a native large-file save/reopen/recovery preservation test; all 7 native tests passed.
- Passed all 13 core tests and all 6 browser tests after the English-source/Unicode-escape explanation pass.
- Built and installed Kora 0.2.0; verified installed-app native save, exact large-file contents, close flushing and restart/reopen using disposable data.
- Recorded a 14.7-second native extreme single-paragraph open/edit/save exercise; further performance work remains before claiming daily-use acceptance.
- Added nearby explanations to Dialog and changed tests plus a learning-guide walkthrough. Updated handoff with evidence and remaining limits.

## [2026-10-15]

### Authorized verification and fixes
- Added the missing non-dismissible Dialog option used by recovery review.
- Added core and browser regression coverage for recovery guards, exact draft export, and explicit-save behavior.
- Passed type checking, 13 core tests, both frontend builds and 6 headless Edge workflow tests. The 300,005-word synthetic UI exercise took 1,832 ms with mocked IPC; native file behavior is not established by this result.
- Allowed esbuild's setup script explicitly after dependency restoration. No package-version or lockfile changes.
- Native tests/package are pending Rust/Cargo, MSVC and Windows SDK availability on the current machine; historical October 9 tools/package are not current-host evidence.

### Source reconciliation, unverified
- Removed duplicate App functions/layout and DocumentSession declarations; restored missing command-menu and outline-filter declarations.
- Repaired malformed type syntax in the outline worker and an existing session test.
- Preserved newer daily-use features while routing file open/reopen/reload through guarded recovery review.
- Blocked navigation/close during pending recovery review and rejected mixed-ending recovery restores; kept export available.
- Made outline workers/results session-specific and reconciled current-source versus historical-build documentation.
- No tests, builds, compiler checks, launches or deployments ran for this pass.

### Documentation only
- Incorporated the directly supplied conversations and current portfolio names; recorded the owner's version-1-built milestone assessment separately from technical verification evidence.
- Incorporated the owner's Kora concepts from the designated My Skills and Habits archive: organized knowledge, authored libraries and nested ideas, contextual discussion, reviewed contributions and version history.
- Distinguished the owner's broad direction from detailed proposals in the accompanying AI discussion, including shared topics, argument views and participation permissions.
- Updated master context, future ideas, roadmap, decisions and entry documents; superseded the blanket social-network ban while retaining the immediate personal desktop milestone.
- Reconciled stale no-build statements with the October 9 evidence in CURRENT_STATE. No new runtime verification is claimed.
- Left application source and the original archive unchanged. No tests, builds, launches or deployments were run.

## [2026-10-09]

### Source implementation, unverified
- Added a differing-draft recovery prompt before editing newly opened files, including explicit review/export/continue actions and session-level guards.
- Moved workspace content matching to a disposable worker, canceling pending work on query changes or dialog closure; excerpts now include the matching passage.
- Reduced browser recovery-history memory retention to metadata plus individually selected content; recovery IDs remain scoped to their document/workspace.
- Scoped outline workers/results to document sessions to prevent stale headings after switching files.
- No tests, builds, compiler checks, launches, or performance measurements; the owner's previous restriction remains active.

- Restored dependencies from the unchanged lockfile using temporary Node 22/pnpm tooling and a local-store workaround for Z: symlink permissions.
- Authorized TypeScript, browser production build, and desktop frontend build all passed without application code changes.
- Owner installed Node 24.21.0, pnpm 10.34.3, and Rust/cargo 1.99.0 (MSVC); TypeScript and desktop frontend passed with the installed tools.
- Successfully compiled the Windows release executable and packaged a 2.68 MiB NSIS installer. Used a local C: Cargo target after Z: returned a no-space error. Retained the generated Cargo.lock and Tauri command permission manifests; no application code fixes were needed.
- Installer execution, app launch, runtime safety, and large-document performance remain unverified.
- Updated the handoff and setup instructions with results and reproducible commands.

## [2026-10-08]

### First implementation pass (after documentation)
- Added Tauri project, explicit command capabilities, selected-root Rust file operations, recovery storage, and isolated desktop Vite configuration.
- Added CodeMirror editor, document-session save coordination, Tauri/browser adapters, lazy folder navigation, creation, search, worker-based outline/counts, recovery UI, bounded reading preview, settings, and last-location metadata.
- Preserved the original prototype in src/demo/Prototype.tsx and retained the Index/Editor/Outline layout in the working source shell.
- Bundled fonts and added icons; installed JavaScript dependencies and updated pnpm lockfile.
- Added setup and future verification instructions; refreshed architecture/current state.
- **Unverified:** Owner declined checks for this pass. No tests, TypeScript check, build, Rust compile, runtime walkthrough, or benchmark. Rust toolchain missing on PATH; no installer produced. No original writing folder was accessed or changed.

### Documentation
- Replaced fixed-date/browser-storage-first roadmap with M0–M7 outcome-based milestones and a first-session-to-ten-year horizon.
- Captured existing OneDrive Markdown workflow, 300,000+ word single-file requirement, customizable appearance, and direct local saving as priorities.
- Added DESKTOP_PLAN.md with proposed Tauri/React/CodeMirror boundaries, save safety, evaluation evidence template, and open questions.
- Added FUTURE_IDEAS.md for creator/algorithm-assisted plugin consolidation and optional daily-dump/thoughts/plans assistance.
- Updated README, master context, current handoff, decisions, and architecture to distinguish proposed work from current source behavior.
- Corrected architecture claims about session editing, demo search/navigation, and simulated saving.

### Earlier documentation-only scope
- Documentation only; no application changes, dependency installs, tests, builds, app launches, or performance checks.
- Tauri/CodeMirror remain proposed, not finalized or implemented. Next implementation milestone is M1.

---

## [2026-10-04]

Historical entry: some original implementation descriptions and storage plans below were inaccurate or superseded. Use CURRENT_STATE and the 2026-10-08 roadmap/decisions for current guidance.

### Added
- **Documentation Suite**: Created comprehensive project documentation
  - ARCHITECTURE.md - System design, framework, components, state management
  - DECISIONS.md - Recorded architectural and product decisions
  - CURRENT_STATE.md - What actually works today vs. what's partial
  - ROADMAP.md - Phased development plan with timelines
  - CHANGELOG.md - This file

- **Master Context Import**: Added KORA_MASTER_CONTEXT.md to AI/ folder
  - 45 product and development principles
  - Philosophy and constraints
  - Guidance for future AI-assisted development

### Status
- Application has working UI prototype with three-panel layout
- Index navigation functional
- Outline display functional
- Keyboard shortcuts working
- Modal system in place
- Theme switching (light/dark) working
- Focus mode working

### Known Limitations
- **No persistence**: Data lost on refresh
- **No editing**: Editor content is static
- **No real search**: Search modal UI only
- **Single document content**: Only "The Human Condition" has content
- **No import/export**: No data portability yet

### Next Priority
1. Implement document persistence (localStorage)
2. Enable text editing in editor
3. Support multi-document workflows with persistence
4. Implement search functionality

---

## [Initial Prototype - Pre-2026-10-04]

### Foundation
- React 19 + Vite 8 + TypeScript scaffold
- Tailwind CSS v4 styling
- Three-panel layout (Index, Editor, Outline)
- Hardcoded demonstration data
- Sample document: "The Human Condition"

### Features Completed
- Desktop UI shell with top navigation bar
- Index tree navigation (nested folders, spaces, books, documents, collections)
- Index tree expand/collapse
- Document selection
- Outline view with heading hierarchy
- Outline navigation (smooth scroll to sections)
- Editor with structured content display
- Focus mode (hides panels)
- Panel visibility toggles
- Responsive layout (adapts below 760px)
- Theme switching (light/dark mode)
- Compact density mode for Index
- Hierarchy guides in Index
- Keyboard shortcuts (⌘K for commands, ⌘P for search, ESC for close)
- Command palette modal
- Search modal (UI only)
- Create/Rename modal
- History modal
- Share modal
- Settings modal
- Contextual menus (right-click on Index items)
- Toast notifications
- Rich typography (DM Sans + Source Serif 4)
- Calm, editorial visual design

### Architecture
- Single-file component (App.tsx) with all logic
- React hooks for state management (useState, useRef, useMemo)
- Hardcoded data structures (tree, document metadata, outline)
- No routing
- No persistence layer
- No external state management

### Known Technical Debt
- App.tsx is large (~456 lines); needs component extraction
- State management entirely in one component
- Hardcoded data makes testing workflows difficult
- No separation between UI and data layers
- No error handling for edge cases

---

## Development Philosophy

This changelog tracks what actually works and ships.

- **Added**: New features or capabilities
- **Changed**: Changes to existing functionality
- **Fixed**: Bug fixes
- **Removed**: Removed features
- **Deprecated**: Features being phased out
- **Security**: Security fixes or improvements

Focus on **meaningful changes**, not every CSS tweak or refactor.

---

## Version Numbering

Kora uses semantic versioning:
- **MAJOR** (X.0.0) - Breaking changes or major feature releases
- **MINOR** (0.X.0) - New features, backward compatible
- **PATCH** (0.0.X) - Bug fixes

Pre-1.0.0 (current): Rapid iteration, breaking changes possible.

---

## Maintenance

This changelog is updated:
- At the end of each development session
- When significant features complete
- When releases are made
- Quarterly for status review

Keep entries concise and user-focused.
