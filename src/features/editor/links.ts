// Internal Wiki-Link support for Kora's CodeMirror 6 Markdown editor.
// Callers: MarkdownEditor.tsx
// Data flow: CodeMirror parses editor text -> MatchDecorator highlights [[Note]] patterns
// -> user Ctrl+Clicks a link -> callback resolves and opens target document in workspace.

import {
  MatchDecorator,
  ViewPlugin,
  Decoration,
  type DecorationSet,
  EditorView,
  type ViewUpdate,
} from "@codemirror/view"
import type { Extension } from "@codemirror/state"

// Matches standard wiki-links: [[Target]] or [[Target|Alias]].
// Captures:
// - group 1: target document reference (e.g., "Chapter 1" or "ideas/notes")
// - group 2: optional display alias after the pipe (e.g., "My Notes")
const WIKILINK_PATTERN = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g

// Extract the target document name from a link match.
export function parseWikilink(text: string): { target: string; alias?: string } | null {
  const match = /^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/.exec(text.trim())
  if (!match) return null
  return {
    target: match[1].trim(),
    alias: match[2]?.trim(),
  }
}

// A MatchDecorator scans visible CodeMirror ranges for regex matches and builds
// inline decoration marks. This runs entirely in the view layer without modifying text.
const wikilinkDecorator = new MatchDecorator({
  regexp: WIKILINK_PATTERN,
  decoration: (match) => {
    const target = match[1].trim()
    return Decoration.mark({
      class: "cm-wikilink",
      attributes: {
        "data-target": target,
        title: `Ctrl+Click to open "${target}"`,
      },
    })
  },
})

// Manage the lifetime of wikilink decorations across scrolling, typing and viewport changes.
export const wikilinkHighlightPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet

    constructor(view: EditorView) {
      this.decorations = wikilinkDecorator.createDeco(view)
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = wikilinkDecorator.updateDeco(update, this.decorations)
      }
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
  },
)

// Handle Ctrl+Click (or Cmd+Click on macOS) on a decorated wikilink.
// Requiring the modifier key preserves ordinary text-selection and cursor clicks.
export function wikilinkClickHandler(onNavigate: (target: string) => void): Extension {
  return EditorView.domEventHandlers({
    click(event) {
      if (!event.ctrlKey && !event.metaKey) {
        // Plain clicks are left to CodeMirror for standard cursor placement.
        return false
      }

      const targetEl = (event.target as HTMLElement | null)?.closest(".cm-wikilink")
      if (!targetEl) return false

      const target = targetEl.getAttribute("data-target")
      if (target) {
        event.preventDefault()
        event.stopPropagation()
        onNavigate(target)
        return true
      }

      return false
    },
  })
}
