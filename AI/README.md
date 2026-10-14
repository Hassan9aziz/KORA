# Kora AI & Documentation

This folder contains the master context and comprehensive documentation for Kora development.

## Resume here — 2026-10-15

The immediate objective is a personal Windows app using the owner's existing OneDrive Markdown folder, including a single 300,000+ word file. CURRENT_STATE records October 9 frontend/native builds and installer packaging; runtime safety and performance evaluation remain outstanding. The October 15 vision expands toward an organized knowledge network with authored works, contextual discussion, reviewed revisions and shared topics. These remain future concepts; AI and plugins are also deferred. Start with CURRENT_STATE for evidence and KORA_MASTER_CONTEXT/FUTURE_IDEAS for direction.

For each new work session:
1. Read KORA_MASTER_CONTEXT for principles and its current priority checkpoint.
2. Read CURRENT_STATE for what exists, verification status, and the exact next action.
3. Read the active milestone in ROADMAP, then DESKTOP_PLAN for desktop/editor work.
4. Consult DECISIONS before changing a consequential choice; inspect relevant code before implementation.

| Document | Owns |
|---|---|
| [KORA_MASTER_CONTEXT.md](KORA_MASTER_CONTEXT.md) | Enduring product principles |
| [CURRENT_STATE.md](CURRENT_STATE.md) | Actual implementation, evidence, current handoff |
| [ROADMAP.md](ROADMAP.md) | Milestones, dependencies, completion gates, time horizons |
| [DESKTOP_PLAN.md](DESKTOP_PLAN.md) | Proposed desktop/editor boundaries, safety, evaluation, open questions |
| [FUTURE_IDEAS.md](FUTURE_IDEAS.md) | Knowledge-network concepts, provenance, open designs, plugin consolidation and thought assistance |
| [DECISIONS.md](DECISIONS.md) | Requirements, proposals, accepted choices, superseded choices |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Current code organization, clearly separated from planned design |
| [CHANGELOG.md](CHANGELOG.md) | Dated changes, not the active task list |
| [DESKTOP_SETUP.md](DESKTOP_SETUP.md) | Prerequisites, launch/package commands, storage locations |
| [VERIFICATION_PLAN.md](VERIFICATION_PLAN.md) | Checks awaiting explicit authorization, no implied results |

Keep this small set authoritative. Historical session notes are context, not current instructions. Add a focused spec only when a feature needs detail that does not fit these documents; link it here. Do not create duplicate roadmaps per session.

At the end of a session update CURRENT_STATE, relevant decisions/architecture, and CHANGELOG. Record implemented-but-unverified work honestly. Tests/builds/launches require owner authorization when not already given; documentation checklists do not grant it.

## Quick Start for AI Agents & Developers

**New to Kora?** Read in this order:

1. **[KORA_MASTER_CONTEXT.md](./KORA_MASTER_CONTEXT.md)** (5-10 min)
   - The foundational product and development philosophy
   - 45 core principles for every decision
   - **Read this first before making any changes**

2. **[CURRENT_STATE.md](./CURRENT_STATE.md)** (5 min)
   - What actually works right now
   - What's partial or incomplete
   - Known issues and limitations

3. **[ARCHITECTURE.md](./ARCHITECTURE.md)** (10-15 min)
   - How the system is organized
   - Framework, components, state management
   - Current technical structure

4. **[DECISIONS.md](./DECISIONS.md)** (10 min)
   - Important architectural choices made
   - Why those choices were made
   - Consequences and future review points

5. **[ROADMAP.md](./ROADMAP.md)** (15 min)
   - What's planned next
   - Progression milestones and nonbinding time horizons
   - Dependencies between features

6. **[CHANGELOG.md](./CHANGELOG.md)** (2 min)
   - Historical record of changes
   - What changed when

## For Specific Tasks

### Planning a feature
→ Read: KORA_MASTER_CONTEXT (current checkpoint and sections 38-43) + ROADMAP.md; DESKTOP_PLAN.md for M1–M3

### Making an architectural decision
→ Read: DECISIONS.md + KORA_MASTER_CONTEXT (sections 9, 37)

### Understanding current code
→ Read: CURRENT_STATE.md + ARCHITECTURE.md

### Debugging an issue
→ Read: CURRENT_STATE.md (Known Issues section) + relevant ARCHITECTURE section

