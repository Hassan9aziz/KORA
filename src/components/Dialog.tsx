import { useEffect, useRef, type ReactNode } from "react";
export default function Dialog({ title, children, onClose, dismissible = true }: { title: string; children: ReactNode; onClose(): void; dismissible?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const element = ref.current!; element.showModal(); return () => element.close(); }, []);
  return <dialog ref={ref} className="kora-dialog" aria-label={title} onCancel={event => { event.preventDefault(); if (dismissible) onClose(); }}>
    <header><h2>{title}</h2>{dismissible && <button onClick={onClose} aria-label="Close dialog">×</button>}</header>{children}
  </dialog>;
}
