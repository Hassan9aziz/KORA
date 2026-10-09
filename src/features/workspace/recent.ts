import { markdownPath } from "../../core/workspace"

export interface Location {
  path: string
  line: number
  pinned?: boolean
}

const key = (workspace: string) => `kora.location.v1.${workspace}`

const listKey = (workspace: string) => `kora.recents.v2.${workspace}`

function valid(value: unknown): value is Location {
  if (!value || typeof value !== "object") return false

  const item = value as Location

  try {
    return (
      markdownPath(item.path) === item.path &&
      Number.isSafeInteger(item.line) &&
      item.line > 0
    )
  } catch {
    return false
  }
}

export function lastLocation(workspace: string): Location | null {
  try {
    const value = JSON.parse(localStorage.getItem(key(workspace)) ?? "null")

    return valid(value) ? value : null
  } catch {
    return null
  }
}

export function rememberLocation(
  workspace: string,
  path: string,
  line: number,
) {
  if (!valid({ path, line })) return

  try {
    const items = recentLocations(workspace)

    const previous = items.find((item) => item.path === path)

    const next = [
      { path, line, pinned: previous?.pinned === true },
      ...items.filter((item) => item.path !== path),
    ]

    let unpinned = 0

    localStorage.setItem(
      listKey(workspace),
      JSON.stringify(
        next.filter((item) => item.pinned || ++unpinned <= 20).slice(0, 40),
      ),
    )

    localStorage.setItem(key(workspace), JSON.stringify({ path, line }))
  } catch {
    /* Optional metadata; never document content. */
  }
}

export function recentLocations(workspace: string): Location[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(listKey(workspace)) ?? "[]",
    )

    return Array.isArray(stored) ? stored.filter(valid).slice(0, 40) : []
  } catch {
    return []
  }
}

export function togglePinned(workspace: string, path: string) {
  const items = recentLocations(workspace)

  const entry = items.find((item) => item.path === path)

  if (!entry) return

  if (!entry.pinned && items.filter((item) => item.pinned).length >= 20)
    throw new Error("You can pin up to 20 documents. Unpin one first.")

  localStorage.setItem(
    listKey(workspace),
    JSON.stringify(
      items.map((item) =>
        item.path === path ? { ...item, pinned: !item.pinned } : item,
      ),
    ),
  )
}

export function renameLocation(
  workspace: string,
  source: string,
  destination: string,
) {
  try {
    const items = recentLocations(workspace)

    const before = items.find((item) => item.path === source)

    localStorage.setItem(
      listKey(workspace),
      JSON.stringify(
        items.filter(
          (item) => item.path !== source && item.path !== destination,
        ),
      ),
    )

    rememberLocation(workspace, destination, before?.line ?? 1)

    if (before?.pinned) togglePinned(workspace, destination)
  } catch {
    /* Optional navigation metadata. */
  }
}
