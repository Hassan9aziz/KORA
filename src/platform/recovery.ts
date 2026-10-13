import type { Revision } from "../core/workspace";

interface StoredRevision extends Revision { key: string; text: string }
const database = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open("kora-recovery-v1", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("revisions", { keyPath: "id" }).createIndex("key", "key");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
export async function getRevisions(key: string): Promise<Revision[]> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      // Retain metadata only, rather than twenty complete large documents at once.
      const entries: Revision[] = [];
      const request = db.transaction("revisions").objectStore("revisions").index("key").openCursor(IDBKeyRange.only(key));
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) { resolve(entries.sort((a, b) => b.date - a.date)); return; }
        const { id, date, kind } = cursor.value as StoredRevision;
        entries.push({ id, date, kind }); cursor.continue();
      };
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}
export async function getRevision(key: string, id: string): Promise<string> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("revisions").objectStore("revisions").get(id);
      request.onsuccess = () => {
        const entry = request.result as StoredRevision | undefined;
        if (!entry || entry.key !== key) reject(new Error("Recovery copy not found for this document."));
        else resolve(entry.text);
      };
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}
export async function storeRevision(key: string, text: string, kind: Revision["kind"]): Promise<void> {
  const existing = await getRevisions(key);
  const sameKind = existing.filter(r => r.kind === kind);
  if (sameKind[0] && await getRevision(key, sameKind[0].id) === text) return;
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("revisions", "readwrite");
      const store = tx.objectStore("revisions");
      store.put({ key, text, kind, date: Date.now(), id: crypto.randomUUID() } satisfies StoredRevision);
      // Keep one draft and twenty previous disk versions per document.
      for (const r of sameKind.slice(kind === "draft" ? 0 : 19)) store.delete(r.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Recovery storage was interrupted."));
    });
  } finally { db.close(); }
}
