/** Unit tests for DocumentSession, which coordinates editor changes and saving.
 * A small adapter simulates disk versions, failures and delayed writes so each
 * test can assert which text survives without touching the owner's documents.
 */
import test from "node:test"
import assert from "node:assert/strict"
import { Text } from "@codemirror/state"
import DocumentSession from "../src/core/document-session"
import type { WorkspaceAdapter } from "../src/core/workspace"

function fixture(text = "original") {
  let disk = text
  let version = "0"
  const drafts: string[] = []
  const adapter: WorkspaceAdapter = {
    mode: "browser",
    choose: async () => null,
    list: async () => [],
    create: async () => {},
    mkdir: async () => {},
    read: async () => ({ text: disk, version }),
    write: async (_path, value, expected) => {
      if (expected !== version) throw new Error("CONFLICT: outside edit")
      disk = value
      version = String(Number(version) + 1)
      return version
    },
    draft: async (_path, value) => {
      drafts.push(value)
    },
    revisions: async () => [],
    revision: async () => "",
  }
  const session = new DocumentSession(adapter, "a.md", { text, version })
  session.configure(false)
  return {
    adapter,
    session,
    drafts,
    disk: () => disk,
    external: (value: string) => {
      disk = value
      version = "outside"
    },
  }
}
test("UTF-8, BOM, whitespace and line endings round-trip", async () => {
  for (const newline of ["\n", "\r\n", "\r"]) {
    const f = fixture(`\uFEFF# \u0627\u0631\u062f\u0648${newline}Hello  ${newline}`)
    f.session.edit(Text.of(["# \u0627\u0631\u062f\u0648", "Revised  ", ""]))
    assert.equal(await f.session.flush(), true)
    assert.equal(f.disk(), `\uFEFF# \u0627\u0631\u062f\u0648${newline}Revised  ${newline}`)
    f.session.dispose()
  }
})
test("edits during save stay dirty and flush writes the newest text", async () => {
  const f = fixture()
  let release: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const write = f.adapter.write
  let count = 0
  f.adapter.write = async (...args) => {
    if (++count === 1) await gate
    return write(...args)
  }
  f.session.edit(Text.of(["first"]))
  const saving = f.session.save()
  f.session.edit(Text.of(["newest"]))
  release()
  await saving
  assert.equal(f.session.getSnapshot().dirty, true)
  assert.equal(await f.session.flush(), true)
  assert.equal(f.disk(), "newest")
  assert.equal(count, 2)
  f.session.dispose()
})
test("conflicts retain edits and prevent navigation flush", async () => {
  const f = fixture()
  f.session.edit(Text.of(["mine"]))
  f.external("theirs")
  assert.equal(await f.session.flush(), false)
  assert.equal(f.session.getSnapshot().status, "conflict")
  assert.equal(f.session.serialize(), "mine")
  assert.equal(f.disk(), "theirs")
  assert.deepEqual(f.drafts, ["mine"])
  f.session.dispose()
})
test("recovery failure prevents writing and explicit retry succeeds", async () => {
  const f = fixture()
  const draft = f.adapter.draft
  f.adapter.draft = async () => {
    throw new Error("quota")
  }
  f.session.edit(Text.of(["mine"]))
  assert.equal(await f.session.save(), false)
  assert.equal(f.disk(), "original")
  f.adapter.draft = draft
  assert.equal(await f.session.flush(), true)
  assert.equal(f.disk(), "mine")
  f.session.dispose()
})
test("mixed endings remain read-only without conversion", async () => {
  const source = "a\r\nb\nc"
  const f = fixture(source)
  f.session.edit(Text.of(["replacement"]))
  assert.equal(await f.session.save(), true)
  assert.equal(f.session.serialize(), source)
  assert.equal(f.disk(), source)
  assert.equal(f.drafts.length, 0)
  f.session.dispose()
})
test("external inspection cannot publish a stale conflict after a save", async () => {
  const f = fixture()
  let release: (value: { text: string; version: string }) => void
  f.adapter.read = () =>
    new Promise((resolve) => {
      release = resolve
    })
  const inspection = f.session.inspectExternal()
  f.session.edit(Text.of(["new"]))
  await f.session.save()
  release({ text: "old", version: "other" })
  await inspection
  assert.equal(f.session.getSnapshot().status, "saved")
  f.session.dispose()
})
test("restore does not write disk until explicitly saved", async () => {
  const f = fixture()
  f.session.restore("restored")
  assert.equal(f.disk(), "original")
  assert.equal(f.session.getSnapshot().dirty, true)
  assert.equal(f.session.getSnapshot().generation, 1)
  await f.session.flush()
  assert.equal(f.disk(), "restored")
  f.session.dispose()
})

// A differing crash draft must be reviewed before any edit/save can replace it.
test("pending recovery blocks edits and flush until reviewed", async () => {
  const f = fixture()
  f.adapter.revisions = async () => [{ id: "draft", date: 1, kind: "draft" }]
  f.adapter.revision = async () => "recovered writing"
  const session = await DocumentSession.open(f.adapter, "a.md")
  session.edit(Text.of(["must not replace recovery"]))
  assert.equal(session.serialize(), "original")
  assert.equal(await session.flush(), false)
  assert.equal(await session.save(), false)
  session.resolveRecovery(true)
  assert.equal(session.serialize(), "recovered writing")
  assert.equal(f.disk(), "original")
  assert.equal(await session.save(), true)
  assert.equal(f.disk(), "recovered writing")
  session.dispose()
  f.session.dispose()
})

// Reject conversion while retaining the original draft bytes for export.
test("mixed-ending recovery stays guarded and available for export", async () => {
  const f = fixture()
  const draft = "first\r\nsecond\nthird"
  f.adapter.revisions = async () => [{ id: "draft", date: 1, kind: "draft" }]
  f.adapter.revision = async () => draft
  const session = await DocumentSession.open(f.adapter, "a.md")
  assert.throws(() => session.resolveRecovery(true), /mixed line endings/)
  assert.equal(session.getSnapshot().recoveryPending, true)
  assert.equal(session.recoveryDraft?.text, draft)
  assert.equal(f.disk(), "original")
  session.resolveRecovery(false)
  assert.equal(await session.flush(), true)
  assert.throws(() => session.restore(draft), /mixed line endings/)
  assert.equal(session.serialize(), "original")
  session.dispose()
  f.session.dispose()
})
