import test from "node:test"
import assert from "node:assert/strict"
import {
  lastLocation,
  recentLocations,
  rememberLocation,
  togglePinned,
} from "../src/features/workspace/recent"
test("recent files retain pinned entries, positions, and workspace isolation", () => {
  const values = new Map<string, string>()
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  })
  rememberLocation("one", "pin.md", 12)
  togglePinned("one", "pin.md")
  for (let i = 0; i < 30; i++) rememberLocation("one", `${i}.md`, i + 1)
  assert.equal(recentLocations("one").length, 21)
  assert.equal(
    recentLocations("one").find((item) => item.path === "pin.md")?.pinned,
    true,
  )
  assert.equal(lastLocation("one")?.line, 30)
  assert.deepEqual(recentLocations("two"), [])
  rememberLocation("one", "../bad.md", 1)
  assert.equal(lastLocation("one")?.path, "29.md")
})
