# Kora

**Owner status, October 15:** Kora is built for version 1. This describes the owner's current milestone assessment; recorded build results and outstanding runtime evaluations below remain separate. The expanded knowledge-network vision is future development beyond that personal foundation.

A personal-first writing and knowledge workspace, with a longer-term vision of an organized knowledge network: authored books and nested ideas, contextual discussion, reviewed contributions, and shared libraries that preserve authorship.

The current implementation is the Windows/local Markdown foundation. Frontend and native builds and installer packaging passed on October 9, as recorded in CURRENT_STATE; installation, runtime, save/recovery, and performance evaluation remain outstanding. The broader knowledge network is future direction, not implemented functionality.

Start with [AI/CURRENT_STATE.md](AI/CURRENT_STATE.md) for status, [AI/ROADMAP.md](AI/ROADMAP.md) for priorities, and [AI/DESKTOP_SETUP.md](AI/DESKTOP_SETUP.md) for setup. Use copies of documents until save/recovery checks pass.

Read [the product vision](AI/KORA_MASTER_CONTEXT.md) and [future knowledge-network concepts](AI/FUTURE_IDEAS.md) for the October 15 direction update. Personal writing remains independently useful; public participation is optional.

## Development paths

- Existing browser/Figma development: `pnpm dev` (configured default port 8443).
- Desktop-style browser development: `pnpm dev:desktop` (loopback port 8444).
- Native desktop development: `pnpm desktop` (requires Windows Rust/MSVC/WebView2 setup).
- Windows packaging: `pnpm desktop:package` (October 9 packaging success recorded in CURRENT_STATE).

These commands are instructions, not evidence that the app has been built or launched. The first native version needs authorized verification before use with original writing.

## Source ownership

Markdown files stay in the selected folder. UI settings stay separate. Tauri and browser adapters share a document-session contract; see [AI/ARCHITECTURE.md](AI/ARCHITECTURE.md).

## Learn the code

Read [LEARNING_GUIDE.md](LEARNING_GUIDE.md) for the reading order and explanation coverage. The [Proximity learning and language standard](AGENTS.md#proximity-learning-and-language-standard) applies to all new and modified code: English-only explanations beside complex lines or short related blocks.
