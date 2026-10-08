import { useEffect, useState } from "react";
import Dialog from "../../components/Dialog";
import { errorMessage, type WorkspaceAdapter } from "../../core/workspace";
interface Result { path: string; line?: number; excerpt?: string }
export default function SearchDialog({ adapter, onOpen, onClose }: { adapter: WorkspaceAdapter; onOpen(path: string, line?: number): void; onClose(): void }) {
  const [query, setQuery] = useState("");
  const [content, setContent] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState("Type a filename or phrase.");
  useEffect(() => {
    let canceled = false;
    const term = query.trim().toLocaleLowerCase();
    setResults([]);
    if (!term) { setStatus("Type a filename or phrase."); return; }
    const timer = setTimeout(() => {
      void (async () => {
        const found: Result[] = []; const directories = [""]; let visited = 0; let unreadable = 0;
        setStatus("Searching…");
        while (directories.length && !canceled && found.length < 100 && visited < 5000) {
          const folder = directories.shift()!;
          let entries;
          try { entries = await adapter.list(folder); } catch { unreadable++; continue; }
          for (const entry of entries) {
            if (canceled || found.length >= 100 || visited >= 5000) break;
            visited++;
            if (entry.kind === "directory") { directories.push(entry.path); continue; }
            if (entry.path.toLocaleLowerCase().includes(term)) found.push({ path: entry.path });
            else if (content) {
              try {
                const { text } = await adapter.read(entry.path);
                if (canceled) break;
                const lines = text.split(/\r\n|\r|\n/);
                const index = lines.findIndex(line => line.toLocaleLowerCase().includes(term));
                if (index !== -1) found.push({ path: entry.path, line: index + 1, excerpt: lines[index].slice(0, 180) });
              } catch { unreadable++; }
            }
          }
          if (!canceled) setResults([...found]);
        }
        if (!canceled) setStatus(`${found.length} results${found.length >= 100 || visited >= 5000 ? " · search limit reached; narrow your query" : ""}${unreadable ? ` · ${unreadable} unreadable files/folders skipped` : ""}`);
      })().catch(e => { if (!canceled) setStatus(errorMessage(e)); });
    }, 400);
    return () => { canceled = true; clearTimeout(timer); };
  }, [adapter, query, content]);
  return <Dialog title="Search workspace" onClose={onClose}><div className="search-form">
    <input autoFocus aria-label="Search workspace" placeholder="Find a document…" value={query} onChange={e => setQuery(e.target.value)} />
    <label><input type="checkbox" checked={content} onChange={e => setContent(e.target.checked)} /> Include saved file contents</label><p role="status">{status}</p>
    <div className="search-items">{results.map(result => <button key={result.path} onClick={() => { onOpen(result.path, result.line); onClose(); }}><strong>{result.path}</strong>{result.line && <small>Line {result.line} · {result.excerpt}</small>}</button>)}</div>
  </div></Dialog>;
}
