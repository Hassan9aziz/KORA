import test from "node:test"
import assert from "node:assert/strict"
import { analyzeDocument } from "../src/features/outline/analyze"
test("outline ignores frontmatter, fences and indented code", () => {
  const result = analyzeDocument(
    "---\ntitle: draft\n---\n# Visible\n```md\n# Hidden\n```\n    # Code\n\nSecond\n------\n## C#\n### Trim ###\n",
  )
  assert.deepEqual(
    result.headings.map(({ title, depth }) => ({ title, depth })),
    [
      { title: "Visible", depth: 1 },
      { title: "Second", depth: 2 },
      { title: "C#", depth: 2 },
      { title: "Trim", depth: 3 },
    ],
  )
})
test("outline handles empty headings and does not reuse a heading as setext", () => {
  assert.deepEqual(
    analyzeDocument("#\n---\n## Title\n---\n").headings.map(
      (item) => item.title,
    ),
    ["(Untitled heading)", "Title"],
  )
})
test("large document analysis is bounded and counts mixed scripts", () => {
  const text = "# Section\nhello اردو world\n".repeat(100001)
  const start = performance.now()
  const result = analyzeDocument(text)
  assert.equal(result.words, 500005)
  assert.equal(result.headings.length, 5000)
  assert.equal(result.truncated, true)
  console.log(
    `Analysis fixture: ${text.length} characters, 500005 words, ${(performance.now() - start).toFixed(1)} ms`,
  )
})
