/// <reference lib="webworker" />

import { analyzeDocument } from "./analyze"

export type { Heading, Analysis } from "./analyze"

self.onmessage = (event: MessageEvent<{ id: number; text: string }>) => {
  const { text, id } = event.data

  self.postMessage(analyzeDocument(text, id))
}
