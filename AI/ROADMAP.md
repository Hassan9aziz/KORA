# Kora progression roadmap

Updated: 2026-10-15. Planning document; not a claim that features are implemented. Build/packaging evidence lives in CURRENT_STATE; milestone gates below concern runtime outcomes.

## Direction

Make Kora a dependable personal Windows writing app that opens an existing Markdown folder, preserves its files, and comfortably edits a single document of 300,000+ words. Preserve Index / Editor / Outline. The user's files currently live in OneDrive and must remain usable in other editors. AI is not current work.

The longer-term direction now includes an organized knowledge network: authored works, contextual conversations, reviewed revisions, and shared libraries/topics that retain original authorship. See FUTURE_IDEAS for the October 15 concepts and unresolved designs. This expands the destination without changing the immediate desktop safety and usability gates.

Progress follows demonstrated outcomes, not calendar deadlines. Day/week/year horizons below are orientation, not promises. A useful personal app is a successful outcome even if the ecosystem never happens.

## Status and operating rules

Use **planned**, **in progress**, **implemented, unverified**, **verified**, **deferred**, or **blocked**. Reserve **done** for a completed outcome with evidence. Documentation completion is separate from software completion.

Record the active milestone, changes, verification evidence, issues, and next action in [CURRENT_STATE.md](CURRENT_STATE.md). Record important choices in [DECISIONS.md](DECISIONS.md). A button is not an implemented feature.

The owner controls when tests, builds, app launches, and performance checks run. Ask when not already authorized; a roadmap checklist is not authorization. Unverified work does not pass a release gate. Use copies or generated documents for failure checks, never the sole original archive.

## Current checkpoint

| Milestone | Status | Dependency |
|---|---|---|
| M0: Direction and progression documentation | Written 2026-10-08 | Owner may refine choices |
| M1: Desktop and large-document feasibility | Builds and synthetic exercises passed; extreme-line fallback reduced installed open/edit/save from 14.7 s to 3.79 s | Owner acceptance of measured responsiveness; extreme wrapped layout remains slow |
| M2: Safe local Markdown writing | Tests, native save/close/reopen, durable-draft crash recovery, read-only/moved/conflict checks passed, including local OneDrive files | OS dialogs, cloud-only/offline hydration and interruption during native replacement |
| M3: Personal daily-use release | 0.2.0 installer built and installed; daily-use acceptance pending | M2 |
| M4: Better writing and knowledge navigation | Deferred | Stable daily use |
| M5: Private distribution and portability | Deferred | Safe install/update and recovery |
| M6: Extensibility and plugin consolidation | Deferred | Stable core and extension boundaries |
| M7: Optional thought organization and AI | Explicitly deferred | Owner chooses to revisit |

## M0 — Establish the direction

**Outcome:** Future sessions can understand the product, limitations, and next action without reconstructing this conversation.

- Capture the existing Markdown/OneDrive workflow and large-file requirement.
- Distinguish requirements from suggested technologies.
- Replace browser-storage-first plans with direct Markdown ownership.
- Preserve long-term ideas without making them immediate tasks.
- Keep document roles clear; create a file only when it has a distinct purpose.

**Evidence:** This roadmap, updated state/decision records, [DESKTOP_PLAN.md](DESKTOP_PLAN.md), and [FUTURE_IDEAS.md](FUTURE_IDEAS.md). No runtime changes or performance claims.

## M1 — Prove the desktop and editor foundation

**Outcome:** Open a representative large Markdown file in a desktop Kora prototype and establish whether editing fits the user's needs.

1. Inspect installed tools and project scripts. Preserve the UI; extract only what this work needs.
2. Evaluate the proposed Tauri + React + CodeMirror 6 route. Electron remains a fallback, not a second shell to maintain.
3. Add folder/file selection through a narrow desktop adapter. No hardcoded private folder path is required.
4. Initially load a copy/read-only sample. Keep text in a dedicated editor model rather than rebuilding it through React on every keystroke.
5. Evaluate a single 300,000+ word file, including long paragraphs, wrapping, mixed Urdu/English, headings, links, and undo. Do not require splitting it.
6. Record cold/warm opening, typing, scrolling, search, outline work, and memory with file size, machine, settings, and build type. Agree acceptable behavior with the owner.

**Gate:** Authorized evaluation shows acceptable behavior on the owner's machine. If not, investigate the measured bottleneck before committing to the shell/editor. Small installer size alone does not pass.

**Not yet:** A safe daily writing release, AI, plugins, a sync service, rich block editing, or broad refactoring.

## M2 — Make local writing trustworthy

**Outcome:** Open folder → edit file → save → close → reopen with intended content preserved.

- Ordinary `.md` files are the source of truth. Browser storage may hold disposable preferences, never the only copy of writing.
- Implement real navigation and basic file creation; handle filenames and Unicode safely.
- Preserve syntax, whitespace, line endings, and supported encodings. Opening alone must not rewrite a file. Detect unsupported input rather than silently converting it.
- Add Ctrl+S and debounced autosave; coordinate writes and distinguish dirty, saving, saved, and failed states.
- Protect pending edits when switching or closing. Failed writes leave recoverable content and visible errors.
- Implement safe replacement writes where supported, recovery copies, and external-change detection. Do not silently overwrite newer disk content.
- Handle missing folders, read-only files, offline OneDrive placeholders, write failures, and edits from another application. Automatic conflict merging is not assumed.
- Keep writing outside the installation directory. Decide settings/recovery locations and retention with the owner.

**Gate:** Authorized checks establish save/reopen correctness, recovery after interrupted/failed writes, and safe external-change behavior. Record limits before daily use of the original archive.

## M3 — Make Kora comfortable for daily use

**Outcome:** Launch from a desktop shortcut and use Kora as an ordinary writing environment.

