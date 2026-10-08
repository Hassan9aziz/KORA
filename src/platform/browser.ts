import { markdownPath, relativePath, type Entry, type WorkspaceAdapter, type WorkspaceInfo } from "../core/workspace";
import { getRevisions, storeRevision } from "./recovery";

// Narrow declarations keep the platform-specific File System Access API here.
interface LocalFile { kind: "file"; name: string; getFile(): Promise<File>; createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void>; abort(): Promise<void> }> }
interface LocalDirectory { kind: "directory"; name: string; isSameEntry(other: LocalDirectory): Promise<boolean>; values(): AsyncIterable<LocalFile | LocalDirectory>; getDirectoryHandle(name: string, options?: { create: boolean }): Promise<LocalDirectory>; getFileHandle(name: string, options?: { create: boolean }): Promise<LocalFile> }
type PickerWindow = Window & { showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<LocalDirectory> };
async function identity(handle: LocalDirectory): Promise<string> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("kora-workspaces-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("folders", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
  try {
    const known = await new Promise<{ id: string; handle: LocalDirectory }[]>((resolve, reject) => {
      const request = db.transaction("folders").objectStore("folders").getAll();
      request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    for (const item of known) { if (await handle.isSameEntry(item.handle)) return item.id; }
    const id = crypto.randomUUID();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("folders", "readwrite"); tx.objectStore("folders").put({ id, handle });
      tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
    });
    return id;
  } finally { db.close(); }
}
async function snapshot(handle: LocalFile) {
  const bytes = await (await handle.getFile()).arrayBuffer();
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return { text, version: Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("") };
}
export default class BrowserWorkspace implements WorkspaceAdapter {
  readonly mode = "browser" as const;
  private root: LocalDirectory | null = null;
  private workspaceKey = "";
  private tail: Promise<unknown> = Promise.resolve();
  private serial<T>(action: () => Promise<T>): Promise<T> {
    const next = this.tail.then(action, action);
    this.tail = next.catch(() => {});
    return next;
  }
  async choose(): Promise<WorkspaceInfo | null> {
    const picker = (window as PickerWindow).showDirectoryPicker;
    if (!picker) throw new Error("Folder access needs a supported Chromium browser (such as Edge or Chrome), or the Kora desktop app. Open Kora in its own tab if this preview blocks the picker.");
    try {
      const root = await picker.call(window, { mode: "readwrite" });
      const key = await identity(root);
      this.root = root;
      // Recover drafts after reselecting the same folder, without same-name collisions.
      this.workspaceKey = key;
      return { name: root.name, key: this.workspaceKey };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return null;
      throw error;
    }
  }
  private key(path: string) { return `${this.workspaceKey}/${path}`; }
  private async directory(path: string): Promise<LocalDirectory> {
    if (!this.root) throw new Error("Open a folder first.");
    let current = this.root;
    for (const part of path ? relativePath(path).split("/") : []) current = await current.getDirectoryHandle(part);
    return current;
  }
  private async parent(path: string) {
    const parts = relativePath(path).split("/");
    const name = parts.pop()!;
    return { dir: await this.directory(parts.join("/")), name };
  }
  private async file(path: string) { const { dir, name } = await this.parent(markdownPath(path)); return dir.getFileHandle(name); }
  async list(path: string) {
    const entries: Entry[] = [];
    for await (const item of (await this.directory(path)).values()) {
      if (item.name.startsWith(".")) continue;
      if (item.kind === "directory" || /\.(md|markdown)$/i.test(item.name)) entries.push({ name: item.name, kind: item.kind, path: path ? `${path}/${item.name}` : item.name });
    }
    return entries.sort((a, b) => a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "directory" ? -1 : 1);
  }
  async read(path: string) { return snapshot(await this.file(path)); }
  write(path: string, text: string, expectedVersion: string) {
    return this.serial(() => this.writeFile(path, text, expectedVersion));
  }
  private async writeFile(path: string, text: string, expectedVersion: string) {
    const handle = await this.file(path);
    const before = await snapshot(handle);
    if (before.version !== expectedVersion) throw new Error("CONFLICT: This file changed outside Kora. Your edits are retained. Reload the disk version or export your edits before continuing.");
    await storeRevision(this.key(path), before.text, "before-save");
    if ((await snapshot(handle)).version !== expectedVersion) throw new Error("CONFLICT: File changed while preparing to save.");
    const stream = await handle.createWritable();
    try { await stream.write(text); await stream.close(); }
    catch (error) { await stream.abort().catch(() => {}); throw error; }
    const after = await snapshot(handle);
    if (after.text !== text) throw new Error("CONFLICT: Saved file changed again. Your edits remain in the editor.");
    return after.version;
  }
  async create(path: string) {
    const { dir, name } = await this.parent(markdownPath(path));
    try { await dir.getFileHandle(name); throw new Error("A file with that name already exists."); }
    catch (error) { if (!(error instanceof DOMException && error.name === "NotFoundError")) throw error; }
    await dir.getFileHandle(name, { create: true });
  }
  async mkdir(path: string) {
    const { dir, name } = await this.parent(path);
    await dir.getDirectoryHandle(name, { create: true });
  }
  draft(path: string, text: string) {
    const key = this.key(path);
    return this.serial(() => storeRevision(key, text, "draft"));
  }
  async revisions(path: string) { return (await getRevisions(this.key(path))).map(({ id, date, kind }) => ({ id, date, kind })); }
  async revision(path: string, id: string) {
    const item = (await getRevisions(this.key(path))).find(r => r.id === id);
    if (!item) throw new Error("Recovery copy not found.");
    return item.text;
  }
}
