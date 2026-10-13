import { useState } from "react"
import Dialog from "../../components/Dialog"
import { errorMessage, markdownPath } from "../../core/workspace"
export default function RenameDialog({
  path,
  busy,
  externalError,
  onRename,
  onClose,
}: {
  path: string
  busy: boolean
  externalError: string
  onRename(destination: string): void
  onClose(): void
}) {
  const [destination, setDestination] = useState(path)
  const [error, setError] = useState("")
  return (
    <Dialog title="Rename or move document" onClose={onClose}>
      <form
        className="create-form"
        onSubmit={(event) => {
          event.preventDefault()
          try {
            onRename(markdownPath(destination.trim()))
          } catch (error) {
            setError(errorMessage(error))
          }
        }}
      >
        <label>
          New path within this workspace
          <input
            autoFocus
            value={destination}
            disabled={busy}
            onChange={(event) => {
              setDestination(event.target.value)
              setError("")
            }}
          />
        </label>
        <p>
          Use an existing folder, for example <code>Notes/New name.md</code>.
          Existing files are never replaced. Links in other documents are not
          rewritten.
        </p>
        {(error || externalError) && (
          <p role="alert">{error || externalError}</p>
        )}
        <button
          className="primary"
          disabled={busy || !destination.trim() || destination.trim() === path}
        >
          {busy ? "Moving…" : "Rename / move"}
        </button>
      </form>
    </Dialog>
  )
}
