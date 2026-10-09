import { useEffect, useRef, useState } from "react"

import type DocumentSession from "../../core/document-session"

import type { Analysis } from "./analysis.worker"

export default function useAnalysis(
  session: DocumentSession | null,
  revision: number,
) {
  const [analysis, setAnalysis] = useState<Analysis>({
    id: 0,
    words: 0,
    headings: [],
    truncated: false,
  })

  const worker = useRef<Worker | null>(null)

  const sequence = useRef(0)

  useEffect(() => {
    setAnalysis({
      id: sequence.current,
      words: 0,
      headings: [],
      truncated: false,
    })
  }, [session])

  useEffect(() => {
    const instance = new Worker(
      new URL("./analysis.worker.ts", import.meta.url),
      { type: "module" },
    )

    worker.current = instance

    instance.onmessage = (event: MessageEvent<Analysis>) => {
      if (event.data.id === sequence.current) setAnalysis(event.data)
    }

    return () => {
      instance.terminate()
      worker.current = null
    }
  }, [])

  useEffect(() => {
    const id = ++sequence.current

    const timer = setTimeout(() => {
      if (session)
        worker.current?.postMessage({ id, text: session.text.toString() })
      else setAnalysis({ id, words: 0, headings: [], truncated: false })
    }, 700)

    return () => clearTimeout(timer)
  }, [session, revision])

  return analysis
}
