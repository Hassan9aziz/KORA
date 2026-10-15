// DocumentSession owns one open document, its unsaved edits and ordered writes.
// The editor supplies CodeMirror Text values; a WorkspaceAdapter performs storage.
// React observes snapshots through subscribe/getSnapshot rather than owning file I/O.

import { Text } from "@codemirror/state"
import { decodeDocument, type TextFormat } from "./text-format"

import {
  errorMessage,
  type FileSnapshot,
  type WorkspaceAdapter,
} from "./workspace"

// Dirty means the in-memory text has edits not yet confirmed on disk.
// Conflict means the disk file changed independently, so automatic overwrite is blocked.
export type SaveStatus = "saved" | "dirty" | "saving" | "error" | "conflict" | "read-only"

export interface SessionState {
  path: string
  status: SaveStatus
  error: string
  revision: number
  generation: number
  dirty: boolean
  lines: number
  recoveryPending: boolean
}

/** Owns one file's edits and write order. Independent of React and desktop APIs. */

export default class DocumentSession {
  private listeners = new Set<() => void>()

  // CodeMirror Text is a persistent text structure: edits can share unchanged pieces.
  // Keeping it here avoids rebuilding one large string on every keystroke.
  private document: Text

  readonly format: TextFormat

  private original: string

  // The adapter's version identifies the disk contents this session last accepted.
  // Passing it back on writes lets the adapter detect an external edit.
  private diskVersion: string

  // Revision counts local edits. It is different from the adapter's disk version.
  private savedRevision = 0

  private timer: ReturnType<typeof setTimeout> | undefined

  // A Promise represents a save that has started but may not have finished.
  // Keeping that operation here prevents this session from starting overlapping saves.
  private pending: Promise<boolean> | null = null

  private draftToReview: { text: string; date: number } | null = null

  // Draft writes have their own queue so an older draft cannot finish after a newer one.
  private draftPending: Promise<unknown> = Promise.resolve()

  private inspecting = false

  private autoSave = true

  private disposed = false

  private state: SessionState

  /** Read recovery before allowing edits to replace the latest crash draft. */
  static async open(adapter: WorkspaceAdapter, path: string): Promise<DocumentSession> {
    const snapshot = await adapter.read(path)
    const session = new DocumentSession(adapter, path, snapshot)
    // Check the newest crash draft before allowing normal editing to replace it.
    const latest = (await adapter.revisions(path)).filter(item => item.kind === "draft").sort((a, b) => b.date - a.date)[0]
    if (latest) {
      const text = await adapter.revision(path, latest.id)
      if (text !== snapshot.text) {
        session.draftToReview = { text, date: latest.date }
        session.state = { ...session.state, recoveryPending: true }
      }
    }
    return session
  }

  constructor(
    readonly adapter: WorkspaceAdapter,
    readonly path: string,
    snapshot: FileSnapshot,
  ) {
    // Separate content from its original byte-order mark and newline convention.
    // The editor normalizes its internal text; serialize restores the stored convention.
    const { body, format } = decodeDocument(snapshot.text)

    this.format = format

    this.original = snapshot.text

    this.document = Text.of(body.split(/\r\n|\r|\n/))

    this.diskVersion = snapshot.version

    this.state = {
      path,
      status: format.mixed ? "read-only" : "saved",
      error: format.mixed
        ? "Mixed line endings: opened read-only to preserve the file exactly. Normalize a copy in your previous editor if you want to edit it here."
        : "",
      revision: 0,
      generation: 0,
      dirty: false,
      lines: this.document.lines,
      recoveryPending: false,
    }
  }

  // Register a UI callback and return an unsubscribe function for cleanup.
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = () => this.state

  get text() {
    return this.document
  }

  get version() {
    return this.diskVersion
  }

  get readOnly() {
    return this.format.mixed
  }

  get recoveryDraft() {
    return this.draftToReview
  }

  // Convert the editor model back to file text only when needed for persistence.
  // Mixed-newline files keep their original text and remain read-only.
  serialize() {
    return this.readOnly
      ? this.original
      : `${this.format.bom ? "\uFEFF" : ""}${this.document.toString().replace(/\n/g, this.format.newline)}`
  }
  // Create a new snapshot object so observers can detect a state change.
  private publish(patch: Partial<SessionState>) {
    this.state = { ...this.state, ...patch }

    if (!this.disposed) this.listeners.forEach((listener) => listener())
  }

  configure(autoSave: boolean) {
    this.autoSave = autoSave
    this.schedule()
  }

  // Block edits until recovery is resolved; keep conflict/error status visible.
  // Each accepted edit advances the local revision and schedules persistence.
  edit(text: Text) {
    if (this.readOnly || this.disposed || this.state.recoveryPending) return;
    this.document = text;
    const blocked = this.state.status === "conflict" || this.state.status === "error";
    this.publish({ revision: this.state.revision + 1, dirty: true, lines: text.lines, ...(!blocked ? { status: "dirty" as const, error: "" } : {}) });
    this.schedule();
  }

