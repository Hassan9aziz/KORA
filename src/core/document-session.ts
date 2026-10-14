import { Text } from "@codemirror/state"
import { decodeDocument, type TextFormat } from "./text-format"

import {
  errorMessage,
  type FileSnapshot,
  type WorkspaceAdapter,
} from "./workspace"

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

  private document: Text

  readonly format: TextFormat

  private original: string

  private diskVersion: string

  private savedRevision = 0

  private timer: ReturnType<typeof setTimeout> | undefined

  private pending: Promise<boolean> | null = null

  private draftToReview: { text: string; date: number } | null = null

  private draftPending: Promise<unknown> = Promise.resolve()

  private inspecting = false

  private autoSave = true

  private disposed = false

  private state: SessionState

  /** Read recovery before allowing edits to replace the latest crash draft. */
  static async open(adapter: WorkspaceAdapter, path: string): Promise<DocumentSession> {
    const snapshot = await adapter.read(path)
    const session = new DocumentSession(adapter, path, snapshot)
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

  serialize() {
    return this.readOnly
      ? this.original
      : `${this.format.bom ? "\uFEFF" : ""}${this.document.toString().replace(/\n/g, this.format.newline)}`
  }
  private publish(patch: Partial<SessionState>) {
    this.state = { ...this.state, ...patch }

    if (!this.disposed) this.listeners.forEach((listener) => listener())
  }

  configure(autoSave: boolean) {
    this.autoSave = autoSave
    this.schedule()
  }

  edit(text: Text) {
    if (this.readOnly || this.disposed || this.state.recoveryPending) return;
    this.document = text;
    const blocked = this.state.status === "conflict" || this.state.status === "error";
    this.publish({ revision: this.state.revision + 1, dirty: true, lines: text.lines, ...(!blocked ? { status: "dirty" as const, error: "" } : {}) });
    this.schedule();
  }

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
    if (this.pending) { const ok = await this.pending; return ok && this.state.dirty ? this.save() : ok; }
    if (!this.state.dirty || this.readOnly) return true;
    if (this.state.status === "conflict") return false;
    const revision = this.state.revision;
    const text = this.serialize();
    this.publish({ status: "saving", error: "" });
    const operation = async () => {
      try {
        await this.writeDraft(text)

        this.diskVersion = await this.adapter.write(
          this.path,
          text,
          this.diskVersion,
        )

        this.savedRevision = revision

        const dirty = this.state.revision !== this.savedRevision

        this.publish({ status: dirty ? "dirty" : "saved", dirty })

        return true
      } catch (error) {
        const message = errorMessage(error)

        this.publish({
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

    while (this.state.dirty) {
      if (!(await this.save())) return false
    }

    await this.draftPending

    return true
  }

  async pauseWrites() {
    clearTimeout(this.timer)

    if (this.pending) await this.pending

    await this.draftPending

    clearTimeout(this.timer)
  }

  async inspectExternal() {
    if (this.disposed || this.pending || this.inspecting) return

    this.inspecting = true

    const expected = this.diskVersion

    try {
      const snapshot = await this.adapter.read(this.path)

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

    this.autoSave = false

    this.edit(Text.of(decoded.body.split(/\r\n|\r|\n/)))

    this.publish({ generation: this.state.generation + 1 })
  }

  dispose() {
    this.disposed = true
    clearTimeout(this.timer)
    this.listeners.clear()
  }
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
