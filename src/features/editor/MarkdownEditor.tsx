// Connect a CodeMirror editor to React and DocumentSession.
// CodeMirror owns editor interaction; the session owns saving and document state.
// Settings use a reconfigurable compartment rather than recreating the editor.

import { useEffect, useMemo, useRef, useState } from "react"

import { Compartment, EditorState } from "@codemirror/state"

import {
  EditorView,
  keymap,
  lineNumbers,
  drawSelection,
  highlightActiveLine,
  rectangularSelection,
} from "@codemirror/view"

import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands"

import { markdown } from "@codemirror/lang-markdown"

import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  syntaxHighlighting,
  defaultHighlightStyle,
} from "@codemirror/language"

import { searchKeymap, highlightSelectionMatches } from "@codemirror/search"

import type DocumentSession from "../../core/document-session"

import type { Settings } from "../settings/settings"
import { hasLongLine, longLineDetected } from "./long-lines"
import { wikilinkHighlightPlugin, wikilinkClickHandler } from "./links"

// Describe the jump/search operations an editor handle may expose.
export interface EditorHandle {
  jump(line: number): void
  search(): void
}

// Props are inputs supplied by the parent. Generation changes when restored text
// requires a fresh editor; locked prevents editing during guarded operations.
interface Props {
  session: DocumentSession
  settings: Settings
  generation: number
  locked: boolean
  onReady(view: EditorView | null): void
  onOpenDocument?(target: string): void
}

export default function MarkdownEditor({
  session,
  settings,
  generation,
  locked,
  onReady,
  onOpenDocument,
}: Props) {
  // React attaches this ref to the div that will contain CodeMirror's DOM.
  const host = useRef<HTMLDivElement>(null)

  // Keep the editor instance across renders so other effects can update it.
  const view = useRef<EditorView | null>(null)

  // A Compartment is a replaceable group of CodeMirror extensions/settings.
  const configuration = useRef(new Compartment())

  // This exception is local to the open editor, never a saved preference or text edit.
  // Detect before mounting so the first layout cannot wrap a million-character line.
  const initiallyLong = useMemo(() => hasLongLine(session.text), [session, generation])
  const [detectedDuringEditing, setDetectedDuringEditing] = useState(false)
  const [wrapOverride, setWrapOverride] = useState<{
    session: DocumentSession; generation: number; enabled: boolean
  } | null>(null)
  // Associate consent to slower wrapping with this exact document generation.
  // A switch must not briefly wrap the next extreme document before effects reset.
  const wrapAnyway = wrapOverride?.session === session &&
    wrapOverride.generation === generation && wrapOverride.enabled
  const guarded = initiallyLong || detectedDuringEditing
  const wrap = settings.wrap && (!guarded || wrapAnyway)

  // Keep the latest parent callback without making callback identity recreate the editor.
  const callback = useRef(onReady)
  callback.current = onReady
  const openCallback = useRef(onOpenDocument)
  openCallback.current = onOpenDocument

  useEffect(() => {
    setDetectedDuringEditing(false)
    setWrapOverride(null)
    // Create the editor after React has attached the host element to the page.
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: session.text,
        // Extensions enable undo history, selection, Markdown parsing, folding and highlighting.
        extensions: [
          longLineDetected,
          wikilinkHighlightPlugin,
          wikilinkClickHandler((target) => openCallback.current?.(target)),
          history(),
          drawSelection(),
          rectangularSelection(),
          bracketMatching(),
          foldGutter(),
          markdown(),

          syntaxHighlighting(defaultHighlightStyle),
          highlightSelectionMatches(),

          // Combine standard shortcuts with the document save command.
          keymap.of([
            ...defaultKeymap,
            ...historyKeymap,
            ...searchKeymap,
            ...foldKeymap,
            indentWithTab,
            {
              key: "Mod-s",
              run: () => {
                // Start saving asynchronously; the session publishes progress/errors to observers.
                // Returning true tells CodeMirror this shortcut has been handled.
                void session.save()
                return true
              },
            },
          ]),

          EditorView.contentAttributes.of({
            "aria-label": "Markdown document",
          }),

          // Forward text changes to the session; cursor-only updates do not count as edits.
          EditorView.updateListener.of((update) => {
            if (update.docChanged) session.edit(update.state.doc)
            if (update.state.field(longLineDetected)) setDetectedDuringEditing(true)
          }),

          // Reserve a settings slot that the second effect fills without replacing the document.
          configuration.current.of([]),
        ],
      }),
    })

    view.current = editor
    callback.current(editor)

    return () => {
      callback.current(null)
      // Release editor listeners and DOM resources before replacing or unmounting it.
      editor.destroy()
      view.current = null
    }
  // A new session or restored generation requires rebuilding the editor.
  }, [session, generation])

  useEffect(() => {
    // Translate the saved font preference into an available CSS font stack.
    const fontFamily =
      settings.font === "serif"
        ? '"Source Serif 4", Georgia, serif'
        : settings.font === "mono"
          ? 'Consolas, "Courier New", monospace'
          : '"DM Sans", sans-serif'

    // Dispatch a configuration transaction to the existing editor, preserving its text/history.
    view.current?.dispatch({
      effects: configuration.current.reconfigure([
        ...(wrap ? [EditorView.lineWrapping] : []),
        ...(settings.lineNumbers ? [lineNumbers()] : []),
        highlightActiveLine(),

        // Set both editor-state and DOM editability controls while the document is guarded.
        EditorState.readOnly.of(session.readOnly || locked),
        EditorView.editable.of(!session.readOnly && !locked),

        EditorView.contentAttributes.of({
          spellcheck: String(settings.spellcheck),
        }),

        // Apply appearance settings to CodeMirror's own elements, including scroll and selection styling.
        EditorView.theme(
          {
            "&": {
              height: "100%",
              color: "var(--ink)",
              backgroundColor: "var(--paper)",
            },
            ".cm-scroller": {
              overflow: "auto",
              fontFamily,
              fontSize: `${settings.fontSize}px`,
              lineHeight: String(settings.lineHeight),
            },
            ".cm-content": {
              padding: "28px 32px 120px",
              minHeight: "100%",
              maxWidth: `${settings.width}px`,
              margin: "0 auto",
              caretColor: "var(--accent)",
            },
            ".cm-line": { padding: "0" },
            ".cm-gutters": {
              backgroundColor: "var(--paper)",
              color: "var(--muted)",
              border: "none",
            },
            ".cm-activeLine, .cm-activeLineGutter": {
              backgroundColor: "var(--accent-soft)",
            },
            "&.cm-focused": { outline: "none" },
            ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
              backgroundColor: "var(--accent-soft) !important",
            },
            ".cm-panels": {
              backgroundColor: "var(--panel)",
              color: "var(--ink)",
            },
            ".cm-search input": { background: "var(--paper)" },
          },
          { dark: settings.theme === "dark" },
        ),
      ]),
    })
  }, [session, generation, settings, locked, wrap])

  return <>
    {guarded && settings.wrap && <div className="long-line-notice" role="status">
      {wrapAnyway
        ? "Wrapping very long lines may slow this document down."
        : "Wrapping is paused for this document because it contains an exceptionally long line. Scroll sideways to read it. Your text is unchanged."}
      <button onClick={() => setWrapOverride({ session, generation, enabled: !wrapAnyway })}>
        {wrapAnyway ? "Pause wrapping" : "Wrap anyway"}
      </button>
    </div>}
    <div className="markdown-editor" ref={host} />
  </>
}
