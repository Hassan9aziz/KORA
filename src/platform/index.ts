import BrowserWorkspace from "./browser"

import DesktopWorkspace from "./desktop"

import type { WorkspaceAdapter } from "../core/workspace"

export const isDesktop = "__TAURI_INTERNALS__" in window

export const workspaceAdapter: WorkspaceAdapter = isDesktop
  ? new DesktopWorkspace()
  : new BrowserWorkspace()
