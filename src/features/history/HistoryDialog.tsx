import { useEffect, useState } from "react";
import Dialog from "../../components/Dialog";
import type DocumentSession from "../../core/document-session";
import { errorMessage, type Revision } from "../../core/workspace";
export default function HistoryDialog({ session, onRestore, onClose }: { session: DocumentSession; onRestore(text: string): void; onClose(): void }) {
  const [entries, setEntries] = useState<Revision[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; session.adapter.revisions(session.path).then(items => { if (active) setEntries(items); }).catch(e => { if (active) setError(errorMessage(e)); }); return () => { active = false; }; }, [session]);
  return <Dialog title="Recovery copies" onClose={onClose}><div className="recovery-list"><p>Load a copy into the editor. This does not overwrite the file; autosave will pause until you review and save.</p>{error && <p role="alert">{error}</p>}{!entries.length && <p>No recovery copies available for this file.</p>}{entries.map(entry => <button disabled={busy || session.readOnly} key={entry.id} onClick={async () => { setBusy(true); try { const text = await session.adapter.revision(session.path, entry.id); onRestore(text); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } }}><strong>{entry.kind === "draft" ? "Last draft" : "Before save"}</strong><span>{new Date(entry.date).toLocaleString()}</span></button>)}</div></Dialog>;
}
