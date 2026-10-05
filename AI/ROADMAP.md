# Kora Development Roadmap

This roadmap distinguishes between immediate priorities, near-term work, future capabilities, and out-of-scope items.

Based on the Master Context (Section 42: CURRENT PRIORITY ORDER), this roadmap organizes work into phases.

---

## NOW (Current Phase - October 2026)

### Core UI & Interaction
- [x] Three-panel layout (Index, Editor, Outline)
- [x] Panel toggle and focus mode
- [x] Index tree navigation
- [x] Outline section navigation
- [x] Keyboard shortcuts (⌘K, ⌘P, ESC)
- [x] Modal system (search, create, settings, etc.)
- [x] Theme switching (light/dark)
- [ ] **Component extraction** - Break App.tsx into smaller files for maintainability

### Documentation
- [x] ARCHITECTURE.md - System design and component overview
- [x] DECISIONS.md - Major architectural decisions
- [x] CURRENT_STATE.md - What actually works today
- [x] ROADMAP.md - This file
- [ ] CHANGELOG.md - Version history and changes

### Environment & Setup
- [ ] Verify Vite dev server runs locally
- [ ] Confirm hot reload works
- [ ] Test build process
- [ ] Document local development workflow

---

## NEXT (Immediate Phase - October/November 2026)

### Phase 1: Local Persistence (HIGH PRIORITY)

**Goal**: Make the application retain data across page refreshes.

#### Tasks:
1. **Document Storage**
   - [ ] Implement localStorage-based persistence
   - [ ] Create storage interface/abstraction
   - [ ] Save Index tree structure
   - [ ] Save document metadata
   - [ ] Load on app startup

2. **Document Content Storage**
   - [ ] Decide on content format (JSON? Markdown? HTML?)
   - [ ] Store current document's content
   - [ ] Restore content on document selection
   - [ ] Test with sample documents

3. **State Persistence**
   - [ ] Persist selected document
   - [ ] Persist panel visibility
   - [ ] Persist theme preference
   - [ ] Persist expanded tree branches

4. **Testing**
   - [ ] Verify data persists after refresh
   - [ ] Test with empty storage
   - [ ] Test with large documents (~10k words)
   - [ ] Test upgrade scenarios

**Success Criteria**:
- Application remembers selected document after refresh
- Panel state is preserved
- Content doesn't disappear
- App starts quickly with persistence layer

---

### Phase 2: Real Document Editing (HIGH PRIORITY)

**Goal**: Enable actual writing in the editor.

#### Tasks:
1. **Editor Implementation**
   - [ ] Choose editor approach (contentEditable vs. library)
   - [ ] Implement basic text input
   - [ ] Support heading levels (h2, h3, h4)
   - [ ] Support paragraph formatting
   - [ ] Support lists (unordered initially)

2. **Editor State Management**
   - [ ] Wire editor state to React state
   - [ ] Update document on every change
   - [ ] Implement debounced autosave
   - [ ] Show "Unsaved changes" indicator

3. **Selection Formatting** (Phase 2.2)
   - [ ] Bold (⌘B / Ctrl+B)
   - [ ] Italic (⌘I / Ctrl+I)
   - [ ] Link insertion (⌘K in editor)
   - [ ] Formatting toolbar

4. **Testing**
   - [ ] Type text and verify it saves
   - [ ] Create new document and edit
   - [ ] Test autosave timing
   - [ ] Test large document editing

**Success Criteria**:
- Users can write in the editor
- Text persists to storage
- Formatting is maintained
- No performance issues with moderate-sized documents

---

### Phase 3: Search Implementation (MEDIUM PRIORITY)

**Goal**: Enable users to find documents and content.

#### Tasks:
1. **Basic Search**
   - [ ] Search document titles
   - [ ] Search document content
   - [ ] Display matching documents
   - [ ] Show result preview/excerpt

2. **Search UI**
   - [ ] Convert search modal from placeholder to functional
   - [ ] Display search results with titles and excerpts
   - [ ] Navigate to results
   - [ ] Show "no results" state

3. **Search Performance**
   - [ ] Implement efficient search for current scale (~20 docs)
   - [ ] Plan indexing strategy for future growth
   - [ ] Test with large content

