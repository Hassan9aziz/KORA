/// <reference lib="webworker" />
export interface Heading { line: number; depth: number; title: string }
export interface Analysis { id: number; words: number; headings: Heading[]; truncated: boolean }
self.onmessage = (event: MessageEvent<{ id: number; text: string }>) => {
  const { text, id } = event.data;
  const headings: Heading[] = [];
  let fence = ""; let fenceLength = 0; let previous = ""; let words = 0; let line = 0; let truncated = false;
  for (const value of text.split("\n")) {
    line++;
    words += value.match(/\S+/g)?.length ?? 0;
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(value);
    if (marker) {
      if (!fence) { fence = marker[1][0]; fenceLength = marker[1].length; }
      else if (marker[1][0] === fence && marker[1].length >= fenceLength && /^ {0,3}(?:`+|~+)\s*$/.test(value)) fence = "";
      previous = ""; continue;
    }
    if (fence) continue;
    const atx = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(value);
    const setext = previous.trim() && /^ {0,3}(=+|-+)\s*$/.exec(value);
    if (atx || setext) {
      if (headings.length < 5000) headings.push({ line: atx ? line : line - 1, depth: atx ? atx[1].length : setext && setext[1][0] === "=" ? 1 : 2, title: atx ? atx[2] : previous.trim() });
      else truncated = true;
    }
    previous = value;
  }
  self.postMessage({ id, words, headings, truncated } satisfies Analysis);
};
