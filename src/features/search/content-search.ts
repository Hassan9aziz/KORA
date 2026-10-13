import type { ContentMatch, SearchResponse } from "./content.worker";

/** One cancelable worker per query; file reads remain sequential and bounded. */
export default class ContentSearch {
  private worker = new Worker(new URL("./content.worker.ts", import.meta.url), { type: "module" });
  private id = 0;
  private stopped = false;
  private failed = false;
  private requests = new Map<number, { resolve(value: ContentMatch | null): void; reject(error: Error): void }>();
  constructor() {
    this.worker.onmessage = ({ data }: MessageEvent<SearchResponse>) => {
      this.requests.get(data.id)?.resolve(data.match); this.requests.delete(data.id);
    };
    this.worker.onerror = () => {
      this.failed = true;
      this.requests.forEach(request => request.reject(new Error("Content search worker failed. Close search and try again.")));
      this.requests.clear(); this.worker.terminate();
    };
  }
  find(text: string, term: string): Promise<ContentMatch | null> {
    if (this.stopped) return Promise.resolve(null);
    if (this.failed) return Promise.reject(new Error("Content search is unavailable."));
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.requests.set(id, { resolve, reject });
      try { this.worker.postMessage({ id, text, term }); }
      catch (error) { this.requests.delete(id); reject(error); }
    });
  }
  dispose() {
    this.stopped = true; this.worker.terminate();
    this.requests.forEach(request => request.resolve(null)); this.requests.clear();
  }
}