4. **Testing**
   - [ ] Search finds matching documents
   - [ ] Search finds matching content within documents
   - [ ] Clicking result opens document
   - [ ] Empty search state handled

**Success Criteria**:
- Users can search workspace by title and content
- Search results are accurate
- Search is fast enough for responsive feel
- Works with current document scale

---

### Phase 4: Multiple Documents (MEDIUM PRIORITY)

**Goal**: Support real multi-document workflows.

#### Tasks:
1. **Document Management**
   - [ ] Create new documents
   - [ ] Rename documents (persist the change)
   - [ ] Delete documents (soft delete?)
   - [ ] Move documents between folders

2. **Document Switching**
   - [ ] Ensure editor content updates on selection
   - [ ] Outline updates with selected document's structure
   - [ ] Recent documents list works
   - [ ] Test switching between many documents

3. **Index Operations**
   - [ ] Create new folders
   - [ ] Rename folders
   - [ ] Reorganize tree (drag-and-drop or cut-paste)
   - [ ] Persist organizational changes

4. **Testing**
   - [ ] Create and edit 5+ documents
   - [ ] Switch between documents without data loss
   - [ ] Organize documents into folders
   - [ ] Verify organization persists

**Success Criteria**:
- Full multi-document workflow works
- Organizing documents is intuitive
- No data loss on operations
- Fast switching between documents

---

## LATER (Future Phases - Planning)

### Phase 5: Advanced Editor (Q4 2026 - Q1 2027)

**Goal**: Support rich content structures beyond basic text and headings.

#### Features:
- [ ] Quotations (styled block quotes)
- [ ] Tables (structured data)
- [ ] Callouts (info boxes)
- [ ] Code blocks
- [ ] Embedded content (images, videos)
- [ ] Links with previews
- [ ] Table of contents generation
- [ ] Footnotes/sidenotes

**Constraints**:
- Must remain focused on writing experience
- Avoid feature bloat
- Keep UI calm and focused

---

### Phase 6: Internal Links & Knowledge Graph (Q4 2026 - Q1 2027)

**Goal**: Connect documents through internal references.

#### Features:
- [ ] Stable document IDs (not dependent on filenames)
- [ ] Create links to other documents
- [ ] Backlinks (show documents that reference this one)
- [ ] Link previews (hover to see excerpt)
- [ ] Broken link detection
- [ ] Rename documents safely (links still work)
- [ ] Bidirectional link visualization (future)

**Considerations**:
- Link format (e.g., `[[Document Name]]` or `{ref:doc-id}`)
- How to handle ambiguous references
- Performance of backlink queries
- Export handling for links

---

### Phase 7: Import/Export & Portability (Q1 2027)

**Goal**: Ensure user data can move in and out of Kora.

#### Features:
- [ ] Export single document as Markdown
- [ ] Export entire workspace as zip
- [ ] Export as PDF
- [ ] Import Markdown documents
- [ ] Import from other note-taking apps
- [ ] Preserve links and structure on import/export

**Principles**:
- Markdown should be the interchange format
- Exported documents should be readable/editable outside Kora
- Re-imported documents should work correctly

---

### Phase 8: Version History & Backup (Q1-Q2 2027)

**Goal**: Protect user writing and enable recovery.

#### Features:
- [ ] Automatic local backups
- [ ] Version history (snapshots of document over time)
- [ ] Restore to previous version
- [ ] Compare versions
- [ ] Backup export
- [ ] Recovery from accidental deletion

**Strategy**:
1. Implement basic snapshots first (on-save or periodic)
2. Add ability to restore snapshots
3. Add diff/compare view
4. Add backup export
5. Add recovery tools

---

### Phase 9: Outline Enhancements (Q1 2027)

**Goal**: Improve document structure management.

#### Features:
- [ ] Outline generated from document headings (real-time)
- [ ] Drag-to-reorder outline items (reorders document)
- [ ] Promote/demote heading levels from outline
- [ ] Create new heading from outline
- [ ] Hide outline items (folding)
- [ ] Outline-based navigation for very long documents

