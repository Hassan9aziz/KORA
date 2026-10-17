# Verification queue

The owner authorized tests, builds, installation, launches and the October 16 performance/failure follow-up. Current evidence includes 15 core, 7 browser and 8 native tests, packaging/install, real save/close/reopen, durable-draft crash recovery and read-only/moved/conflict cases in temporary and OneDrive folders. The checklist below mixes completed coverage with remaining scenarios; CURRENT_STATE.md records the distinction. OS dialogs, cloud-only/offline hydration and interruption inside native replacement remain open.

## October 15 authorized repair checks

Authorization is granted. Current type check, 13 core tests, both frontend builds and 6 mocked-IPC browser tests passed; see CURRENT_STATE. On October 16 native prerequisites were confirmed, 7 native tests and release packaging passed, and the installed app saved/closed/reopened disposable files through real IPC. Remaining native cases and the extreme-paragraph performance limit are listed in CURRENT_STATE. Specifically cover recovery prompts on direct open, recent-folder reopen and reload; blocked navigation/close before resolving a draft; mixed-ending draft rejection with export available; and immediate outline clearing on file switches. Existing runtime and native tests are source only until results are recorded.

## 1. Compile and package

- TypeScript no-emit check over UI, adapters, worker, and desktop Vite config.
- Existing browser build and isolated desktop web build.
- Rust compile, generated command capabilities, native dialog/IPC access, icons/CSP, Windows packaging.
- Document exact command, versions, outcome, and actionable diagnostics; fix failures before broader evaluation.

## 2. Save correctness with disposable files

- Create/open/save/reopen empty and ordinary files; names with Unicode and nested folders.
- Preserve Urdu/English, BOM, LF, CRLF, CR, trailing whitespace, frontmatter, unknown syntax, and final newline presence.
- Mixed endings stay read-only and unsupported encodings do not get overwritten.
- Edit during a pending save; ensure newer edits stay dirty and navigation/close cannot drop them.
- Failed write, read-only destination, missing/moved file, unavailable OneDrive placeholder, and interrupted save retain recoverable text.
- Conflict before/during save preserves editor changes and exposes reload/export actions.
- Reload during outstanding writing does not dispose a session while it writes.
- Recovery opens the correct workspace/file after restart/reselection; same-named folders cannot cross-contaminate copies.
- A differing recovery draft is offered before editing; identical drafts do not prompt. Continuing with disk leaves the draft available until a later edit replaces it. A newer external disk edit is never described as older merely because a draft exists.
- Session edit/save guards hold while the recovery choice is pending, including shortcuts. Unsupported/read-only text can export a draft without silently converting the original.
- Restore pauses autosave; original disk content is unchanged until explicit save.
- Retention is bounded; browser quota/permission failures are visible.
- Native traversal/symlink boundaries and permission capabilities reject out-of-scope operations.
- Browser create and native replace race limitations are documented honestly, not treated as proven cross-process locking.

## 3. Representative performance

Use a generated or owner-approved copy of 300,000+ words, including long paragraphs and mixed scripts. Record bytes, lines, longest line, machine, build mode, settings, and timings. Compare typing, scrolling, undo, find, outline, save, preview, and memory. Include repeated save/close/reopen sessions. Compare with Sublime on the same file if useful.

The worker and virtualized editor are design choices, not a passed benchmark. Agree usable thresholds with the owner. Check full-text serialization/worker messages, regex word counting, search reading, recovery writes, and CodeMirror wrapping/highlighting before adding complexity.

## 4. Everyday usability

- Folder picker and dialogs work in the native window and supported standalone browser.
- Last location and settings recover after reopening/reselection.
- Keyboard, focus mode, small-window layout, screen-reader labels, and dark theme.
- Changing or closing workspace search terminates worker matching, drops stale results, and releases pending promises. Worker failures are not reported as unreadable files.
- Switching documents clears old outline headings immediately; canceled workers cannot publish into a new session.
- Reading preview does not run HTML, navigate links, or request remote images.
- No false saved status, misleading active prototype buttons, network-required fonts, or unacknowledged conflicts.
- Packaging/updating preserves the external writing folder.

After authorization and checks, update CURRENT_STATE with evidence and remaining limits, then review the M1/M2 gates. Do not mark the full roadmap complete because the source files now exist.
