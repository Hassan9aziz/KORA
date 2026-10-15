import { useEffect, useId, useRef, type ReactNode } from "react"

export default function Dialog({
  title,
  children,
  onClose,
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
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="kora-dialog"
      onCancel={(event) => {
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
