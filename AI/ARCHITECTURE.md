# Kora Architecture

## Overview

Kora is a personal-first writing and knowledge application built with React 19, Vite, and Tailwind CSS v4. It currently runs as a web prototype. A packaged offline desktop app and direct Markdown file access are planned, not implemented.

Updated documentation: 2026-10-08. This describes source structure, not runtime verification. CURRENT_STATE is authoritative for working/partial behavior. DESKTOP_PLAN describes the proposed future boundaries; Tauri and CodeMirror are not installed or finalized by this docs change.

## Framework & Technology Stack

- **UI Framework**: React 19 with TypeScript 5.7
- **Build Tool**: Vite 8 with React plugin
- **Styling**: Tailwind CSS v4 (via @tailwindcss/vite plugin)
- **Runtime Environment**: Node.js with pnpm
- **Deployment Target**: Figma Make (currently) / Local web application

## Project Structure

```
src/
  main.tsx          - React entrypoint
  App.tsx           - Primary application component
  index.css         - Global styles and Tailwind imports

index.html          - Vite HTML shell
package.json        - Dependencies and scripts
vite.config.ts      - Vite and Tailwind configuration
tsconfig.json       - TypeScript configuration
```

## Major Components

### Application Shell (`App.tsx`)

The main React component that coordinates the entire application.

**Key responsibilities**:
- Render the top bar with branding and workspace controls
- Render the three-panel layout (Index, Editor, Outline)
- Manage global keyboard shortcuts (⌘K for commands, ⌘P for search, etc.)
- Manage modal state (search, create, history, share, settings, command menu)
- Manage toast notifications

**State Management**:
- React `useState` for all UI state
- `useRef` for persisting layout preferences (when entering focus mode)
- `useMemo` for stable command definitions

### Three Layers

#### 1. INDEX (Left Panel)

The workspace navigator showing the document hierarchy.

**Features**:
- Tree structure with nested folders, spaces, books, documents, and collections
- Expansion/collapse of branches
- Selection of documents
- Quick links to favorite documents
- Contextual menu for document actions (open, rename, favorite, copy link, delete)
- Hierarchy guides (optional subtle lines)
- Compact vs. comfortable density mode

**UI Components**:
- `TreeRow` - Individual tree item renderer
- Tree navigation via keyboard and mouse

**Key State**:
- `selected` - Currently selected document ID
- `expanded` - Set of expanded tree branches
- `context` - Position and item for contextual menu

#### 2. OUTLINE (Right Panel)

The structural view of the currently open document.

**Features**:
- Heading hierarchy representation
- Navigation to document sections
- Heading depth visualization
- Active section highlighting
- Expand all button

**Key State**:
- `activeSection` - Currently viewed section ID

**Behavior**:
- Clicking an outline item scrolls the editor to that section
- Section highlights in the outline as the user scrolls in the editor

#### 3. EDITOR (Center)

The writing surface where content is displayed and edited.

**Current Implementation**:
- Reads hardcoded document content from `documentCopy` and editorial components
- Supports long-form writing with structured content
- Includes:
  - Headings (h2, h3, h4)
  - Paragraphs
  - Lists (unordered)
  - Callouts with icons and links to other documents
  - Tables with structured data
  - Smooth scrolling to outline sections

**Typography**:
- Primary typeface: Source Serif 4 (for editor body text)
- UI typeface: DM Sans (for interface elements)
- Responsive line length and height

## State Management

**Current Approach**: React hooks (`useState`, `useRef`, `useMemo`)

**Global UI State** (in App component):
- `selected` - Active document
- `expanded` - Expanded tree branches
- `indexOpen` / `outlineOpen` - Panel visibility
- `focus` - Focus mode (hides panels)
- `dark` - Dark/light theme
- `activeSection` - Current outline section
- `modal` - Active modal type
- `context` - Right-click context menu position
- `toast` - Toast notification message
- `compact` - Index density mode
- `guides` - Hierarchy guides visibility
- `saving` - Simulated saving indicator state; no disk persistence

**Future Considerations**:
As the application grows, consider migrating to a more structured state management approach (e.g., Context API with useReducer or a lightweight state library).

