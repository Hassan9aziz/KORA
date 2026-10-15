# Current implementation and handoff

Checkpoint: 2026-10-15. Current frontend checks and browser workflow tests passed. Native verification on this machine remains blocked by missing development tools; October 9 packaging is historical evidence.

Documentation direction updated 2026-10-15: the owner's archive notes expand Kora toward organized social knowledge, authored libraries, contextual discussion and reviewed contributions. See KORA_MASTER_CONTEXT and FUTURE_IDEAS. Those concepts are not implemented by this update. The implementation checkpoint and next runtime evaluation below remain unchanged; no code, builds or app checks were run for the documentation update.

## October 15 authorized verification

The owner explicitly authorized checks, builds, launches and fixes after the source-reconciliation pass. That authorization supersedes the earlier pause for this work.

- Fixed the shared Dialog component to support non-dismissible recovery review (no close button and Escape cannot dismiss it).
- TypeScript check passed (`pnpm.cmd check:types`).
- All 13 core tests passed (`node node_modules/tsx/dist/cli.mjs --test tests/*.test.ts`), including two new tests for pending recovery and mixed-ending drafts.
- Desktop frontend build passed (`pnpm.cmd build:desktop`); browser production build passed (`node node_modules/vite/bin/vite.js build`). Both retain the approximately 942 kB main-chunk warning. These are frontend builds, not a native executable.
- All 6 Playwright tests passed (five in the full run, then the added long-paragraph case in a targeted run) in headless Edge (`node node_modules/@playwright/test/cli.js test --reporter=list`): writing/recovery/conflicts, recent workspace/settings, rename collision/pins, large-file editing, and non-dismissible recovery review with draft export and explicit save.
- The locally repeated English/Urdu UI fixture contained 300,005 words before editing. The measured open/edit/save exercise took 1,832 ms; the status showed 300,006 words after the edit. This uses a real browser/editor with mocked Tauri IPC, not real native disk writes. Screenshot: `test-results/large-document.png` (ignored generated artifact).
- A second generated fixture with 300,750 words in long English/Urdu paragraphs passed editing, undo, find, bounded preview and reopening in 6,462 ms (headless Edge, mocked IPC). The initial test used a fill event that did not update CodeMirror's keyup-driven search query; simulating typed input corrected the test. No application change was needed.
- Core outline analysis processed a separate 500,005-word / 2,700,027-character generated fixture in approximately 257 ms. This is one parser measurement, not a full responsiveness benchmark.
- Node observed on this host: 26.10.0. The bundled pnpm runner reported 11.25.0. Missing dependencies were restored without changing package versions or lockfile; `pnpm-workspace.yaml` explicitly allows the required esbuild setup script.

**Native blocker:** `cargo test --manifest-path src-tauri/Cargo.toml` could not start because Cargo was unavailable. Visual Studio Community 2026 is installed, but `vswhere` did not find the C++ tools component and the Windows SDK include directory was absent. Rustup was downloaded and started with the minimal stable MSVC profile; toolchain installation has not yet been confirmed. The authorized Visual Studio workload installation initially returned 5007 (elevation required); the elevated attempt returned 0x8013153b (operation canceled) during pre-install checks. A subsequent elevated retry passed pre-checks and began downloading the workload. Do not treat either prerequisite as complete until installation and native checks succeed. Do not carry the historical tool-installation claims below forward to this machine.

Next: finish Rust/Cargo and the Visual Studio Desktop development with C++ workload (MSVC and Windows SDK), then run native tests/package and disposable-file native save/recovery/close/reopen checks. Authorization is already granted; no renewed permission question is needed. M1/M2 remain incomplete until native behavior and representative native performance are evaluated. Original writing was not used or changed by these checks.

## October 15 source reconciliation

The current checkout contains newer daily-use source (package version 0.2.0) beyond the October 9 build checkpoint. Inspection found duplicated App functions/layout, missing command and heading declarations, duplicate DocumentSession declarations, and malformed worker/test type syntax. These were repaired on October 15. The earlier successful build is historical evidence, not validation of the current checkout.

- Preserved recent/pinned documents, native recent-folder reopening, command palette, go-to-line, native rename/move and native export already present in source.
- Routed open/reopen/reload through the recovery-aware session factory; locked editing during recovery review and blocked navigation/close until that choice is resolved.
- Rejected mixed-line-ending recovery restores so loading a copy cannot silently normalize its text; export remains available.
- Scoped outline workers and visible results to the active session.
- Source review only: no tests, compiler checks, builds, launches, installation or performance checks were run in this pass.

The subsequent authorized frontend verification is recorded above; native build and disposable-file evaluation remain outstanding. Do not use the original archive as the first target. Broader knowledge-network features remain deferred.

## Status

**Owner milestone report, October 15:** Kora is built for version 1. Record this as the owner's assessment of the personal app foundation. No new feature-level verification or runtime results were supplied with the portfolio update; the evidence below remains the recorded technical checkpoint. The newly described knowledge network is future scope, not a requirement to call the existing personal foundation an idea-stage project.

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
- Browser folder selection is explicit per session. Native recent folders and optional startup reopening are present in source; permission changes and unavailable folders still require evaluation. Last document/line and recent/pinned documents are stored as navigation metadata.
- External changes are inspected on window focus, explicit refresh, before saves, and every five seconds while visible. This is polling, not a native filesystem watcher; its large-file cost remains unmeasured.
- Rechecking before replacement narrows but cannot eliminate races with arbitrary outside editors/OneDrive. No cross-app compare-and-swap or merge protocol is claimed.
- Browser recovery can be lost if site data/profile is cleared. Native recovery is local, not encrypted or independently backed up. Retention is a provisional implementation default visible in Settings, not a long-term owner policy.
- Browser creation APIs cannot guarantee exclusive creation against another process. Native creation uses create_new. Native rename/move UI and recovery-history transfer are present; existing links are not rewritten. Browser rename and destructive deletion are not implemented.
- Source editor preserves supported textual content; unsupported encodings are rejected. Rich visual editing, full attachment handling, backlinks, and stable identity across renames are deferred.
- Search reads saved content, matches in a background worker, caps traversal/results, and can skip unreadable files. Text still crosses the worker boundary; it is not a persistent index. Outline parsing is intentionally basic; frontmatter/setext edge cases need review.
- The worker reduces UI work but full text is serialized after a pause for analysis/saving. Large-file speed and memory are unmeasured.
- No plugins, AI, accounts, Kora cloud sync, or mobile packaging. See FUTURE_IDEAS.

## Next action

After owner-authorized checks/builds of the repaired current source, install/launch the resulting development package, then exercise save/recovery/conflicts with temporary files and a generated 300,000+ word file. Follow DESKTOP_SETUP.md and VERIFICATION_PLAN.md. Fix failures before calling M1/M2 complete or using the original archive.

The 2026-10-08 deferral of compile/build checks was superseded by the 2026-10-09 authorization for step 1. Runtime safety and performance remain unverified; frontend build success does not pass M1/M2.
