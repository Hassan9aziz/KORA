// Tests for internal Wiki-Link parsing and target extraction.
// Verifies that standard [[Note]] and piped [[Target|Alias]] patterns parse correctly
// without accepting non-link bracketed text.

import test from "node:test"
import assert from "node:assert/strict"
import { parseWikilink } from "../src/features/editor/links"

test("parseWikilink extracts document targets without alias", () => {
  const parsed = parseWikilink("[[My Document]]")
  assert.deepEqual(parsed, { target: "My Document", alias: undefined })
})

test("parseWikilink extracts target and alias when separated by a pipe", () => {
  const parsed = parseWikilink("[[Folder/Notes|Custom Title]]")
  assert.deepEqual(parsed, { target: "Folder/Notes", alias: "Custom Title" })
})

test("parseWikilink trims whitespace around targets and aliases", () => {
  const parsed = parseWikilink("[[  Chapter 1  |  Overview  ]]")
  assert.deepEqual(parsed, { target: "Chapter 1", alias: "Overview" })
})

test("parseWikilink rejects standard markdown or single brackets", () => {
  assert.equal(parseWikilink("[Single Bracket]"), null)
  assert.equal(parseWikilink("[Link](https://example.com)"), null)
  assert.equal(parseWikilink("Plain writing without links"), null)
})
