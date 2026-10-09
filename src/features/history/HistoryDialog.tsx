import { useEffect, useState } from "react"

import Dialog from "../../components/Dialog"

import type DocumentSession from "../../core/document-session"

import { errorMessage, type Revision } from "../../core/workspace"

export default function HistoryDialog({
  session,
  onRestore,
  onClose,
}: {
  session: DocumentSession
  onRestore(text: string): void
  onClose(): void
}) {
  const [entries, setEntries] = useState<Revision[]>([])

  const [error, setError] = useState("")

  const [busy, setBusy] = useState(false)

  const [loading, setLoading] = useState(true)

  const [selected, setSelected] = useState<{
    id: string
    text: string
    same: boolean
  } | null>(null)

  useEffect(() => {
    let active = true
    session.adapter
      .revisions(session.path)
      .then((items) => {
        if (active) setEntries(items)
      })
      .catch((e) => {
        if (active) setError(errorMessage(e))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [session])

  return (
    <Dialog title="Recovery copies" onClose={onClose}>
      <div className="recovery-list">
        <p>
          Preview a copy before restoring it. Restore loads it into the editor
          and pauses autosave; your file changes only when you save.
        </p>
        {error && <p role="alert">{error}</p>}
        {loading ? (
          <p role="status">Loading recovery copies…</p>
        ) : (
          !entries.length && <p>No recovery copies available for this file.</p>
        )}
        {entries.map((entry) => (
          <button
            disabled={busy}
            aria-pressed={selected?.id === entry.id}
            key={entry.id}
            onClick={async () => {
              setBusy(true)
              setError("")
              try {
                const text = await session.adapter.revision(
                  session.path,
                  entry.id,
                )
                setSelected({
                  id: entry.id,
                  text,
                  same: text === session.serialize(),
                })
              } catch (e) {
                setError(errorMessage(e))
              } finally {
                setBusy(false)
              }
            }}
          >
            <strong>
              {entry.kind === "draft" ? "Last draft" : "Before save"}
            </strong>
            <span>{new Date(entry.date).toLocaleString()}</span>
          </button>
        ))}
        {selected && (
          <section className="recovery-preview">
            <h3>Copy preview</h3>
            <p>
              {selected.same
                ? "Matches the editor text when selected."
                : "Differs from the editor text when selected."}{" "}
              {selected.text.length.toLocaleString()} characters.
            </p>
            <pre>{selected.text.slice(0, 12000) || "(Empty document)"}</pre>
            {selected.text.length > 12000 && (
              <p>Showing the first 12,000 characters.</p>
            )}
            <button
              className="primary"
              disabled={busy || session.readOnly}
              onClick={() => onRestore(selected.text)}
            >
              Restore this copy
            </button>
          </section>
        )}
      </div>
    </Dialog>
  )
}
