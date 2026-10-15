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
