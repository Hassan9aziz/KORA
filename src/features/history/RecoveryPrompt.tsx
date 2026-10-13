import { useState } from "react";
import Dialog from "../../components/Dialog";
import type DocumentSession from "../../core/document-session";
import { errorMessage } from "../../core/workspace";

export default function RecoveryPrompt({ session, onResolve, onExport }: { session: DocumentSession; onResolve(useDraft: boolean): void; onExport(text: string): void }) {
  const [error, setError] = useState("");
  const draft = session.recoveryDraft;
  if (!draft) return null;
  const decide = (useDraft: boolean) => { try { onResolve(useDraft); } catch (e) { setError(errorMessage(e)); } };
  return <Dialog title="A recovery draft is available" dismissible={false} onClose={() => {}}><div className="recovery-list">
    <p>A draft from {new Date(draft.date).toLocaleString()} differs from the saved file. It may contain unsaved writing, or an older version if you edited the file elsewhere.</p>
    <p>Your saved file has not been changed. Loading the draft pauses autosave so you can review it first. Continuing with the saved file leaves this draft in Recovery until a later edit replaces it.</p>
    <pre className="recovery-excerpt">{draft.text.slice(0, 1800)}{draft.text.length > 1800 ? "\n…" : ""}</pre>
    {error && <p role="alert">{error}</p>}
    <button disabled={session.readOnly} onClick={() => decide(true)}>Load draft for review</button>
    <button onClick={() => onExport(draft.text)}>Export draft copy</button>
    <button onClick={() => decide(false)}>Continue with saved file</button>
  </div></Dialog>;
}
