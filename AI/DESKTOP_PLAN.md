# Desktop and large-document plan

Updated: 2026-10-08. This design preceded the first implementation pass. Tauri, CodeMirror, adapters, save coordination, and recovery now exist in source but are unverified. See CURRENT_STATE for actual scope and limitations, DESKTOP_SETUP for prerequisites, and VERIFICATION_PLAN for checks awaiting approval.

## User requirements

- Personal Windows use, desktop launch, no mandatory hosting, account, AI, or runtime subscription.
- Existing Markdown files in OneDrive are the source of truth. The user previously wrote in Notion, Obsidian, VS Code, and now Sublime Text; responsiveness drove the move to Sublime.
- A single file can exceed 300,000 words. Do not force splitting or normalize contents just to suit the app.
- Customizable appearance, access from other editors, and long-term maintainability.
- The agent handles coding and explains consequential choices. Documentation work does not authorize runtime tests, builds, or launches.

## Proposed technology direction

The first implementation uses **Tauri + React/TypeScript + CodeMirror 6** under the owner's broad implementation request. Evaluation is still outstanding; this is not a performance result or irreversible commitment.

Tauri uses a system webview and Rust desktop layer. Electron bundles Chromium/Node and can keep desktop code in JavaScript/TypeScript. Both reuse the UI. Neither guarantees fast typing: the editor, workload, rendering, and background work matter.

Do not combine both shells. Preserve a narrow desktop boundary so a later switch changes file access, permissions, lifecycle, and packaging more than the editor/UI. Migration still requires work and verification. A fully native UI remains possible if measured needs justify substantially more UI replacement.

Primary references consulted 2026-10-08:
- [Tauri architecture](https://tauri.app/concept/architecture/)
- [Tauri prerequisites](https://tauri.app/start/prerequisites/)
- [Electron process model](https://www.electronjs.org/docs/latest/tutorial/process-model)
- [CodeMirror examples, including huge documents](https://codemirror.net/examples/)

## Boundaries

```text
React: Index, Outline, settings, surrounding UI
                  |
Editor model: document text, selection, undo
                  |
Workspace service: file identity, dirty state, save coordination
                  |
Desktop adapter: choose folder, read, safe write, watch
                  |
Existing Markdown folder (OneDrive syncs separately)
```

These are responsibilities, not a demand for a large framework or fixed directory tree. Extract code as needed. No wholesale app rewrite is required.

Scope file access to the user's selection. Markdown is untrusted content to render, not executable code. Avoid arbitrary shell access from the UI. Keep settings, caches, recovery copies, and writing distinct; choose locations during M2 design.

## Save behavior to design before daily use

1. Read content and retain file-version information for outside-edit detection.
2. Editing marks a document dirty. The editor owns text with minimal repeated full-text copying.
3. Explicit save or a pause triggers coordinated writing. Older pending writes cannot overwrite newer edits out of order.
4. Detect conflicts before replacement. Watch notifications help but are not the sole race/conflict protection.
5. Write safely and retain recovery data under a documented policy. Show saved only for the version actually written.
6. On failure retain dirty content, explain the problem, and allow retry or a recovery copy.
7. Handle closing/switching while dirty or saving. Recovery must not require cloud access.

Local save success does not prove OneDrive upload completion. Sync may propagate unwanted edits/deletions, so recovery remains necessary. Offline placeholders and concurrent editing need explicit handling. No direct OneDrive integration is needed initially.

## Markdown and customization

Font, spacing, width, theme, and wrapping settings must not rewrite text. Content commands, such as making a heading, intentionally change Markdown.

Source editing with a scoped reading preview is proposed first. Preserve unknown syntax even when the preview cannot interpret it. Preserve mixed Urdu/English, Unicode, links, frontmatter, whitespace, and supported line endings/encodings. Detect unsupported encodings instead of guessing and overwriting.

Formatted editing is later because serialization can alter existing files. Define supported syntax and round-trip guarantees before enabling it on the archive.

## Performance record — not yet run

Use an owner-selected copy or generated representative file. The personal folder path is not needed to implement a picker.

| Context or measure | Evidence |
|---|---|
| Machine, RAM, storage, OS | Not collected |
| File bytes, words, lines, longest lines | Not collected |
| Mixed scripts, wrapping, Markdown features | Requirements known; sample not chosen |
| Cold/warm launch and file opening | Not measured |
| Typing, selection, undo, scrolling | Not measured |
| Search and outline while editing | Not measured |
| Save time and responsiveness during saving | Not measured |
| Idle/loaded/sustained-use memory | Not measured |
| Development versus packaged build | Not compared |
| Same-file comparison with Sublime if useful | Not measured |

Agree acceptable behavior with the owner rather than declaring arbitrary numbers. Avoid full-document work per keystroke, rendering the entire document, unbounded undo/recovery storage, and synchronous whole-workspace indexing on the UI thread. Measure before adding complexity.

## Effort and cost

An initial shell can take hours; Tauri setup may add a day or more depending on tools and failures. These are orientation estimates only. Safe saving, recovery, compatibility, and large-file behavior require additional sessions with either shell. Do not promise exact agent tokens or a completion date before feasibility work.

Personal local operation needs no paid hosting or runtime subscription under this plan. Development/model usage, signing, future distribution, and optional services are separate concerns. Recheck costs when relevant. Smaller packaging does not guarantee lower total memory or faster editing.

## Questions at the relevant milestone

| Question | Needed by | Current treatment |
|---|---|---|
| Keep Tauri/CodeMirror after evaluation? | M1 gate | Implemented in source; evaluation outstanding |
| Which representative copy and what feels fast enough? | M1 evaluation | Ask owner; do not modify original archive |
| Source editing + preview acceptable initially? | Editor workflow | Proposed; custom appearance required |
| Recovery location and retention? | M2 | Provisional local defaults: one draft and 20 pre-save versions; visible in Settings, owner may revise |
| Common syntax, attachments, concurrent editing? | M2 | Preserve unknown syntax; clarify concrete cases |
| Who needs copies/mobile? | M5 | Deferred, not blocking desktop use |

The owner welcomes questions. Ask those affecting the next slice while continuing independent work where possible.