### Reviewing existing code
→ Read: DECISIONS.md + ARCHITECTURE.md for context, then inspect code against philosophy

---

## The Three Documents You'll Reference Most

### 1. KORA_MASTER_CONTEXT.md
**The north star.** Product principles and development rules.

**Use it when**:
- Making product decisions
- Uncertain about design direction
- Wondering if a feature fits Kora's philosophy
- Instructed by the project owner to "check the context"

**Key sections**:
- Section 1-6: What Kora is and isn't
- Section 12: Design principles (calm, serious, focused)
- Section 38-43: How to approach feature requests
- Section 41: The most important rule (can you think in Kora?)

### 2. CURRENT_STATE.md
**The ground truth.** What actually works vs. what's planned.

**Use it when**:
- Starting work on a task
- Testing a feature
- Wondering if something is implemented
- Building on existing code

**Key sections**:
- "What Works" - Stable features
- "What's Partial" - Incomplete work
- "Not Implemented" - What's missing
- "Known Issues" - Bugs and limitations

### 3. ROADMAP.md
**The plan.** Phased development with priorities.

**Use it when**:
- Asked "what's next?"
- Prioritizing work
- Estimating timeline
- Planning a feature set

**Key sections**:
- Current checkpoint - milestone status and dependencies
- M1–M3 - feasibility, safe writing, daily use
- M4–M7 - later capabilities and gates
- Time horizons - first session through ten years, not deadlines

---

## Important Principles to Remember

### From the Master Context

1. **Kora is for serious thinking**
   - Calm, focused interface
   - No gamification or attention-grabbing UI
   - The writing itself is the priority

2. **Local-first and data-owned by the user**
   - No mandatory cloud accounts
   - No AI subscriptions required
   - User's writing is more important than the app

3. **Simplicity over cleverness**
   - Understandable code beats impressive code
   - Boring, reliable technology over novelty
   - Gradual development beats big rewrites

4. **Don't destroy existing work**
   - Make changes localized, not sweeping
   - Preserve working behavior
   - Improve incrementally

5. **Teach while building**
   - Explain important concepts in plain English
   - Show where logic lives
   - The owner is learning software development

### Development Workflow

**When working on Kora**:

1. **Read the relevant documentation** (see "Quick Start" above)
2. **Inspect current code** to understand what's there
3. **Identify dependencies** - what else might break?
4. **Make the smallest sensible change** (not a rewrite)
5. **Verify when authorized** - Record what was checked and leave unverified behavior explicit
6. **Explain what changed** - Plain English, important concepts only
7. **Update documentation** if architecture materially changed

---

## Document Maintenance

These documents are kept up-to-date as:

- Features are completed → CHANGELOG.md updated
- Architecture changes → DECISIONS.md and ARCHITECTURE.md updated
- Phase completion → ROADMAP.md and CURRENT_STATE.md updated
- Monthly check-in → ROADMAP.md adjusted based on progress

**Stale documentation is worse than no documentation.**

If you find documentation that no longer matches the code:
1. Fix the code or update the docs
2. Don't ignore the discrepancy
3. Note the change in CHANGELOG.md

---

## Key Files in the Main Repository

**For context on what you're reading**:

- `src/App.tsx` - The main application (see ARCHITECTURE.md for overview)
- `src/index.css` - Global styles and theming
- `package.json` - Dependencies (React 19, Vite 8, Tailwind CSS v4, TypeScript)
- `vite.config.ts` - Build configuration
- `index.html` - HTML entry point

---

## Questions?

**"What should I do?"**
→ Check CURRENT_STATE.md for the next action and ROADMAP.md for the active milestone

**"Why was this decision made?"**
→ Check DECISIONS.md

**"Does this feature already work?"**
→ Check CURRENT_STATE.md

**"Is this approach okay for Kora?"**
→ Check KORA_MASTER_CONTEXT.md (sections 38-43)

**"What's the architecture?"**
→ Check ARCHITECTURE.md

---

## One More Thing

Remember the Master Context's most important rule (Section 41):

> **Kora should always answer this question: "Can a person sit down, open Kora, and think?"**
>
> If the answer becomes no because the interface is too complicated, too noisy, too social, too automated, or too focused on project-management mechanics, the product has drifted away from its purpose.
>
> Kora exists to give thought a place to live.

Keep this in mind for every decision.

---

Last updated: 2026-10-08
