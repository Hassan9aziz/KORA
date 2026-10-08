import BrowserWorkspace from "./browser";
import DesktopWorkspace from "./desktop";
export const isDesktop = "__TAURI_INTERNALS__" in window;
export const workspaceAdapter = isDesktop ? new DesktopWorkspace() : new BrowserWorkspace();
