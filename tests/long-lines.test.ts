// Verify the editor safeguard on open, paste and newline deletion without DOM work.
// The field must not flatten normal documents or change their stored text.
import { test } from "node:test"
import assert from "node:assert/strict"
import { EditorState } from "@codemirror/state"
import { LONG_LINE_LIMIT, longLineDetected } from "../src/features/editor/long-lines"

test("long-line safeguard distinguishes total size from individual line length", () => {
  for (const doc of ["x".repeat(LONG_LINE_LIMIT), "short line\n".repeat(30000)]) {
    const state = EditorState.create({ doc, extensions: [longLineDetected] })
    assert.equal(state.field(longLineDetected), false)
    assert.equal(state.doc.toString(), doc)
  }
  const state = EditorState.create({ doc: "x".repeat(LONG_LINE_LIMIT + 1), extensions: [longLineDetected] })
  assert.equal(state.field(longLineDetected), true)
})

test("joining lines or pasting activates the safeguard and undo does not oscillate it", () => {
  const half = "x".repeat(60000)
  let state = EditorState.create({ doc: `${half}\n${half}`, extensions: [longLineDetected] })
  assert.equal(state.field(longLineDetected), false)
  state = state.update({ changes: { from: half.length, to: half.length + 1 } }).state
  assert.equal(state.field(longLineDetected), true)
  state = state.update({ changes: { from: half.length, insert: "\n" } }).state
  assert.equal(state.field(longLineDetected), true)
  const empty = EditorState.create({ extensions: [longLineDetected] })
  assert.equal(empty.update({ changes: { from: 0, insert: half + half } }).state.field(longLineDetected), true)
})
