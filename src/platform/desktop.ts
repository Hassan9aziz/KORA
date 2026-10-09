import { invoke } from "@tauri-apps/api/core"

import type {
  Entry,
  FileSnapshot,
  Revision,
  WorkspaceAdapter,
  WorkspaceInfo,
} from "../core/workspace"

export default class DesktopWorkspace implements WorkspaceAdapter {
  readonly mode = "desktop" as const

  choose() {
    return invoke<WorkspaceInfo | null>("choose_workspace")
  }

  recent() {
    return invoke<WorkspaceInfo[]>("recent_workspaces")
  }

  reopen(key: string) {
    return invoke<WorkspaceInfo>("reopen_workspace", { key })
  }

  forget(key: string) {
    return invoke<void>("forget_workspace", { key })
  }

  exportCopy(path: string, text: string) {
    return invoke<boolean>("export_document_copy", { path, text })
  }

  rename(path: string, destination: string, expectedVersion: string) {
    return invoke<FileSnapshot>("rename_document", {
      path,
      destination,
      expectedVersion,
    })
  }

  list(path: string) {
    return invoke<Entry[]>("list_directory", { path })
  }

  read(path: string) {
    return invoke<FileSnapshot>("read_document", { path })
  }

  write(path: string, text: string, expectedVersion: string) {
    return invoke<string>("write_document", { path, text, expectedVersion })
  }

  create(path: string) {
    return invoke<void>("create_document", { path })
  }

  mkdir(path: string) {
    return invoke<void>("create_directory", { path })
  }

  draft(path: string, text: string) {
    return invoke<void>("save_draft", { path, text })
  }

  revisions(path: string) {
    return invoke<Revision[]>("list_revisions", { path })
  }

  revision(path: string, id: string) {
    return invoke<string>("read_revision", { path, id })
  }
}
