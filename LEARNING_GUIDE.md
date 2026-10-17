# Learning Kora

Kora belongs to Hassan's Proximity portfolio. All authored explanations are English-only.

## Reading order

1. Read AI/ARCHITECTURE.md for the whole system.
2. Read src/core/document-session.ts for document state, recovery and save ordering.
3. Read src/features/editor/MarkdownEditor.tsx for the React-to-CodeMirror connection.
4. Read src/features/outline/useAnalysis.ts for delayed background analysis.
5. Read src-tauri/src/workspace.rs for native path validation and file operations.
6. Follow src/core/workspace.ts and src/platform/ to compare the storage adapters.

## Trace one edit

The editor sends a CodeMirror Text value to DocumentSession.edit. The session marks it dirty and restarts a timer. With autosave enabled and no conflict/error, the timer calls save. Saving captures the current text and edit revision, writes a recovery draft, and asks the adapter to write against the expected disk version. If typing continued during the write, the newer revision remains dirty.

The Rust implementation checks the disk version, preserves the previous disk contents, prepares a synchronized temporary file, checks the version again, and replaces the target. These checks do not make the operation immune to other programs writing concurrently.

## Terms

- **Revision:** a counter for local edits.
- **Disk version:** a fingerprint of stored contents used to detect outside changes.
- **Promise:** an asynchronous operation whose result arrives later.
- **Debounce:** wait for activity to pause before starting repeated work.
- **Generation:** a signal to rebuild editor state after restoring text.
- **Worker:** background JavaScript execution separate from the UI thread.

## Explanation coverage

The four source files in steps 2–5 have a focused inline explanation pass. Other source files, adapters, UI, tests and configuration still need their own detailed passes. Existing comments elsewhere are not a claim of complete teaching coverage.

This change documents source behavior only. No application build, runtime test or save-safety evaluation was performed. Unicode test fixtures in workspace.rs use escapes that preserve the same characters while keeping authored source explanations in English.

## Practice

Explain why a completed save can leave the document dirty. Then follow generation from restore to the editor effect. Finally, locate the check that rejects an outdated analysis response.

## Recovery-dialog verification (October 16)

The shared Dialog component receives `dismissible=false` from RecoveryPrompt. This suppresses the close button and the browser's default Escape dismissal. The user must choose to load or keep the disk version; DocumentSession separately guards edits and saving. UI blocking alone is insufficient because shortcuts or other callers can still invoke session methods.

The session tests use a simulated storage adapter to control failures and delayed writes. The browser tests run the real editor but substitute in-memory records for Tauri commands (IPC means messages between the web interface and native Rust process). Neither proves native disk safety. The Rust workspace tests use disposable directories and the real read/write/recovery functions. Each layer answers a different question.

Fixtures express Urdu with Unicode escapes such as `\u0627` in TypeScript and `\u{0627}` in Rust. Both represent an actual Urdu character at runtime; English-only source does not remove international-text coverage. Repeating short samples locally creates large documents without generating a large AI response.

Cargo reconciled the root package version in Cargo.lock from 0.1.0 to the manifest's 0.2.0. This was an automatic lockfile update, not a dependency upgrade. Keep generated lockfiles free of teaching comments; explanations belong here.

This pass adds explanations to Dialog and the changed tests. It does not claim every source file now meets the full teaching standard. Current verification results belong in AI/CURRENT_STATE.md.

## Extreme lines and display cost

`src/features/editor/long-lines.ts` separates document size from the length of an individual line. CodeMirror stores line breaks as data; visual wrapping only changes how a line is drawn. Profiling the installed app found roughly 10 seconds in browser layout for a single multilingual paragraph containing over 300,000 words. Disabling wrapping in a diagnostic run reduced opening to 483 ms. This is a display workaround, not a faster wrapping algorithm.

The editor now pauses wrapping when a line exceeds 100,000 UTF-16 code units (JavaScript string length). This is a conservative guard, not a measured universal limit. A notice explains sideways scrolling and offers **Wrap anyway**. The exception does not change stored text or the saved wrapping preference. Overrides belong to the current document generation so they cannot accidentally enable slow wrapping in another document.

The CodeMirror state field checks line lengths on open and only affected lines after edits. It detects pasted paragraphs and joined lines without serializing the whole document on each keystroke. Once detected, the guard stays enabled until that editor is reopened; this prevents repeated layout changes while editing around the threshold. Undo, search and saving still use the complete document.

The native writer checks the Windows read-only attribute before creating a temporary replacement. A failed save leaves the session dirty and its recovery draft available. A recovery draft is written after a typing pause, so a forced stop before that write finishes can still lose the newest keystrokes; a crash test that waits for a durable draft does not establish zero-loss recovery.
