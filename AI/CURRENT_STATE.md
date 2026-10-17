# Current implementation and handoff

Checkpoint: 2026-10-16. The updated desktop app is built and installed. Extreme-line wrapping fallback, crash-draft recovery, read-only/moved-file failures and conflicts passed checks, including local files under OneDrive. Daily-use acceptance, native OS dialogs and cloud-only/offline OneDrive behavior remain open.

Documentation direction updated 2026-10-15: the owner's archive notes expand Kora toward organized social knowledge, authored libraries, contextual discussion and reviewed contributions. See KORA_MASTER_CONTEXT and FUTURE_IDEAS. Those concepts are not implemented by this update. The implementation checkpoint and next runtime evaluation below remain unchanged; no code, builds or app checks were run for the documentation update.

## October 16 performance and failure follow-up

- Profiled the installed 300,008-word, 2,400,059-byte mixed-script fixture: opening took 10,940 ms, with approximately 10,032 ms attributed to browser layout. A diagnostic unwrapped run opened in 483 ms. The bottleneck was wrapping an exceptionally long paragraph, not native disk saving.
- Added a document-local wrapping fallback for lines over 100,000 UTF-16 code units. A visible notice offers **Wrap anyway**; normal documents and the saved wrapping preference are unchanged. The threshold is a conservative guard, not a universal performance guarantee. Changed-line detection covers paste and newline deletion without full-document serialization on every edit.
- Added an early read-only check in the native writer, with a readable error before creating a temporary replacement. Existing recovery drafts remain available.
- Type checking, 15 core tests, all 7 browser tests and all 8 native tests passed. The extreme-line browser case also passed after adding explicit wrapping-override coverage. Browser tests mock IPC; native tests use real temporary disk files.
- Rebuilt and silently installed the updated 0.2.0 package (installer exit 0). Current installer SHA-256: `C44D3A33C473C70F67B299194382BAD05624DC0404FFB66E37957817E8468F11`. This supersedes the earlier 0.2.0 artifact/hash below. The approximately 943 kB frontend chunk warning remains nonfatal.
- Updated installed-app native check: the same extreme fixture opened in **590 ms**; open/edit/save took **3,793 ms**, versus the earlier **14,665 ms** exercise. Exact saved bytes, normal-close flush, process restart and reopen passed with no page errors. Evidence: `C:\Users\hassa\AppData\Local\Temp\kora-native-check-HqeVuF`; screenshot `test-results/native-installed.png` and CPU profile `test-results/native-cpu.json` are generated/ignored. This is an unwrapped display fallback, not a claim that extreme wrapped layout is fast.
- Real installed-app safety checks passed in a disposable temporary folder and again with the updated install in `C:\Users\hassa\OneDrive\kora-safety-check-LmyjIC`: forced termination after a durable draft, recovery prompt on reopen, review leaving disk unchanged, explicit save, read-only failure/retry, moved-file failure/retry, and external-conflict protection. No page errors. No existing writing was opened. The OneDrive run proves local I/O in that directory, not remote sync or offline/cloud-only hydration.
- The repeatable check is `node tests/native/safety.mjs`; usage and cleanup constraints are in `tests/native/README.md`. The recent-workspace catalog is restored after the run. Initial harness attempts needed corrections for process termination, startup timing, duplicate recent/tree entries and redundant save actions; those attempts are not counted as successful recovery evidence.
- Crash recovery was tested after the 1.8-second draft debounce completed. Forced termination before a draft is durable, interruption inside the file-replacement operation, and power loss remain unverified.

## October 16 initial continuation (before the follow-up above)

Rust/Cargo 1.99.0, Visual Studio Community 2026 C++ tools and Windows SDK 10.0.26100.0 are now detected. The prerequisite installation blocker recorded on October 15 is resolved.

- The 13 core tests and all 6 headless Edge tests passed again after the English-source/Unicode-escape and explanation updates. Current browser exercise timings: 1,707 ms for the 300,005-word fixture and 2,971 ms for long-paragraph edit/undo/find/preview/reopen; these remain mocked-IPC browser measurements.
- Cargo's locked check identified an out-of-sync root package version. Cargo regenerated only Kora's version from 0.1.0 to 0.2.0; dependency versions are unchanged.
- All 7 native tests passed (`cargo test --manifest-path src-tauri/Cargo.toml`). These cover invalid paths/encodings, failed recovery preventing overwrite, UTF-8/CRLF/BOM preservation, external conflicts, Unicode rename/collision/history, recent-folder boundaries and recovery retention/isolation.
- The added native 300,000+ word test saved/reopened 2,400,078 bytes and compared prior recovery bytes exactly. A targeted timing run of the debug test executable completed storage operations in 1.77 s; it is not a release/UI benchmark.
- `pnpm.cmd desktop:package` passed: release executable and unsigned NSIS installer `C:\Users\hassa\AppData\Local\Kora\build-target\release\bundle\nsis\Kora_0.2.0_x64-setup.exe` (2,848,266 bytes). SHA-256: `5836244B9D6BEC27F742A1F42D7E824D0E0B87A2B4972C9B954F6EDA06EF722F`.
- Silent installer execution exited 0 and registered Kora 0.2.0 at `C:\Users\hassa\AppData\Local\Kora\kora.exe`. Cargo was added to the user PATH for future terminals.
- Installed-app integration passed through real WebView2/Tauri/native disk calls: small-file editing/save, 2,400,059-byte large-file exact preservation, normal close flushing unsaved edits, process exit 0, restart and reopen. No page errors. The generated large sample has 300,008 words before editing in one exceptionally long paragraph; open/edit/save took 14,665 ms. Do not generalize this into a daily-use performance pass.
- This native check temporarily registered its disposable workspace instead of operating the OS folder picker. It used an isolated WebView profile. Catalog state was restored and the diagnostic process/port were closed. Original writing was not opened. Temporary evidence remains under `C:\Users\hassa\AppData\Local\Temp\kora-native-check-JIQa7J`; screenshot is `test-results/native-installed.png` (generated/ignored). Initial harness attempts did not wait long enough for the large document to open; the completed check waited for the selected editable document.
- Added teaching comments to Dialog and the changed tests, and a recovery-verification explanation in LEARNING_GUIDE. Urdu fixtures use Unicode escapes without removing multilingual behavior.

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

Subsequent authorized frontend and native verification, packaging, installation and disposable-file evaluation are recorded above. Remaining performance and environment checks are listed below. Broader knowledge-network features remain deferred.

## Remaining current priorities

1. Owner acceptance of everyday writing responsiveness. The extreme-line fallback is verified; wrapping an extreme paragraph by choice can still be slow.
2. Finish native OS folder-picker/export dialog walkthroughs, cloud-only/offline OneDrive behavior and interruption during native replacement/power loss. Durable-draft crash recovery and local read-only/moved/conflict cases passed; these do not establish every OS/environment failure case.
3. Have the owner use a copy for ordinary writing sessions and confirm responsiveness before M3 daily-use completion. No original archive migration or shared-knowledge implementation was performed.

## Historical October 9 status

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

- Current frontend/native tests, packaging, installation and installed-app save/close/reopen checks passed October 16. Remaining runtime cases are listed above.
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

Continue the remaining current priorities above. Verification/install authorization is already granted. Use disposable files or an owner-selected copy; do not treat the old October 9 installer or browser-only measurements as current native evidence. M1/M2/M3 are not blanket-complete solely because builds and selected workflows passed.
