# Feature boundaries

The active application composes feature components from `src/app/App.tsx`.

- `editor`: CodeMirror and bounded preview. Keep full document text out of React component state.
- `workspace`: tree/creation/navigation metadata. Use `WorkspaceAdapter`; never call desktop APIs here.
- `outline`: background text analysis and capped UI results.
- `search`: explicit cancelable search of saved files; no hidden always-on indexing.
- `settings`: appearance/autosave preferences only, separate from source content.
- `history`: recovery selection; restore into the session, not directly onto disk.

Cross-cutting changes go through `src/core/document-session.ts` and `src/core/workspace.ts`. Native implementation stays in `src/platform` and `src-tauri`. Avoid adding generic arbitrary-file/shell methods to simplify one feature.

Future plugin, thoughts, sync, and mobile features are intentionally not represented by empty executable modules or fake UI. Their requirements live in `AI/FUTURE_IDEAS.md` until activated. Add concrete feature files when their contract is understood; there is no benefit in committing to unused APIs now.
