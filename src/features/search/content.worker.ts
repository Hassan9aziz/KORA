/// <reference lib="webworker" />
export interface ContentMatch { line: number; excerpt: string }
export interface SearchRequest { id: number; text: string; term: string }
export interface SearchResponse { id: number; match: ContentMatch | null }

self.onmessage = ({ data }: MessageEvent<SearchRequest>) => {
  const { id, text, term } = data;
  const endings = /\r\n|\r|\n/g;
  let start = 0; let line = 1;
  let match: ContentMatch | null = null;
  while (start < text.length) {
    const ending = endings.exec(text);
    const end = ending?.index ?? text.length;
    const value = text.slice(start, end);
    const at = value.toLocaleLowerCase().indexOf(term);
    if (at >= 0) {
      const excerptStart = Math.max(0, at - 50);
      match = { line, excerpt: `${excerptStart ? "…" : ""}${value.slice(excerptStart, excerptStart + 180)}${value.length > excerptStart + 180 ? "…" : ""}` };
      break;
    }
    if (!ending) break;
    start = ending.index + ending[0].length; line++;
  }
  self.postMessage({ id, match } satisfies SearchResponse);
};
