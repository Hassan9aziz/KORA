import { useState } from "react"
import Dialog from "../../components/Dialog"
export interface Command {
  label: string
  shortcut?: string
  disabled?: boolean
  action(): void
}
export default function CommandPalette({
  commands,
  onClose,
}: {
  commands: Command[]
  onClose(): void
}) {
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState(0)
  const filtered = commands.filter(
    (command) =>
      !command.disabled &&
      query
        .toLowerCase()
        .split(/\s+/)
        .every((word) => command.label.toLowerCase().includes(word)),
  )
  const execute = (command: Command) => {
    onClose()
    command.action()
  }
  return (
    <Dialog title="Commands" onClose={onClose}>
      <div className="command-list">
        <input
          autoFocus
          aria-label="Find a command"
          placeholder="Type a command…"
          value={query}
          role="combobox"
          aria-expanded="true"
          aria-controls="command-options"
          aria-activedescendant={
            filtered[index] ? `command-${index}` : undefined
          }
          onChange={(event) => {
            setQuery(event.target.value)
            setIndex(0)
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault()
              const next =
                (index +
                  (event.key === "ArrowDown" ? 1 : -1) +
                  filtered.length) %
                Math.max(1, filtered.length)
              setIndex(next)
              document
                .getElementById(`command-${next}`)
                ?.scrollIntoView({ block: "nearest" })
            }
            if (event.key === "Enter" && filtered[index]) {
              event.preventDefault()
              execute(filtered[index])
            }
          }}
        />
        <div id="command-options" role="listbox">
          {filtered.map((command, position) => (
            <button
              id={`command-${position}`}
              role="option"
              aria-selected={position === index}
              className={position === index ? "active" : ""}
              key={command.label}
              onClick={() => execute(command)}
            >
              <span>{command.label}</span>
              {command.shortcut && <kbd>{command.shortcut}</kbd>}
            </button>
          ))}
        </div>
        {!filtered.length && <p>No matching commands.</p>}
      </div>
    </Dialog>
  )
}
