import { useEffect, useRef } from "react"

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

export interface EditorHandle {
  jump(line: number): void
  search(): void
}

interface Props {
  session: DocumentSession
  settings: Settings
  generation: number
  locked: boolean
  onReady(view: EditorView | null): void
}

export default function MarkdownEditor({
  session,
  settings,
  generation,
  locked,
  onReady,
}: Props) {
  const host = useRef<HTMLDivElement>(null)

  const view = useRef<EditorView | null>(null)

  const configuration = useRef(new Compartment())

  const callback = useRef(onReady)
  callback.current = onReady

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: session.text,
        extensions: [
          history(),
          drawSelection(),
          rectangularSelection(),
          bracketMatching(),
          foldGutter(),
          markdown(),

          syntaxHighlighting(defaultHighlightStyle),
          highlightSelectionMatches(),

          keymap.of([
            ...defaultKeymap,
            ...historyKeymap,
            ...searchKeymap,
            ...foldKeymap,
            indentWithTab,
            {
              key: "Mod-s",
              run: () => {
                void session.save()
                return true
              },
            },
          ]),

          EditorView.contentAttributes.of({
            "aria-label": "Markdown document",
          }),

          EditorView.updateListener.of((update) => {
            if (update.docChanged) session.edit(update.state.doc)
          }),

          configuration.current.of([]),
        ],
      }),
    })

    view.current = editor
    callback.current(editor)

    return () => {
      callback.current(null)
      editor.destroy()
      view.current = null
    }
  }, [session, generation])

  useEffect(() => {
    const fontFamily =
      settings.font === "serif"
        ? '"Source Serif 4", Georgia, serif'
        : settings.font === "mono"
          ? 'Consolas, "Courier New", monospace'
          : '"DM Sans", sans-serif'

    view.current?.dispatch({
      effects: configuration.current.reconfigure([
        ...(settings.wrap ? [EditorView.lineWrapping] : []),
        ...(settings.lineNumbers ? [lineNumbers()] : []),
        highlightActiveLine(),

        EditorState.readOnly.of(session.readOnly || locked),
        EditorView.editable.of(!session.readOnly && !locked),

        EditorView.contentAttributes.of({
          spellcheck: String(settings.spellcheck),
        }),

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
  }, [session, generation, settings, locked])

  return <div className="markdown-editor" ref={host} />
}
