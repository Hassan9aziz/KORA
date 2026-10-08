import { useState } from "react";
import Dialog from "../../components/Dialog";
import { errorMessage, markdownPath, relativePath, type WorkspaceAdapter } from "../../core/workspace";
export default function CreateDialog({ adapter, kind, onCreated, onClose }: { adapter: WorkspaceAdapter; kind: "file" | "directory"; onCreated(path: string): void; onClose(): void }) {
  const [path, setPath] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  return <Dialog title={kind === "file" ? "New document" : "New folder"} onClose={onClose}><form className="create-form" onSubmit={async event => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const candidate = kind === "file" && !/\.(md|markdown)$/i.test(path) ? `${path}.md` : path;
      const safe = kind === "file" ? markdownPath(candidate) : relativePath(candidate);
      if (kind === "file") await adapter.create(safe); else await adapter.mkdir(safe);
      onCreated(safe); onClose();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }}><label>Path inside your workspace<input autoFocus required value={path} onChange={e => setPath(e.target.value)} placeholder={kind === "file" ? "Ideas.md or existing-folder/Ideas.md" : "New folder"} /></label><p>Parent folders must already exist. Existing documents are never replaced by this action.</p>{error && <p role="alert">{error}</p>}<button className="primary" disabled={busy || !path.trim()}>{busy ? "Creating…" : "Create"}</button></form></Dialog>;
}
