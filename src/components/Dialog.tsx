/** Shared modal shell used by settings, search and recovery feature components.
 * React owns whether this component exists; the browser's dialog API keeps focus
 * inside the modal. Callers supply its content and decide how onClose changes UI state.
 */
import { useEffect, useId, useRef, type ReactNode } from "react"

export default function Dialog({
  title,
  children,
  onClose,
  // Recovery callers pass false: users must choose what happens to their draft.
  dismissible = true,
}: {
  title: string
  children: ReactNode
  onClose(): void
  dismissible?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)

  const titleId = useId()

  useEffect(() => {
    const element = ref.current!
    // showModal makes the rest of the page inactive until this dialog closes.
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="kora-dialog"
      onCancel={(event) => {
        // Suppress the browser's automatic Escape dismissal. Otherwise recovery
        // could disappear without the session receiving a restore/discard choice.
        event.preventDefault()
        event.stopPropagation()
        if (dismissible) onClose()
      }}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        {dismissible && <button onClick={onClose} aria-label="Close dialog">
          ×
        </button>}
      </header>
      {children}
    </dialog>
  )
}
