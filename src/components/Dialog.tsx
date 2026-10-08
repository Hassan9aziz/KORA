import { useEffect, useRef, type ReactNode } from "react";
export default function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const element = ref.current!; element.showModal(); return () => element.close(); }, []);
  return <dialog ref={ref} className="kora-dialog" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header><h2>{title}</h2><button onClick={onClose} aria-label="Close dialog">×</button></header>{children}
  </dialog>;
}
