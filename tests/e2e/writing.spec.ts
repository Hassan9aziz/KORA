/** Playwright runs the real React/CodeMirror interface in Edge.
 * The injected Tauri bridge simulates native file calls using in-memory records.
 * These tests establish UI behavior, not native filesystem safety; Rust tests
 * exercise the actual native file functions separately.
 */
import { test, expect } from "@playwright/test"
let pageErrors: string[] = []
test.beforeEach(async ({ page }) => {
  pageErrors = []
  page.on("pageerror", (error) => pageErrors.push(error.message))
  // Real UI/editor with a deterministic IPC boundary. Native filesystem is tested by cargo test.
  await page.addInitScript(() => {
    // Unicode escapes preserve real Urdu at runtime while keeping source English.
    // Repetition creates large fixtures locally; no model-generated prose is needed.
    const files: Record<string, string> = {
      "Welcome.md": "# Welcome\n\nStart writing here.\n\n## Ideas\nAn idea.",
      "Notes.md": "# Notes\nSecond file",
      "Extreme.md": "# Extreme\n" + "Writing words ".repeat(150001),
      "Large.md": "# Section\nhello \u0627\u0631\u062f\u0648 world\n".repeat(60001),
      "LongParagraphs.md": Array.from({ length: 250 }, (_, index) =>
        `## Chapter ${index + 1}\n\n${"Writing ideas \u0627\u0631\u062f\u0648 \u0627\u0644\u0641\u0627\u0638 words ".repeat(240)}\n\n`,
      ).join(""),
    }
    const history: Record<string, {
      id: string
      date: number
      kind: string
      text: string
    }[]> = {}
    let sequence = 0
    const win = window as any
    win.__files = files
    // Tests seed crash drafts through this reference before opening a document.
    win.__history = history
    win.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: () => {} }
    win.__TAURI_INTERNALS__ = {
      metadata: {
        currentWindow: { label: "main" },
        currentWebview: { label: "main" },
      },
      transformCallback: () => ++sequence,
      unregisterCallback: () => {},
      invoke: async (command: string, args: any = {}) => {
        if (command === "plugin:event|listen") return ++sequence
        if (command === "plugin:event|unlisten") return
        if (command === "recent_workspaces")
          return [{ name: "Test writing", key: "test" }]
        if (command === "choose_workspace" || command === "reopen_workspace")
          return { name: "Test writing", key: "test" }
        if (command === "list_directory")
          return Object.keys(files).map((path) => ({
            path,
            name: path,
            kind: "file",
          }))
        if (command === "read_document") {
          if (!(args.path in files)) throw "Missing file"
          return { text: files[args.path], version: files[args.path] }
        }
        if (command === "write_document") {
          if (files[args.path] !== args.expectedVersion)
            throw "CONFLICT: File changed outside Kora"
          ;(history[args.path] ??= []).push({
            id: String(++sequence),
            date: Date.now(),
            kind: "before-save",
            text: files[args.path],
          })
          files[args.path] = args.text
          return args.text
        }
        if (command === "save_draft") {
          const items = history[args.path] ?? []
          history[args.path] = [
            ...items.filter((item) => item.kind !== "draft"),
            {
              id: String(++sequence),
              date: Date.now(),
              kind: "draft",
              text: args.text,
            },
          ]
          return
        }
        if (command === "list_revisions")
          return (history[args.path] ?? []).map(({ text, ...item }) => item)
        if (command === "read_revision")
          return history[args.path].find((item) => item.id === args.id)!.text
        if (command === "create_document") {
          if (args.path in files) throw "Already exists"
          files[args.path] = ""
          return
        }
        if (command === "rename_document") {
          if (args.destination in files)
            throw "A file or folder already uses that name."
          if (files[args.path] !== args.expectedVersion)
            throw "CONFLICT: File changed before rename"
          files[args.destination] = files[args.path]
          delete files[args.path]
          history[args.destination] = history[args.path] ?? []
          return {
            text: files[args.destination],
            version: files[args.destination],
          }
        }
        if (command === "export_document_copy") {
          win.__exported = args.text
          return true
        }
        if (command === "forget_workspace") return
        throw new Error(`Unhandled IPC ${command}`)
      },
    }
  })
  await page.goto("/")
  await page.getByRole("button", { name: "Test writing \u2192" }).click()
})
test.afterEach(async ({ page }) => {
  // Vite's runtime overlay would obscure the app if an uncaught error occurred.
  await expect(page.locator("vite-error-overlay")).toHaveCount(0)
  expect(pageErrors).toEqual([])
})

