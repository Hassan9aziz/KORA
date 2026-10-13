import { recentLocations, togglePinned } from "./recent"
import { errorMessage } from "../../core/workspace"
export default function RecentDocuments({
  workspaceKey,
  selected,
  busy,
  onOpen,
  onChange,
  onError,
}: {
  workspaceKey: string
  selected: string
  busy: boolean
  onOpen(path: string, line?: number): void
  onChange(): void
  onError(message: string): void
}) {
  const items = recentLocations(workspaceKey)
  const groups = [
    { title: "Pinned", items: items.filter((item) => item.pinned) },
    {
      title: "Recent",
      items: items.filter((item) => !item.pinned).slice(0, 6),
    },
  ]
  return (
    <div className="recent-documents">
      {groups
        .filter((group) => group.items.length)
        .map((group) => (
          <section key={group.title} aria-label={`${group.title} documents`}>
            <h3>{group.title}</h3>
            {group.items.map((item) => (
              <div className="recent-document" key={item.path}>
                <button
                  className={`file-row ${
                    selected === item.path ? "selected" : ""
                  }`}
                  disabled={busy}
                  title={item.path}
                  onClick={() => onOpen(item.path, item.line)}
                >
                  <span>{item.path}</span>
                </button>
                <button
                  className="pin-button"
                  aria-label={`${item.pinned ? "Unpin" : "Pin"} ${item.path}`}
                  aria-pressed={!!item.pinned}
                  disabled={busy}
                  onClick={() => {
                    try {
                      togglePinned(workspaceKey, item.path)
                      onChange()
                    } catch (error) {
                      onError(errorMessage(error))
                    }
                  }}
                >
                  {item.pinned ? "★" : "☆"}
                </button>
              </div>
            ))}
          </section>
        ))}
    </div>
  )
}
