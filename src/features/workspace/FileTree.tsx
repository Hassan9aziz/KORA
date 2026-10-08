import { useEffect, useState } from "react";
import { errorMessage, type Entry, type WorkspaceAdapter } from "../../core/workspace";
interface Props { adapter: WorkspaceAdapter; selected: string; refresh: number; locked: boolean; onOpen(path: string): void }
function Branch({ adapter, path, selected, refresh, locked, onOpen, depth = 0 }: Props & { path: string; depth?: number }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true; setLoading(true);
    adapter.list(path).then(items => { if (active) { setEntries(items); setError(""); } }).catch(e => { if (active) setError(errorMessage(e)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [adapter, path, refresh]);
  return <div role="group">
    {loading && <p className="tree-hint">Loading…</p>}
    {error && <p className="inline-error">{error}</p>}
    {!loading && !error && !entries.length && <p className="tree-hint">No Markdown files here.</p>}
    {entries.map(entry => <div key={entry.path}>
      <button className={`file-row ${selected === entry.path ? "selected" : ""}`} style={{ paddingLeft: 14 + depth * 15 }} disabled={locked} onClick={() => {
        if (entry.kind === "file") onOpen(entry.path);
        else setOpen(previous => { const next = new Set(previous); next.has(entry.path) ? next.delete(entry.path) : next.add(entry.path); return next; });
      }} aria-expanded={entry.kind === "directory" ? open.has(entry.path) : undefined} title={entry.path}>
        <span aria-hidden>{entry.kind === "directory" ? open.has(entry.path) ? "▾" : "▸" : "·"}</span><span>{entry.name}</span>
      </button>
      {entry.kind === "directory" && open.has(entry.path) && <Branch {...{ adapter, selected, refresh, locked, onOpen }} path={entry.path} depth={depth + 1} />}
    </div>)}
  </div>;
}
export default function FileTree(props: Props) { return <nav aria-label="Workspace files"><Branch {...props} path="" /></nav>; }
