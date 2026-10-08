interface Location { path: string; line: number }
const key = (workspace: string) => `kora.location.v1.${workspace}`;
export function lastLocation(workspace: string): Location | null {
  try {
    const value = JSON.parse(localStorage.getItem(key(workspace)) ?? "null");
    return value && typeof value.path === "string" && Number.isSafeInteger(value.line) && value.line > 0 ? value : null;
  } catch { return null; }
}
export function rememberLocation(workspace: string, path: string, line: number) {
  // Navigation metadata only; document content never goes into localStorage.
  try { localStorage.setItem(key(workspace), JSON.stringify({ path, line })); } catch { /* Optional convenience. */ }
}