  // Debounce persistence: restart the timer after typing instead of saving each key.
  // After 1.8 seconds, save normally or keep a recovery draft when saving is blocked.
  private schedule() {
    clearTimeout(this.timer);
    if (!this.state.dirty || this.disposed || this.state.recoveryPending) return;
    this.timer = setTimeout(() => {
      if (
        this.autoSave &&
        this.state.status !== "conflict" &&
        this.state.status !== "error"
      )
        void this.save()
      else
        void this.writeDraft(this.serialize()).catch((error) =>
          this.publish({
            error: `Recovery could not be written: ${errorMessage(error)}. Export a copy before closing.`,
          }),
        )
    }, 1800)
  }

  // Chain each draft after the previous write. Catching on the queue keeps later
  // writes possible after a failure; returning next still reports this write's failure.
  private writeDraft(text: string) {
    const next = this.draftPending.then(() =>
      this.adapter.draft(this.path, text),
    )

    this.draftPending = next.catch(() => {})

    return next
  }

  /** Never races another save; edits made during a write remain dirty afterwards. */

  save = async (): Promise<boolean> => {
    clearTimeout(this.timer);
    if (this.state.recoveryPending) return false;
    // Wait for an existing save, then save again only if newer edits still need writing.
    if (this.pending) { const ok = await this.pending; return ok && this.state.dirty ? this.save() : ok; }
    if (!this.state.dirty || this.readOnly) return true;
    if (this.state.status === "conflict") return false;
    // Capture both revision and text before awaiting I/O: they describe the same edit.
    const revision = this.state.revision;
    const text = this.serialize();
    this.publish({ status: "saving", error: "" });
    const operation = async () => {
      try {
        // Preserve the pending text for recovery before asking the adapter to replace disk data.
        await this.writeDraft(text)

        this.diskVersion = await this.adapter.write(
          this.path,
          text,
          this.diskVersion,
        )

        this.savedRevision = revision

        // Typing may continue during a save. Newer edits must remain dirty after it completes.
        const dirty = this.state.revision !== this.savedRevision

        this.publish({ status: dirty ? "dirty" : "saved", dirty })

        return true
      } catch (error) {
        const message = errorMessage(error)

        this.publish({
          // The adapter's CONFLICT prefix distinguishes external changes from other failures.
          status: message.includes("CONFLICT:") ? "conflict" : "error",
          error: message,
          dirty: true,
        })

        return false
      } finally {
        this.pending = null

        if (this.state.dirty && this.state.status === "dirty") this.schedule()
      }
    }

    this.pending = operation()

    return this.pending
  }

  /** For navigation/close: do not release the session while newer edits remain. */

  flush = async (): Promise<boolean> => {
    if (this.state.recoveryPending) return false

    if (this.pending && !(await this.pending)) return false

    // A completed save may leave newer edits behind; keep flushing until caught up.
    // Stop on failure so navigation can keep the document open.
    while (this.state.dirty) {
      if (!(await this.save())) return false
    }

    await this.draftPending

    return true
  }

  // Drain outstanding writes before another operation changes document ownership.
  // Clear the timer again because a finishing save can schedule another save.
  async pauseWrites() {
    clearTimeout(this.timer)

    if (this.pending) await this.pending

    await this.draftPending

    clearTimeout(this.timer)
  }

  async inspectExternal() {
    if (this.disposed || this.pending || this.inspecting) return

    this.inspecting = true

    // Remember which disk version this inspection started from.
    const expected = this.diskVersion

    try {
      const snapshot = await this.adapter.read(this.path)

      // Ignore this read if a save started or the accepted version changed while awaiting it.
      if (this.disposed || this.pending || this.diskVersion !== expected) return

      if (snapshot.version !== expected) {
        clearTimeout(this.timer)

        this.publish({
          status: "conflict",
          error:
            "This file changed outside Kora. Reload the disk version, or export your current text before reloading.",
        })
      }
    } catch (error) {
      if (!this.disposed)
        this.publish({
          status: "error",
          error: `Cannot read the file: ${errorMessage(error)}`,
        })
    } finally {
      this.inspecting = false
    }
  }

  restore(text: string) {
    if (this.readOnly) throw new Error("This document is read-only.")
    if (this.state.recoveryPending) throw new Error("Review the pending recovery draft first.")

    const decoded = decodeDocument(text)
    if (decoded.format.mixed)
      throw new Error("This recovery copy has mixed line endings. Export it to preserve its exact text.")

    // Restoring history requires review before it replaces the current disk file.
    this.autoSave = false

    this.edit(Text.of(decoded.body.split(/\r\n|\r|\n/)))

    // Generation tells the editor to rebuild from the restored text and reset its state.
    this.publish({ generation: this.state.generation + 1 })
  }

  // Stop future timer/UI activity when the owner releases this session.
  // The caller must flush or otherwise resolve unsaved work before disposal.
  dispose() {
    this.disposed = true
    clearTimeout(this.timer)
    this.listeners.clear()
  }
  // Resolve the opening recovery prompt. Choosing the draft loads it with autosave
  // paused through restore; declining it leaves the current disk text in the editor.
  resolveRecovery(useDraft: boolean) {
    const draft = this.draftToReview;
    if (useDraft && this.readOnly) throw new Error("Export the draft; this document is read-only.");
    if (useDraft && draft && decodeDocument(draft.text).format.mixed)
      throw new Error("This draft has mixed line endings. Export it to preserve its exact text.");
    this.draftToReview = null;
    this.publish({ recoveryPending: false });
    if (useDraft && draft) this.restore(draft.text);
  }
}
