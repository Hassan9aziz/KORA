// MarkdownEditor uses this field to avoid expensive wrapping of extreme lines.
// It inspects lengths without copying the document. Ordinary typing checks only
// changed lines; once detected, the safeguard stays on until this editor closes.
import { StateField, type Text } from "@codemirror/state"

export const LONG_LINE_LIMIT = 100_000

export function hasLongLine(doc: Text, from = 1, to = doc.lines): boolean {
  if (doc.length <= LONG_LINE_LIMIT) return false
  const lines = doc.iterLines(from, to + 1)
  while (!lines.next().done) {
    if (lines.value.length > LONG_LINE_LIMIT) return true
  }
  return false
}

export const longLineDetected = StateField.define<boolean>({
  create: state => hasLongLine(state.doc),
  update(detected, transaction) {
    if (detected || !transaction.docChanged) return detected
    // New coordinates include pasted text and lines joined by deleting a newline.
    transaction.changes.iterChangedRanges((_a, _b, from, to) => {
      if (!detected) detected = hasLongLine(
        transaction.newDoc,
        transaction.newDoc.lineAt(from).number,
        transaction.newDoc.lineAt(to).number,
      )
    })
    return detected
  },
})
