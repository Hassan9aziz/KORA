# Kora

A personal Markdown writing workspace. The current implementation is **unverified**: no build, runtime, save/recovery, or performance checks have been run for the new desktop foundation.

Start with [AI/CURRENT_STATE.md](AI/CURRENT_STATE.md) for status, [AI/ROADMAP.md](AI/ROADMAP.md) for priorities, and [AI/DESKTOP_SETUP.md](AI/DESKTOP_SETUP.md) for setup. Use copies of documents until save/recovery checks pass.

## Development paths

- Existing browser/Figma development: `pnpm dev` (configured default port 8443).
- Desktop-style browser development: `pnpm dev:desktop` (loopback port 8444).
- Native desktop development: `pnpm desktop` (requires Windows Rust/MSVC/WebView2 setup).
- Windows packaging: `pnpm desktop:package` (not yet run).

These commands are instructions, not evidence that the app has been built or launched. The first native version needs authorized verification before use with original writing.

## Source ownership

Markdown files stay in the selected folder. UI settings stay separate. Tauri and browser adapters share a document-session contract; see [AI/ARCHITECTURE.md](AI/ARCHITECTURE.md).
