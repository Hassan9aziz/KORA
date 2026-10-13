import { useEffect, useRef, useState } from "react";
import type DocumentSession from "../../core/document-session";
import type { Analysis } from "./analysis.worker";
export default function useAnalysis(session: DocumentSession | null, revision: number) {
  const empty: Analysis = { id: 0, words: 0, headings: [], truncated: false };
  const [analysis, setAnalysis] = useState<{ session: DocumentSession | null; value: Analysis }>({ session: null, value: empty });
  const worker = useRef<Worker | null>(null);
  const sequence = useRef(0);
  useEffect(() => {
    const instance = new Worker(new URL("./analysis.worker.ts", import.meta.url), { type: "module" });
    worker.current = instance;
    instance.onmessage = (event: MessageEvent<Analysis>) => { if (event.data.id === sequence.current) setAnalysis({ session, value: event.data }); };
    return () => { instance.terminate(); worker.current = null; };
  }, [session]);
  useEffect(() => {
    const id = ++sequence.current;
    const timer = setTimeout(() => {
      if (session) worker.current?.postMessage({ id, text: session.text.toString() });
      else setAnalysis({ session, value: { id, words: 0, headings: [], truncated: false } });
    }, 700);
    return () => clearTimeout(timer);
  }, [session, revision]);
  return analysis.session === session ? analysis.value : empty;
}
