import { useState } from "react"
import Dialog from "../../components/Dialog"
export default function GoToLineDialog({
  lines,
  onJump,
  onClose,
}: {
  lines: number
  onJump(line: number): void
  onClose(): void
}) {
  const [value, setValue] = useState("")
  const line = Number(value)
  const valid = Number.isSafeInteger(line) && line >= 1 && line <= lines
  return (
    <Dialog title="Go to line" onClose={onClose}>
      <form
        className="create-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (valid) {
            onClose()
            onJump(line)
          }
        }}
      >
        <label>
          Line number (1–{lines.toLocaleString()})
          <input
            autoFocus
            type="number"
            min="1"
            max={lines}
            step="1"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <button className="primary" disabled={!valid}>
          Go
        </button>
      </form>
    </Dialog>
  )
}