test("editing, pins, command search, go-to-line, recovery and conflicts", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Welcome.md", exact: true }).click()
  const editor = page.getByRole("textbox", { name: "Markdown document" })
  await editor.click()
  await page.keyboard.press("Control+End")
  await page.keyboard.type(" A new sentence.")
  await page.keyboard.press("Control+s")
  await expect(
    page.getByText("Saved to local file", { exact: true }),
  ).toBeVisible()
  expect(
    await page.evaluate(() => (window as any).__files["Welcome.md"]),
  ).toContain("A new sentence.")
  await page
    .getByRole("button", { name: "Pin Welcome.md", exact: true })
    .click()
  await expect(
    page.getByRole("region", { name: "Pinned documents" }),
  ).toContainText("Welcome.md")
  await page.keyboard.press("Control+k")
  await page.getByRole("combobox", { name: "Find a command" }).fill("go line")
  await page.keyboard.press("Enter")
  await page.getByRole("spinbutton").fill("1")
  await page.getByRole("button", { name: "Go", exact: true }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await page.getByRole("button", { name: "Recovery", exact: true }).click()
  await page
    .getByRole("button", { name: /Before save/ })
    .first()
    .click()
  await expect(page.getByText("Copy preview", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Restore this copy" }).click()
  await expect(page.getByText("Manual save", { exact: true })).toBeVisible()
  await expect(editor).not.toContainText("A new sentence.")
  expect(
    await page.evaluate(() => (window as any).__files["Welcome.md"]),
  ).toContain("A new sentence.")
  await page.evaluate(() => {
    ;(window as any).__files["Welcome.md"] = "Outside edit"
  })
  await page.keyboard.press("Control+s")
  await expect(page.getByText(/CONFLICT: File changed outside/)).toBeVisible()
  await page.getByRole("button", { name: "Export copy", exact: true }).click()
  expect(await page.evaluate(() => (window as any).__exported)).toContain(
    "Start writing here.",
  )
  expect(await page.evaluate(() => (window as any).__files["Welcome.md"])).toBe(
    "Outside edit",
  )
})

test("workspace and pinned file restore across a page restart", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Welcome.md", exact: true }).click()
  await page
    .getByRole("button", { name: "Pin Welcome.md", exact: true })
    .click()
  await page.getByRole("button", { name: "Settings", exact: true }).click()
  await page.getByLabel("Reopen the last workspace on startup").check()
  await page.getByLabel("Check spelling while writing").check()
  await page.getByRole("button", { name: "Close dialog" }).click()
  await page.reload()
  await expect(
    page.getByRole("textbox", { name: "Markdown document" }),
  ).toContainText("Start writing here.")
  await expect(
    page.getByRole("region", { name: "Pinned documents" }),
  ).toContainText("Welcome.md")
  await expect(
    page.getByRole("textbox", { name: "Markdown document" }),
  ).toHaveAttribute("spellcheck", "true")
})
test("rename rejects collisions and preserves the pinned document", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Welcome.md", exact: true }).click()
  await page
    .getByRole("button", { name: "Pin Welcome.md", exact: true })
    .click()
  await page.keyboard.press("Control+k")
  await page.getByRole("combobox", { name: "Find a command" }).fill("rename")
  await page.keyboard.press("Enter")
  const path = page.getByLabel("New path within this workspace")
  await path.fill("Notes.md")
  await page.getByRole("button", { name: "Rename / move", exact: true }).click()
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "already uses",
  )
  await path.fill("Renamed.md")
  await page.getByRole("button", { name: "Rename / move", exact: true }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(
    page.getByRole("region", { name: "Pinned documents" }),
  ).toContainText("Renamed.md")
  expect(
    await page.evaluate(() => (window as any).__files["Welcome.md"]),
  ).toBeUndefined()
  expect(await page.evaluate(() => (window as any).__files["Notes.md"])).toBe(
    "# Notes\nSecond file",
  )
})

test("300,000-word document opens, edits, saves and filters its outline", async ({
  page,
}) => {
  const started = Date.now()
  await page.getByRole("button", { name: "Large.md", exact: true }).click()
  const editor = page.getByRole("textbox", { name: "Markdown document" })
  await expect(editor).toBeVisible()
  await editor.click()
  await page.keyboard.press("Control+Home")
  await page.keyboard.type("Edited ")
  await page.keyboard.press("Control+s")
  await expect(
    page.getByText("Saved to local file", { exact: true }),
  ).toBeVisible()
  expect(
    await page.evaluate(() =>
      (window as any).__files["Large.md"].startsWith("Edited "),
    ),
  ).toBe(true)
  await expect(page.getByText(/300,006 words/)).toBeVisible()
  await expect(page.locator(".kora-headings button").first()).toBeVisible()
  await page
    .getByRole("textbox", { name: "Filter headings" })
    .fill("missing heading")
  await expect(page.locator(".kora-headings button")).toHaveCount(0)
  console.log(
    `300,005-word UI fixture open/edit/save: ${Date.now() - started} ms (headless Edge, mocked IPC)`,
  )
  await page.screenshot({ path: "test-results/large-document.png" })
})