**Constraints**:
- Real-time outline sync with document changes
- Performance with thousands of headings
- Preserve document content integrity on structural changes

---

### Phase 10: Advanced Search (Q2 2027)

**Goal**: Make search powerful and intelligent.

#### Features:
- [ ] Full-text indexing (for performance)
- [ ] Search by document type
- [ ] Search by date created/modified
- [ ] Search by tags/labels (if added)
- [ ] Saved searches
- [ ] Search history
- [ ] Faceted search

**Considerations**:
- Search index update strategy
- Performance with very large libraries (10k+ docs)
- Mobile search support

---

## EXPERIMENTAL

These are conceptual possibilities. Do NOT implement without explicit approval.

### AI-Assisted Features (Optional)

**Possible features** (if local AI becomes feasible):
- Document classification
- Automatic tagging
- Summarization
- Writing suggestions
- Semantic search

**Constraints**:
- Must remain optional
- Must work offline
- Must not require subscriptions
- User's writing should never be sent anywhere

---

### Collaboration (Optional, Lower Priority)

**Possible features** (if needed):
- Shared documents
- Collaborative editing
- Comments/annotations
- Permissions system
- Contributor tracking

**Constraints**:
- Must preserve single-user primary experience
- Should not become a social network
- Complex synchronization challenges
- Defer until core product is mature

---

### Synchronization (Optional, Much Later)

**Possible approach**:
- Local-first storage (completed first)
- Optional sync to cloud (if user chooses)
- Conflict resolution
- Offline-first operation

**Constraints**:
- Only after local persistence is solid
- Must preserve local ownership
- Encryption mandatory for any cloud storage

---

## OUT OF SCOPE

These will **not** be implemented as part of Kora:

- Social networking features (followers, likes, feeds, sharing)
- Project management tools (burndown charts, Gantt charts, project templates)
- Team dashboards
- Engagement metrics or notifications designed to be addictive
- Real-time collaboration on public documents
- Mandatory accounts or authentication
- Analytics or telemetry
- Ads or monetization within the product
- Generic-SaaS aesthetic (excessive cards, gradients, gamification)

---

## Dependency & Sequencing Notes

**Critical Path**:
1. Persistence (blocks everything else real)
2. Document editing (enables writers)
3. Multiple documents (enables real workflows)
4. Search (enables finding things)

**Can happen in parallel**:
- Editor enhancements and advanced features
- Outline improvements
- Import/export

**Must wait for predecessors**:
- Version history needs persistence
- Internal links need stable IDs and multi-document support
- Collaboration needs solid single-user experience first

---

## Success Metrics

### Phase Completion Checklist

After each phase, verify:

1. **Functionality**: All promised features work
2. **Performance**: No regression from previous phase
3. **Data Integrity**: No data loss under normal use
4. **Backward Compatibility**: Existing documents/settings preserved
5. **Documentation**: Updated CURRENT_STATE.md and CHANGELOG.md
6. **User Testing**: If applicable, tested with real use case

### Application Health Checks

Ongoing, every phase:

- [ ] Application starts without errors
- [ ] Can create documents
- [ ] Can edit documents
- [ ] Can navigate documents
- [ ] Data persists after refresh
- [ ] No console errors in normal use
- [ ] Keyboard shortcuts work
- [ ] Theme toggle works
- [ ] Responsive layout works

---

## Timeline Estimate

Based on incremental development with one developer:

- **NOW**: Documentation & setup (~1 week) ✓
- **NEXT**: Phases 1-4 (~8-12 weeks, likely Oct-Dec 2026)
- **LATER**: Phases 5-10 (~12-20 weeks, Q4 2026-Q2 2027)
- **EXPERIMENTAL**: If needed (~ongoing, estimated Q2 2027+)

**Realistic Goals for 2026**:
- Stable persistence
- Real document editing
- Multi-document workflows
- Basic search
- Growing user library (50+ documents feasible)

---

## Checkpoints & Review

Review roadmap:
- **Monthly**: Adjust based on progress and new learnings
- **Quarterly**: Major strategic review
- **After each phase**: Document lessons learned, update future estimates

Keep roadmap realistic and responsive to actual development experience.
