/** Paths are relative to a user-selected workspace, never arbitrary system paths. */

export interface WorkspaceInfo {
  name: string
  key: string
}

export interface Entry {
  name: string
  path: string
  kind: "file" | "directory"
}

export interface FileSnapshot {
  text: string
  version: string
}

export interface Revision {
  id: string
  date: number
  kind: "before-save" | "draft"
}

export interface WorkspaceAdapter {
  readonly mode: "desktop" | "browser"

  choose(): Promise<WorkspaceInfo | null>

  recent?(): Promise<WorkspaceInfo[]>

  reopen?(key: string): Promise<WorkspaceInfo>

  forget?(key: string): Promise<void>

  exportCopy?(path: string, text: string): Promise<boolean>

  rename?(
    path: string,
    destination: string,
    expectedVersion: string,
  ): Promise<FileSnapshot>

  list(path: string): Promise<Entry[]>

  read(path: string): Promise<FileSnapshot>

  write(path: string, text: string, expectedVersion: string): Promise<string>

  create(path: string): Promise<void>

  mkdir(path: string): Promise<void>

  draft(path: string, text: string): Promise<void>

  revisions(path: string): Promise<Revision[]>

  revision(path: string, id: string): Promise<string>
}

export function relativePath(path: string): string {
  const parts = path.split("/")

  if (
    !path ||
    parts.some(
      (p) =>
        !p ||
        p === "." ||
        p === ".." ||
        /[\\:\x00-\x1f<>"|?*]/.test(p) ||
        /[. ]$/.test(p) ||
        /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p),
    )
  ) {
    throw new Error("Use a relative path with ordinary folder and file names.")
  }

  return parts.join("/")
}

export function markdownPath(path: string): string {
  const safe = relativePath(path)

  if (!/\.(md|markdown)$/i.test(safe))
    throw new Error("Choose a .md or .markdown file.")

  return safe
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
