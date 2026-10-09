import Dialog from "../../components/Dialog"
import type { WorkspaceInfo } from "../../core/workspace"
export default function WorkspaceDialog({
  items,
  busy,
  onChoose,
  onOpen,
  onForget,
  onClose,
}: {
  items: WorkspaceInfo[]
  busy: boolean
  onChoose(): void
  onOpen(key: string): void
  onForget(key: string): void
  onClose(): void
}) {
  return (
    <Dialog title="Workspaces" onClose={onClose}>
      <div className="workspace-list">
        <button className="primary" disabled={busy} onClick={onChoose}>
          Open another folder
        </button>
        <h3>Recent folders</h3>
        {!items.length && (
          <p>Folders you open in the desktop app will appear here.</p>
        )}
        {items.map((item) => (
          <div className="workspace-item" key={item.key}>
            <button disabled={busy} onClick={() => onOpen(item.key)}>
              {item.name}
            </button>
            <button
              disabled={busy}
              className="quiet-button"
              aria-label={`Forget ${item.name}`}
              onClick={() => onForget(item.key)}
            >
              Forget
            </button>
          </div>
        ))}
        <p>
          Forgetting removes the shortcut only. Your files and recovery copies
          stay in place.
        </p>
      </div>
    </Dialog>
  )
}