test("recovery review cannot be dismissed and loading leaves disk intact", async ({ page }) => {
  await page.evaluate(() => {
    (window as any).__history["Welcome.md"] = [{
      id: "crash-draft", date: Date.now(), kind: "draft", text: "# Recovered\nUnsaved writing",
    }]
  })
  await page.getByRole("button", { name: "Welcome.md", exact: true }).click()
  const prompt = page.getByRole("dialog", { name: "A recovery draft is available" })
  await expect(prompt).toBeVisible()
  await expect(prompt.getByRole("button", { name: "Close dialog" })).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(prompt).toBeVisible()
  await expect(page.locator(".cm-content")).toHaveAttribute("contenteditable", "false")
  await prompt.getByRole("button", { name: "Export draft copy" }).click()
  await expect.poll(() => page.evaluate(() => (window as any).__exported)).toBe("# Recovered\nUnsaved writing")
  await prompt.getByRole("button", { name: "Load draft for review" }).click()
  await expect(prompt).toHaveCount(0)
  await expect(page.getByText("Manual save", { exact: true })).toBeVisible()
  await expect(page.getByRole("textbox", { name: "Markdown document" })).toContainText("Unsaved writing")
  expect(await page.evaluate(() => (window as any).__files["Welcome.md"])).toContain("Start writing here.")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await expect.poll(() => page.evaluate(() => (window as any).__files["Welcome.md"])).toBe("# Recovered\nUnsaved writing")
})

test("long paragraphs support undo, find, preview and reopening", async ({ page }) => {
  const started = Date.now()
  await page.getByRole("button", { name: "LongParagraphs.md", exact: true }).click()
  const editor = page.getByRole("textbox", { name: "Markdown document" })
  await expect(editor).toBeVisible()
  await editor.click()
  await page.keyboard.press("Control+Home")
  await page.keyboard.type("Temporary ")
  await page.keyboard.press("Control+z")
  await page.keyboard.type("Retained ")
  await page.keyboard.press("Control+s")
  await expect(page.getByText("Saved to local file", { exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as any).__files["LongParagraphs.md"].startsWith("Retained ## Chapter 1"))).toBe(true)
  await page.getByRole("button", { name: "Find", exact: true }).click()
  // CodeMirror commits its query on keyup. Typing emits those events; fill alone does not.
  await page.locator(".cm-search input[name=search]").pressSequentially("Chapter 250")
  await page.keyboard.press("Enter")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Preview", exact: true }).click()
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Chapter 250", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Close dialog" }).click()
  await page.getByRole("button", { name: "Notes.md", exact: true }).click()
  await page.locator(".kora-tree").getByRole("button", { name: "LongParagraphs.md", exact: true }).first().click()
  await expect(editor).toBeVisible()
  expect(await page.evaluate(() => (window as any).__files["LongParagraphs.md"].includes("Temporary "))).toBe(false)
  console.log(`300,750-word long-paragraph fixture edit/undo/find/preview/reopen: ${Date.now() - started} ms (headless Edge, mocked IPC)`)
})

// A single huge line exercises the wrapping fallback rather than total file size.
test("extreme lines open unwrapped, preserve bytes and leave other documents wrapped", async ({ page }) => {
  await page.getByRole("button", { name: "Extreme.md", exact: true }).click()
  await expect(page.getByRole("button", { name: "Wrap anyway", exact: true })).toBeVisible()
  const editor = page.getByRole("textbox", { name: "Markdown document" })
  await expect(editor).not.toHaveClass(/cm-lineWrapping/)
  await editor.focus()
  await page.keyboard.press("Control+Home")
  await page.keyboard.type("Edited ")
  await page.keyboard.press("Control+s")
  await expect.poll(() => page.evaluate(() => (window as any).__files["Extreme.md"])).toBe(
    "Edited # Extreme\n" + "Writing words ".repeat(150001),
  )
  await page.getByRole("button", { name: "Wrap anyway", exact: true }).click()
  await expect(editor).toHaveClass(/cm-lineWrapping/)
  await page.getByRole("button", { name: "Pause wrapping", exact: true }).click()
  await expect(editor).not.toHaveClass(/cm-lineWrapping/)
  await page.getByRole("button", { name: "Notes.md", exact: true }).click()
  await expect(editor).toHaveClass(/cm-lineWrapping/)
  await expect(page.getByRole("button", { name: "Wrap anyway", exact: true })).toHaveCount(0)
})
