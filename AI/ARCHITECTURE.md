# Kora architecture

Updated: 2026-10-15. This is the implemented source layout, not runtime verification.

## Structure

| Area | Responsibility |
|---|---|
| src/App.tsx | Stable entrypoint re-export |
| src/app/App.tsx, app.css | Workspace shell and UI coordination |
| src/core/workspace.ts | Adapter contract, file/recovery types, path validation |
| src/core/document-session.ts | Text model, dirty state, write ordering, autosave, conflict handling |
| src/core/text-format.ts | UTF-8 text semantics, BOM/newline preservation |
| src/platform/browser.ts | Chromium folder picker and file handles |
| src/platform/recovery.ts | Browser IndexedDB recovery |
| src/platform/desktop.ts | Typed calls to Tauri commands |
| src/platform/index.ts | Environment selection; one adapter per app session |
| src/features/editor | CodeMirror source editor and bounded Markdown preview |
| src/features/workspace | Lazy tree, creation UI, last-location metadata |
| src/features/outline | Debounced worker analysis and hook |
| src/features/search | Sequential folder/file reads with query-scoped worker matching and cancellation |
| src/features/settings | Validated preferences and controls |
| src/features/history | Recovery list, differing-draft prompt on open, load-into-editor flow |
| src/components/Dialog.tsx | Native HTML dialog with modal focus behavior |
| src/demo/Prototype.tsx | Preserved original demonstration; not mounted by the live app |
| src-tauri/src/workspace.rs | Selected-root boundaries, reading/listing, content hashes |
| src-tauri/src/catalog.rs | Native recent-folder catalog and reopening |
| src-tauri/src/recovery.rs | Per-workspace/document recovery storage and retention |
| src-tauri/src/lib.rs | Native commands, serialized I/O, picker and safe replacement |
| src-tauri/capabilities/main.json | Local window's explicit command permissions |
| vite.desktop.config.ts | Desktop dev/build without Figma-specific plugins |

## Data flow

User-selected Markdown folder → adapter read → DocumentSession → CodeMirror Text model.

DocumentSession.open also checks the latest recovery draft before exposing the session for editing. A differing draft sets a session guard until the user resolves it. The UI offers export, loading with autosave paused, or continuing with disk content. Browser history lists retain metadata and load individual bodies by scoped ID rather than retaining twenty whole documents.

Editor updates hand a persistent Text value to the session, without serializing the whole document on every keystroke. A save snapshots the current revision, writes recovery, checks disk content version, and writes through the adapter. Later edits remain dirty. Navigation/desktop close flush outstanding edits and stay open on failure.

React renders status/preferences/navigation, not a DOM node for every paragraph in the archive. Background analysis receives text after a pause. Preview is capped at 201 lines/30,000 characters; Outline displays up to 500 filtered headings from a capped analysis set. These bounds are implementation defaults, not performance evidence.

## Ownership and storage

Source documents remain ordinary UTF-8 Markdown in the selected folder. They are never stored solely in browser localStorage. LocalStorage contains preferences and last document/line only. Browser IndexedDB stores folder identities and recovery copies. Native recovery lives under Tauri's app_data_dir, hashed by workspace and document path.

Uniform LF/CRLF/CR and BOM are retained. Mixed newline documents are read-only in this first implementation; unsupported encodings are rejected. OneDrive operates independently; local save success says nothing about upload completion.

Recovery retains one draft and twenty previous disk versions per document. It is neither permanent version control nor independent backup. The native implementation uses synchronized recovery files followed by same-directory temporary replacement and content checks. Outside editors can still race the final check/replacement; this limitation must remain explicit.

## Security boundary

Only selected-root relative paths reach document operations. Native path resolution rejects traversal and symbolic links, canonicalizes paths, and checks containment. Custom commands are explicitly permitted only for the local main window. No shell, broad filesystem plugin, HTTP plugin, third-party extension loader, or remote-page IPC access is enabled.

Preview uses react-markdown without raw HTML and disables active links and images. Desktop assets/fonts are bundled. Browser deployment remains a separate environment; the Figma preview scaffold is retained in vite.config.ts.

## Extending the app

Add a feature under src/features and reuse the document session/adapter contract. Keep native calls inside src/platform. A different desktop framework should replace that adapter and packaging rather than editor logic. Add adapter methods only for concrete capabilities; avoid generic arbitrary-path write or shell operations.

Do not add empty files for every possible future feature. Plugin execution, AI, sync, and mobile require their own designs once activated. FUTURE_IDEAS preserves their intent without pretending an API is settled.

## Verification boundary

October 9 compiler/build/package results are historical evidence. The October 15 repaired frontend passed type checking, both frontend builds, 13 core tests and 6 headless Edge tests with mocked IPC. The October 16 follow-up passed 15 core, 7 browser and 8 native tests, packaging/install and real save/close/reopen plus durable-draft crash/read-only/moved/conflict checks, including local OneDrive files. The long-line state field pauses wrapping with an explicit override; it changes display, not document data. Extreme wrapped layout, native OS dialogs and offline/cloud-only hydration remain open. Authorization is granted; consult CURRENT_STATE and VERIFICATION_PLAN for evidence and remaining checks.
