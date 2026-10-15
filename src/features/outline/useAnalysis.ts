// Derive word counts/headings outside the UI thread using a Web Worker.
// The document session supplies text; this hook returns analysis for that session.

import { useEffect, useRef, useState } from "react"

import type DocumentSession from "../../core/document-session"

import type { Analysis } from "./analysis.worker"

export default function useAnalysis(
  session: DocumentSession | null,
  revision: number,
) {
  // Keep the source session with the result so old document statistics cannot leak into a new one.
  const [result, setResult] = useState<{
    session: DocumentSession | null
    analysis: Analysis
  }>({
    session: null,
    analysis: { id: 0, words: 0, headings: [], truncated: false },
  })

  // A ref keeps the worker instance between renders without triggering a render itself.
  const worker = useRef<Worker | null>(null)

  // Increasing request IDs identify which analysis result is still relevant.
  const sequence = useRef(0)

  // Switching documents resets displayed analysis and creates a worker for the new session.
  useEffect(() => {
    setResult({
      session,
      analysis: { id: sequence.current, words: 0, headings: [], truncated: false },
    })
    if (!session) return
    const instance = new Worker(
      new URL("./analysis.worker.ts", import.meta.url),
      { type: "module" },
    )

    worker.current = instance

    // Workers reply asynchronously. Only accept the latest request, even if an older one finishes later.
    instance.onmessage = (event: MessageEvent<Analysis>) => {
      if (event.data.id === sequence.current)
        setResult({ session, analysis: event.data })
    }

    return () => {
      // Stop background work when the session changes or this component unmounts.
      instance.terminate()
      worker.current = null
    }
  }, [session])

  useEffect(() => {
    // Invalidate the previous result immediately when a new revision schedules work.
    const id = ++sequence.current

    // Debounce for 700 ms: serialize and analyze after a typing pause, reducing repeated work.
    const timer = setTimeout(() => {
      if (session)
        worker.current?.postMessage({ id, text: session.text.toString() })
    }, 700)

    // Cancel an obsolete scheduled request if another edit arrives before the timer fires.
    return () => clearTimeout(timer)
  }, [session, revision])

  // During the render before the reset effect runs, return empty data for a different session.
  return result.session === session
    ? result.analysis
    : { id: sequence.current, words: 0, headings: [], truncated: false }
}