- Package Windows build; document launch, update, and recovery.
- Remember folder, document, caret/scroll position, theme, and panels.
- Make fonts, size, spacing, page width, wrapping, and themes configurable without changing source text.
- Derive Outline from real headings without full rescans on every keystroke.
- Add in-document search, then folder search with cancelable/background work as needed.
- Add rename/move with conflict handling; design deletion to be recoverable.
- Keep core writing offline; bundle required assets rather than relying on remote fonts.
- Remove or clearly label misleading prototype controls.

**Gate:** Owner completes ordinary writing sessions and confirms usability. Authorized checks cover launch without a dev terminal, updates preserving writing, and M2 safety. Prioritize observed friction before expansion.

## M4 — Deepen writing and knowledge features

**Outcome:** Better navigation and structure without losing responsiveness or Markdown portability.

Choose slices from actual needs:

1. Heading folding, larger outlines, keyboard navigation, favorites, and recent files.
2. Reading preview, relative attachments, links, tables, quotations, code, and footnotes.
3. Internal links, backlinks, stable references, and safe renames. Design identity and relative-link rules before rewriting links.
4. Version history/comparison beyond recovery copies, with bounded retention and restore UI.
5. Optional formatted editing and structural rearrangement, only with Markdown round-trip rules and large-file behavior understood.
6. Import/export for non-Markdown material, printing/PDF, and accessibility improvements.

**Gate per slice:** A real workflow improves, content stays portable, and authorized regression/performance evidence is recorded. Do not convert the archive to proprietary content just to enable visual features.

## M5 — Share selected copies and expand reach

**Outcome:** Specific people can use their own copies without making the owner's writing public.

- Start with independently stored local workspaces, manual update guidance, known limitations, and recovery instructions.
- Selective distribution is not enforceable access control: recipients can forward an installer.
- Reassess signing, updates, licensing, support, and actual costs at release time.
- Consider other desktop systems based on demand and maintenance capacity.
- Mobile is a separate usability/file-access investigation, not an automatic result of a desktop wrapper.
- OneDrive folder use is separate from a Kora sync service. Accounts, shared workspaces, encryption, conflicts, and collaboration need separate designs if requested.

**Gate:** Clear scope, safe updates, manageable support, and independent single-user local writing.

## M6 — Extend without multiplying duplicate plugins

**Outcome:** Extensions remain manageable for users and creators.

- Introduce a small versioned extension API only after core boundaries stabilize.
- Define permissions, disable/uninstall behavior, compatibility, and failure isolation before running third-party code.
- Start from missing capabilities; use settings where a plugin is unnecessary.
- Explore creator proposals and algorithm-assisted overlap detection. Explain shared/unique capabilities and suggest collaboration or voluntary consolidation.
- Preserve legitimate alternatives; similar descriptions do not justify automatic merging.
- Account for licenses, authorship, settings/data migration, existing users, and maintenance ownership.

**Gate:** Core reliability and private writing are protected. Consolidation is creator-reviewed and preserves user choice. See [FUTURE_IDEAS.md](FUTURE_IDEAS.md).

## M7 — Optional thinking assistance, later

**Outcome:** Clarify accumulated writing while preserving original text and human control.

- Daily free writing/dump, clearer thoughts, and separate plans/suggestions views.
- Optional summaries, themes, unresolved questions, and important/recent memories linked to sources.
- User corrections, pinning, exclusions, and forgetting; suggestions do not become commitments automatically.
- AI is optional for writing, opening, basic search, and saving. Revisit privacy, local feasibility, costs, and stale/conflicting interpretations before implementation.

**Gate:** Owner explicitly chooses to pursue it; it solves an observed need without displacing writing.

## Future knowledge-network track — not yet activated

After M1–M3, choose small slices from the expanded vision alongside justified M4 work: personal library structure and versions, publication/browsing, passage discussions, reviewed contributions, then shared topic/argument navigation. This is not dependent on first building a plugin marketplace or AI. Each slice needs its own scope and evidence before advancing.

Before any public/collaborative implementation, resolve the relevant identity, permissions, provenance, licensing, source-version and moderation questions in FUTURE_IDEAS. Preserve offline personal writing and Markdown portability. Do not prebuild the entire network schema in the desktop app just to anticipate it.

## Time horizons — direction, not deadlines

| Horizon from October 2026 | Focus | Evidence |
|---|---|---|
| First session / day | M0 and scope M1 | Shared direction, prerequisites, representative workload |
| First sessions / weeks | M1 then M2 | Large-file behavior measured; save/recovery demonstrated |
| Following weeks / months | M3 | Comfortable writing from a desktop shortcut |
| First year | Stabilize M3 and selected M4 slices | Real archive use, safe updates, fewer recurring issues |
| Years 1–3 | Deeper writing tools, possibly private distribution | Repeated needs and maintenance capacity justify additions |
| Years 3–5 | Optional extensions, platforms, or thinking assistance | Explicit decisions and mature prerequisites |
| Years 5–10, toward 2036 | Longevity | Writing readable outside Kora; practical restore, migrations, maintenance |

Horizons may overlap or never be needed. The ten-year goal is a trusted home for years of writing, not a commitment to every possible feature.

## Review rhythm

- End of implementation sessions: update status, evidence, issues, and exact next action.
- At milestone boundaries: review the gate with the owner before expanding scope.
- During daily use: prioritize observed friction over speculation.
- Every few months of active development: revisit choices, costs, and priorities. This creates no automatic scheduled task.
- Yearly when useful: review portability, recovery, dependencies, and whether Kora still serves its purpose.

New ideas enter FUTURE_IDEAS unless explicitly reprioritized. Ask about decisions affecting data, compatibility, substantial scope, or workflow; keep small reversible choices moving.
