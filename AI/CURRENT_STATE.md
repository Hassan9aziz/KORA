# Current implementation and handoff

Checkpoint: 2026-10-09, after the recovery and background-search implementation pass and successful Windows release compilation and installer packaging.

## Status

**Frontend and native builds passed; runtime behavior unverified.** On 2026-10-09 the owner authorized the proposed first verification step. TypeScript, browser production build, desktop frontend build, Rust release compilation, and NSIS installer packaging passed. Save/recovery walkthroughs, installation/launch checks, and performance benchmarks remain outstanding. This is not a verified daily-use release.

Dependencies were restored from the unchanged pnpm lockfile. Initial frontend checks used temporary Node 22.23.3. The owner then installed Node 24.21.0, pnpm 10.34.3, and Rust/cargo 1.99.0 with stable-x86_64-pc-windows-msvc. TypeScript and the desktop frontend passed again with Node 24. Visual Studio 2022 Community C++ tools, Windows SDKs, and WebView2 are present. Cargo generated src-tauri/Cargo.lock for reproducible native dependency resolution.

Verification evidence: `pnpm check:types`, `pnpm build`, and `pnpm build:desktop` each exited 0 using the temporary tools. Browser build emitted a chunk-size warning (main JavaScript approximately 927 kB minified / 306 kB gzip); no performance conclusion follows. See DESKTOP_SETUP.md for reproducible commands and the Z: drive installation workaround.

Native evidence: `pnpm.cmd desktop:package` exited 0 with `CARGO_TARGET_DIR` set to `%LOCALAPPDATA%\Kora\build-target`. The initial Z: target failed with Windows error 112 (no space), despite reported free capacity; no cause beyond the observed storage error is established. The C: retry compiled the release executable and produced `release\bundle\nsis\Kora_0.1.0_x64-setup.exe` (2.68 MiB) under that target directory. No application source fixes were required; the installer was not run.

## Source now present

- On file open, compare the latest recovery draft with disk content. A differing draft prompts review before edits can replace it; restoring pauses autosave. A difference alone does not claim the draft is newer than disk.
- Workspace content matching runs in a query-scoped worker; changing the query or closing search terminates it. Unreadable files are distinguished from worker failures.
- Browser recovery history retains metadata instead of all backup texts, and reads a selected copy by ID with workspace/document ownership checks.
- Outline workers are scoped to the document session; a newly opened file does not display the preceding document's headings while analysis catches up.

- Tauri 2 Windows project, explicit local-window capabilities, Rust document/recovery commands, app icons, separate desktop Vite config.
- React Index / Editor / Outline application in src/app, with the original prototype preserved in src/demo/Prototype.tsx.
- CodeMirror Markdown editor: undo, search, folding, wrapping, line numbers, themes, fonts, writing width, and focus mode.
- Selected-folder adapters for Tauri and Chromium File System Access. Browser folder access can be unavailable in an embedded preview; the UI explains this.
- Lazy folder tree, file/folder creation, refresh, last-document/line metadata after reselecting a folder.
- Document session coordinating edits, explicit save, debounced autosave, drafts, saved/dirty/error/conflict states, and flush before navigation/desktop close.
- UTF-8 validation, BOM and uniform line-ending preservation; mixed-line-ending documents open read-only.
- Native same-directory temporary replacement writes, content-hash conflict checks, and recovery copies in app data. Browser saves use createWritable and IndexedDB recovery.
- One draft and up to 20 before-save copies per document; history loads a copy into the editor with autosave paused. Export-copy action requests a download; receipt is not assumed.
- Background word count/basic ATX and Setext heading analysis, bounded Outline rendering, in-document search, bounded cancelable folder search.
- Reading preview bounded to an excerpt from the cursor; no raw HTML, active links, or image loads.
- Bundled fonts; desktop configuration omits Figma injected scripts and remote font dependencies.

These are source descriptions, not claims of verified behavior or measured performance.

## Active roadmap

- M0 documentation: written.
- M1 desktop/editor feasibility: source implementation present; evaluation gate not passed.
- M2 safe local writing: source implementation present; safety gate not passed.
- M3 daily use: partial source implementation; unsigned development installer built, not yet installed or evaluated.
- M4–M7 remain deferred except the small bounded reading preview.

Tauri/CodeMirror are now the implementation direction under the owner's broad request to build the foundation, still subject to evaluation. No architecture choice guarantees Sublime-like performance.

## Known limits

- Frontend and native build checks passed on 2026-10-09. All runtime checks remain outstanding.
- Original data must not be the first verification target. The UI states to start with a copy.
- Folder selection is explicit per app/browser session. The same selected folder can restore its previous file/line. Automatic startup reopening is not implemented.
- External changes are inspected on window focus, explicit refresh, and before saves; there is no continuous native watcher yet.
- Rechecking before replacement narrows but cannot eliminate races with arbitrary outside editors/OneDrive. No cross-app compare-and-swap or merge protocol is claimed.
- Browser recovery can be lost if site data/profile is cleared. Native recovery is local, not encrypted or independently backed up. Retention is a provisional implementation default visible in Settings, not a long-term owner policy.
- Browser creation APIs cannot guarantee exclusive creation against another process. Native creation uses create_new. No destructive delete or rename UI is implemented yet.
- Source editor preserves supported textual content; unsupported encodings are rejected. Rich visual editing, full attachment handling, backlinks, and stable identity across renames are deferred.
- Search reads saved content, matches in a background worker, caps traversal/results, and can skip unreadable files. Text still crosses the worker boundary; it is not a persistent index. Outline parsing is intentionally basic; frontmatter/setext edge cases need review.
- The worker reduces UI work but full text is serialized after a pause for analysis/saving. Large-file speed and memory are unmeasured.
- No plugins, AI, accounts, Kora cloud sync, or mobile packaging. See FUTURE_IDEAS.

## Next action

Install/launch the development package, then exercise save/recovery/conflicts with temporary files and a generated 300,000+ word file. Follow DESKTOP_SETUP.md and VERIFICATION_PLAN.md. Fix failures before calling M1/M2 complete or using the original archive.

The 2026-10-08 deferral of compile/build checks was superseded by the 2026-10-09 authorization for step 1. Runtime safety and performance remain unverified; frontend build success does not pass M1/M2.
