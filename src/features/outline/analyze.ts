export interface Heading {
  line: number
  depth: number
  title: string
}
export interface Analysis {
  id: number
  words: number
  headings: Heading[]
  truncated: boolean
}
/** Bounded outline for ordinary Markdown. Counts whitespace-delimited words, including code. */
export function analyzeDocument(text: string, id = 0): Analysis {
  const headings: Heading[] = []
  const lines = text.split(/\r\n|\r|\n/)
  const frontmatterEnd =
    lines[0] === "---"
      ? lines.findIndex(
          (line, index) => index > 0 && /^(---|\.\.\.)\s*$/.test(line),
        )
      : -1
  let fence = ""
  let fenceLength = 0
  let previous = ""
  let words = 0
  let truncated = false
  for (let index = 0; index < lines.length; index++) {
    const value = lines[index]
    words += value.match(/\S+/g)?.length ?? 0
    if (index <= frontmatterEnd) continue
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(value)
    if (marker && (!fence || marker[1][0] === fence)) {
      if (!fence && !(marker[1][0] === "`" && marker[2].includes("`"))) {
        fence = marker[1][0]
        fenceLength = marker[1].length
      } else if (fence && marker[1].length >= fenceLength && !marker[2].trim())
        fence = ""
      previous = ""
      continue
    }
    if (fence) continue
    const atx = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|$)/.exec(value)
    const setext = previous && /^ {0,3}(=+|-+)[ \t]*$/.exec(value)
    if (atx || setext) {
      const title = atx
        ? (atx[2] ?? "").replace(/[ \t]+#+[ \t]*$/, "").trim()
        : previous.trim()
      if (headings.length < 5000)
        headings.push({
          line: atx ? index + 1 : index,
          depth: atx ? atx[1].length : setext && setext[1][0] === "=" ? 1 : 2,
          title: title || "(Untitled heading)",
        })
      else truncated = true
      previous = ""
    } else {
      previous =
        !value.trim() ||
        /^(?: {4}|\t| {0,3}(?:>|[-+*][ \t]|\d+[.)][ \t]|(?:[-*_][ \t]*){3,}$))/.test(
          value,
        )
          ? ""
          : value
    }
  }
  return { id, words, headings, truncated }
}