## Data Model

### Current (Hardcoded)

The application currently uses hardcoded data structures:

- `tree` - The workspace hierarchy (TreeItem[])
- `documentCopy` - Document metadata and descriptions
- `outline` - Document structure (outline items with depth)
- Editorial content in JSX

### TreeItem Type

```typescript
type TreeItem = {
  id: string;
  label: string;
  type: "space" | "folder" | "book" | "document" | "collection";
  children?: TreeItem[];
  favorite?: boolean;
};
```

### OutlineItem (Implicit)

```typescript
type OutlineItem = {
  id: string;
  label: string;
  depth: number;  // 0 = h2, 1 = h3, 2 = h4, etc.
};
```

## Styling System

**CSS Architecture**:
- Tailwind CSS v4 with `@tailwindcss/vite` plugin
- Global CSS variables for theming
- No Tailwind config file needed (v4 simplification)

**Color Palette** (CSS Variables):
- `--canvas` - Main workspace background
- `--paper` - Editor background
- `--panel` - Sidebar panels
- `--panel-deep` - Hover state for panels
- `--raised` - Elevated elements
- `--ink` - Primary text color
- `--muted` - Secondary text
- `--faint` - Tertiary text
- `--line` - Border colors
- `--accent` - Primary accent (green)
- `--danger` - Destructive actions

**Themes**:
- Light mode (default)
- Dark mode (toggled via `theme-dark` class)

**Layout**:
- `--index-width: 282px`
- `--outline-width: 250px`
- CSS Grid and Flexbox for layout

## UI Patterns

### Modals

Modal dialogs are rendered conditionally based on `modal` state:
- Search
- Create/Rename
- Command menu
- History
- Share
- Settings

All modals close with ESC key.

### Keyboard Shortcuts

- `⌘K` / `Ctrl+K` - Command menu
- `⌘P` / `Ctrl+P` - Search
- `Esc` - Close modals/context menu
- `⇧ ⌘F` - Focus mode (planned)

### Responsive Design

- `@media (max-width: 760px)` - Index auto-hides on small screens when opening documents
- Edge tabs appear to toggle hidden panels
- Three-panel layout adapts gracefully

## Important Limitations & Future Work

### Current Limitations

1. **No Persistence**: All data is hardcoded. No saving to disk or database.
2. **Session-only Editing**: A contentEditable surface exists, without durable document storage.
3. **Demo Search**: Filters hardcoded passages, not actual workspace files.
4. **Demo Links**: In-session navigation exists, without a persistent link system.
5. **Demo Documents**: Index selection changes the center document; content is hardcoded.
6. **No Autosave**: No background persistence.

### Near-Term Requirements

1. **Desktop/Editor Feasibility**: Evaluate proposed Tauri and CodeMirror with a 300,000+ word file
2. **Document Persistence**: Direct Markdown files, safe writes, recovery, and external-change handling
3. **Document Loading**: Read the user-selected existing folder, including OneDrive-managed folders
4. **Search Implementation**: Implement basic full-text search
5. **Internal Links**: Make links within documents navigate to related documents

## Performance Considerations

**Current State**:
- Small prototype scale (~1000 lines of JSX)
- Prototype performance is not evidence for the required 300,000+ word workload

**Future Concerns** (from Master Context):
- Documents can grow to tens of thousands or millions of words
- Must use sensible document loading strategies
- Avoid loading enormous amounts into the DOM simultaneously
- Consider virtual scrolling for very large outlines
- Implement efficient search indexing

## Security & Data Safety

**Current**: Demo content and session-only editing; this is not a safe persistence implementation for private writing.

**Future Requirements**:
- No cloud transmission without explicit user consent
- No analytics or telemetry
- No arbitrary remote code execution
- Local-first architecture
- User's writing is the highest priority asset

## Development Workflow

1. **Local Development**: `npm run dev` starts Vite dev server on port 8443 (or $PORT)
2. **Build**: `npm run build` creates optimized bundle
3. **Preview**: `npm run preview` serves built bundle
4. **Formatting**: `npm run format` runs oxfmt

## Next Architectural Decisions

See `DECISIONS.md` for major architectural choices made so far.
