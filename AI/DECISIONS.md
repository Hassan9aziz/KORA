# Kora Development Decisions

This document records important architectural and product decisions made during Kora's development.

## Decision: React + Vite for Initial Implementation

**Date**: Initial prototype (likely September-October 2026)

**Status**: Current

**Reason**:
- React provides familiar component model for UI
- Vite offers excellent development experience with fast hot reload
- TypeScript for type safety during development
- Tailwind CSS v4 simplifies styling without complex configuration
- Can run locally in a browser
- Suitable for evolving prototype toward either web or desktop application

**Alternatives Considered**:
- Vue.js - Could work equally well; team chose React
- Svelte - Would be more efficient but less familiar
- Vanilla JS - Less maintainable as complexity grows
- Desktop framework (Electron/Tauri) - Too early; need to prove concept first

**Consequences**:
- Application can eventually be wrapped in desktop environment (Electron, Tauri, etc.)
- Web-based approach means eventual support for local server + browser
- JavaScript ecosystem dependency (for now)
- Can be transpiled to other targets if needed later

**Revisit Criteria**:
- If performance becomes problematic with very large documents
- If need arises for native platform features not easily accessible from web
- If team decides desktop-only approach is preferable

---

## Decision: Hardcoded Data for Initial Prototype

**Date**: Prototype phase

**Status**: Temporary (to be replaced)

**Reason**:
- Allows rapid UI prototyping without persistence layer
- Makes it easy to test layout and interaction
- Clear separation between UI development and data management
- Can iterate on visual design quickly

**Alternatives Considered**:
- Implement full persistence immediately - Too complex for prototype phase
- Use localStorage - Could work but indexes a file-based approach long-term

**Consequences**:
- Data is lost on page refresh
- Cannot test multi-document workflows yet
- No basis for file organization testing
- Must implement persistence before beta

**Next Step**:
Replace hardcoded data with proper document loading (likely from localStorage/IndexedDB initially, moving to local files later for desktop version).

---

## Decision: Three-Panel Layout (Index, Editor, Outline)

**Date**: Initial design

**Status**: Current / Stable

**Reason**:
- Reflects Kora's philosophy: structural navigation (Index), focused writing (Editor), document structure (Outline)
- Index and Outline can be toggled independently
- Follows proven pattern from similar tools (Notion, Roam, etc.) while emphasizing writing
- Allows intelligent use of screen space

**Alternatives Considered**:
- Two-panel (Index + Editor only) - Less structural information visible
- Single panel with tabs - Less workspace awareness
- Floating sidebars - More complexity, less stable

**Consequences**:
- Layout complexity manageable with CSS Grid/Flexbox
- Must handle responsive behavior on smaller screens
- Outline requires real-time synchronization with document scrolling
- Users can configure their preferred panel visibility

**Constraints**:
- Must remain responsive below ~760px width
- Panels must be independently toggleable
- Editor must expand when panels are hidden

---

## Decision: Keyboard-First Interface with Mouse Support

**Date**: Initial design

**Status**: Current / Stable

**Reason**:
- Respects power users and long writing sessions
- Keyboard shortcuts reduce RSI risk
- Commands (⌘K) allow fast feature access
- Search (⌘P) fits familiar pattern

**Alternatives Considered**:
- Mouse-only interface - Inefficient for power users
- GUI-heavy with minimal keyboard support - Contradicts Kora's serious use case

**Consequences**:
- Must support discoverable keyboard shortcuts
- Command palette becomes important UI element
- Tooltips should show keyboard shortcuts
- Accessibility considerations (screen readers, etc.)

**Planned Shortcuts**:
- ⌘K / Ctrl+K - Command palette
- ⌘P / Ctrl+P - Search
- ⌘S / Ctrl+S - Save (local autosave)
- Escape - Close modals/menus
- ⇧ ⌘F - Focus mode
- Additional editor shortcuts TBD

---

## Decision: CSS Variables for Theming

**Date**: Initial design

**Status**: Current / Stable

**Reason**:
- Enables light/dark theme switching without multiple CSS files
- Respects reduced-motion and other accessibility preferences
- Simple to extend with additional themes
- Works within Tailwind CSS v4

**Alternatives Considered**:
- Separate CSS files per theme - Verbose and harder to maintain
- Tailwind's built-in dark mode - Works but CSS variables offer more flexibility
- CSS-in-JS - Unnecessary complexity for this use case

**Consequences**:
- All colors defined as CSS variables in `:root`
- Theme switching via class toggle (`theme-dark`)
- Colors in light and dark variants included in `:root`
- Easy to add new themes by adding variable definitions

**Implementation**:
- Light mode: default
- Dark mode: activated by `.theme-dark` class on root
- Toggle in settings modal

---

## Decision: No External Persistence Yet (Local-First Foundation Coming)

**Date**: Current development phase

**Status**: Temporary planning decision

**Reason**:
- Prototype phase focuses on UI correctness
- Persistence layer adds complexity
- Better to iterate on data model first
- Sequence: working UI → working persistence → syncing (optional)

**Planned Sequence**:
1. ~~Prototype UI~~ (current)
2. localStorage / IndexedDB persistence (next)
3. File-based persistence for desktop
4. Optional: cloud sync (future)
5. Optional: collaboration (further future)

**Consequences**:
- Current version loses data on refresh (acceptable for prototype)
- Persistence implementation will require data structure review
- File format decisions defer to persistence phase
- Search and internal links require persistent identifiers first

---

## Decision: React Hooks for State Management (Current)

**Date**: Prototype

**Status**: Under Review / May Change

**Reason**:
- Sufficient for current scale
- No external dependency overhead
- Clear, traceable code flow
- Good for learning

**Limitations Identified**:
- All state in one component (App.tsx) becomes unwieldy beyond ~500 lines
- Prop drilling for deeply nested components
- Difficult to share state across multiple independent features
- No built-in undo/redo capability

**Planned Evolution**:
- Continue with hooks for small features
- Consider Context API + useReducer for larger feature sets
- Evaluate lightweight state libraries (Zustand, Valtio) if complexity increases
- Avoid large frameworks (Redux) unless absolutely necessary

**Decision Point**: Revisit when App.tsx exceeds 600 lines or state updates become complex

---

## Decision: Tailwind CSS v4 (No Config File)

**Date**: Initial setup

**Status**: Current / Stable

**Reason**:
- v4 eliminates need for tailwind.config.js in many cases
- Built-in support for CSS variables
- Simpler setup and maintenance
- Plugin-based approach via @tailwindcss/vite

**Consequences**:
- Limitations if complex theming is needed (but current approach works)
- Upgrade path exists if config file becomes necessary
- All styling via classes or global CSS variables

---

## Decision: Typography: DM Sans (UI) + Source Serif 4 (Editor)

**Date**: Initial design

**Status**: Current / Stable

**Reason**:
- DM Sans: Modern, legible sans-serif for UI elements
- Source Serif 4: Professional serif font for editorial/writing content
- Clear visual distinction between interface and content
- Emphasizes the editor as the primary focus
- Variable fonts support responsive sizing

**Consequences**:
- Font loading via Google Fonts (network dependency for now)
- Future desktop version may bundle fonts locally
- All editorial content uses Source Serif by default

---

## Decision: No AI Requirements in Core Product

**Date**: Established in Master Context

**Status**: Current Policy

**Reason**:
- Kora must remain useful without AI services
- AI is optional enhancement, not foundation
- Preserves offline-first capability
- Avoids vendor lock-in to AI providers

**Possible Future AI Features** (not current priorities):
- Document classification
- Summarization
- Structural suggestions
- Semantic search
- Editing assistance

**Constraints**:
- No mandatory AI subscriptions
- No cloud-only AI features
- Local-first remains primary path
- AI should enhance, not replace, user capability

---

## Decision: Focus Mode Hides Panels

**Date**: Design

**Status**: Implemented

**Reason**:
- Writing-focused UI distraction reduction
- Preserves previous panel state
- Can toggle back easily with ⇧ ⌘F

**Implementation**:
- Hides Index and Outline panels
- Saves previous state in useRef
- Restores on exit

---

## Pending Decisions (To Be Made)

### Data Persistence Format
- **Question**: JSON files, SQLite, IndexedDB, or other?
- **Considerations**: Local-first requirement, offline support, eventual portability
- **Impact**: Core data model, import/export, sync capability

### Editor Implementation
- **Question**: ContentEditable, Monaco, ProseMirror, Slate, or other?
- **Considerations**: Rich text support, extensibility, maintainability, performance
- **Impact**: Editing capability, plugin support, eventual collaboration

### Search Backend
- **Question**: Simple string matching, lunr.js, MeiliSearch, or other?
- **Considerations**: Scale to thousands of documents, offline support, quality of results
- **Impact**: Search performance and features

### Internal Link Implementation
- **Question**: How to store references? How to track backlinks? How to handle renames?
- **Considerations**: Stable document IDs, reference integrity, rename-safety
- **Impact**: Knowledge graph capability, relationship management

### Mobile Strategy
- **Question**: Native app, responsive web, or both?
- **Considerations**: Development resources, offline capability, sync strategy
- **Impact**: Platform reach, maintenance burden

---

## Philosophy Alignment Checks

### Simplicity ✓
Current architecture is simple and understandable.

### Local-First ✓
UI runs locally; persistence strategy planned for local-first.

### User Ownership ✓
No cloud dependencies; data remains user's.

### Long-term Viability ✓
Architecture supports growing to very large document sets (future optimization).

### Learnability ✓
Code is readable; decisions are documented.

---

## Review Schedule

Review these decisions quarterly or when:
- Architectural changes are needed
- New major features are planned
- Performance issues emerge
- Team/owner priorities shift
