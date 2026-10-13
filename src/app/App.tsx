import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EditorView } from "@codemirror/view";
import { openSearchPanel } from "@codemirror/search";
import DocumentSession, { type SessionState } from "../core/document-session";
import { errorMessage, type WorkspaceInfo } from "../core/workspace";
import { isDesktop, workspaceAdapter as adapter } from "../platform";
import MarkdownEditor from "../features/editor/MarkdownEditor";
import ReadingPreview from "../features/editor/ReadingPreview";
import FileTree from "../features/workspace/FileTree";
import CreateDialog from "../features/workspace/CreateDialog";
import { lastLocation, recentLocations, rememberLocation, renameLocation, togglePinned } from "../features/workspace/recent";
import RenameDialog from "../features/workspace/RenameDialog";
import RecentDocuments from "../features/workspace/RecentDocuments";
import WorkspaceDialog from "../features/workspace/WorkspaceDialog";
import CommandPalette, { type Command } from "../features/editor/CommandPalette";
import GoToLineDialog from "../features/editor/GoToLineDialog";
import { foldAll, unfoldAll } from "@codemirror/language";
import SettingsDialog from "../features/settings/SettingsDialog";
import { readSettings, saveSettings, type Settings } from "../features/settings/settings";
import SearchDialog from "../features/search/SearchDialog";
import HistoryDialog from "../features/history/HistoryDialog";
import RecoveryPrompt from "../features/history/RecoveryPrompt";
import useAnalysis from "../features/outline/useAnalysis";
import Dialog from "../components/Dialog";
import "./app.css";

const empty: SessionState = { path: "", status: "saved", error: "", revision: 0, generation: 0, dirty: false, lines: 0, recoveryPending: false };
const subscribeEmpty = () => () => {};
type Modal = "settings" | "search" | "file" | "directory" | "history" | "commands" | "workspaces" | "line" | "rename" | null;

export default function App() {
  const [settings, setSettings] = useState(readSettings)

  const [workspace, setWorkspace] = useState<WorkspaceInfo | null>(null)

  const [recentWorkspaces, setRecentWorkspaces] = useState<WorkspaceInfo[]>([])

  const [, setRecentRefresh] = useState(0)

  const [session, setSession] = useState<DocumentSession | null>(null)

  const sessionRef = useRef<DocumentSession | null>(null)

  const state = useSyncExternalStore(
    session?.subscribe ?? subscribeEmpty,
    session?.getSnapshot ?? (() => empty),
  )

  const [modal, setModal] = useState<Modal>(null)

  const [refresh, setRefresh] = useState(0)

  const [busy, setBusy] = useState(false)

  const operation = useRef(false)

  const [message, setMessage] = useState("")

  const [focus, setFocus] = useState(false)

  const [filter, setFilter] = useState("")

  const [preview, setPreview] = useState<{
    text: string
    firstLine: number
  } | null>(null)

  const editor = useRef<EditorView | null>(null)

  const pendingLine = useRef<number | null>(null)

  const analysis = useAnalysis(session, state.revision)

  const updateSettings = useCallback((value: Settings) => {
    setSettings(value);
    try { saveSettings(value); } catch { setMessage("Preferences could not be saved in this profile. Your documents are unaffected."); }
  }, []);
  useEffect(() => { session?.configure(settings.autoSave); }, [session, settings.autoSave]);
  const settle = async () => {
    const active = sessionRef.current;
    if (!active?.getSnapshot().dirty) return true;
    if (await active.flush()) return true;
    setMessage("Your edits could not be saved. Resolve the conflict or export a copy before switching.");
    return false;
  };
  const remember = () => {
    const active = sessionRef.current; const view = editor.current;
    if (workspace && active) rememberLocation(workspace.key, active.path, view ? view.state.doc.lineAt(view.state.selection.main.head).number : 1);
  };
  const run = async (action: () => Promise<void>) => {
    if (operation.current) return;
    operation.current = true; setBusy(true);
    try { await action(); } catch (error) { setMessage(errorMessage(error)); }
    finally { operation.current = false; setBusy(false); }
  };
  const jump = (line: number) => {
    const view = editor.current; if (!view) { pendingLine.current = line; return; }
    const position = view.state.doc.line(Math.max(1, Math.min(line, view.state.doc.lines))).from;
    view.dispatch({ selection: { anchor: position }, effects: EditorView.scrollIntoView(position, { y: "start" }) }); view.focus();
  };
  const openDocument = (path: string, line?: number) => void run(async () => {
    if (sessionRef.current?.path === path) { if (line) jump(line); return; }
    if (!await settle()) return;
    remember();
    const next = await DocumentSession.open(adapter, path);
    sessionRef.current?.dispose(); sessionRef.current = next;
    pendingLine.current = line ?? null; setSession(next); setMessage("");
  });
  const chooseFolder = () => void run(async () => {
    if (!await settle()) return;
    remember();
    const selected = await adapter.choose(); if (!selected) return;
    sessionRef.current?.dispose(); sessionRef.current = null; setSession(null);
    setWorkspace(selected); setRefresh(value => value + 1); setMessage("");
    const previous = lastLocation(selected.key);
    if (previous) {
      try {
        const next = await DocumentSession.open(adapter, previous.path);
        sessionRef.current = next; pendingLine.current = previous.line; setSession(next);
      } catch { setMessage("Workspace opened. The previously used file is unavailable; choose another file from the Index."); }
    }
  });
  const reload = () => void run(async () => {
    const active = sessionRef.current; if (!active) return;
    await active.pauseWrites();
    if (active.getSnapshot().dirty && !window.confirm("Discard the editor's unsaved changes and reload the disk version? Export a copy first if you need both versions.")) { active.configure(settings.autoSave); return; }
    const next = await DocumentSession.open(adapter, active.path);
    active.dispose(); sessionRef.current = next; setSession(next); setMessage("");
  });
  const exportText = (text: string) => {
    const active = sessionRef.current; if (!active) return;
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = active.path.split("/").pop()!.replace(/\.(md|markdown)$/i, "-recovery.md"); link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Recovery download requested. Confirm it reached your downloads before discarding edits.");
  };
  const exportCopy = () => { if (sessionRef.current) exportText(sessionRef.current.serialize()); };
  const showPreview = () => {
    if (!session) return;
    const doc = session.text;
    const anchor = editor.current?.state.selection.main.head ?? 0;
    const first = doc.lineAt(Math.min(anchor, doc.length));
    const last = doc.line(Math.min(doc.lines, first.number + 200));
    setPreview({ firstLine: first.number, text: doc.sliceString(first.from, Math.min(last.to, first.from + 30000)) });
  };
  useEffect(() => {
    session?.configure(settings.autoSave)
  }, [session, settings.autoSave])

  const settle = async () => {
    const active = sessionRef.current

    if (!active) return true

    if (await active.flush()) return true

    setMessage(
      "Your edits could not be saved. Resolve the conflict or export a copy before switching.",
    )

    return false
  }

  const remember = () => {
    const active = sessionRef.current
    const view = editor.current

    if (workspace && active)
      rememberLocation(
        workspace.key,
        active.path,
        view ? view.state.doc.lineAt(view.state.selection.main.head).number : 1,
      )
  }

  const run = async (action: () => Promise<void>) => {
    if (operation.current) return

    operation.current = true
    setBusy(true)

    try {
      await action()
    } catch (error) {
      setMessage(errorMessage(error))
    } finally {
      operation.current = false
      setBusy(false)
    }
  }

  const jump = (line: number) => {
    const view = editor.current
    if (!view) {
      pendingLine.current = line
      return
    }

    const position = view.state.doc.line(
      Math.max(1, Math.min(line, view.state.doc.lines)),
    ).from

    view.dispatch({
      selection: { anchor: position },
      effects: EditorView.scrollIntoView(position, { y: "start" }),
    })
    view.focus()
  }

  const recoveryNotice = async (active: DocumentSession) => {
    try {
      const draft = (await adapter.revisions(active.path)).find(
        (item) => item.kind === "draft",
      )

      if (
        draft &&
        (await adapter.revision(active.path, draft.id)) !== active.serialize()
      )
        setMessage(
          "A recovery draft differs from this file. Open Recovery to preview it before you continue writing.",
        )
    } catch {
      setMessage("This file opened, but recovery copies could not be checked.")
    }
  }

  const openDocument = (path: string, line?: number) =>
    void run(async () => {
      if (sessionRef.current?.path === path) {
        if (line) jump(line)
        return
      }

      if (!(await settle())) return

      remember()

      const next = new DocumentSession(adapter, path, await adapter.read(path))

      sessionRef.current?.dispose()
      sessionRef.current = next

      const location = workspace
        ? recentLocations(workspace.key).find((item) => item.path === path)
        : undefined

      pendingLine.current = line ?? location?.line ?? 1

      if (workspace) rememberLocation(workspace.key, path, pendingLine.current)

      setSession(next)
      setMessage("")

      await recoveryNotice(next)
    })

  const chooseFolder = (key?: string) =>
    void run(async () => {
      if (!(await settle())) return

      remember()

      const selected =
        key && adapter.reopen
          ? await adapter.reopen(key)
          : await adapter.choose()
      if (!selected) return

      setModal(null)

      sessionRef.current?.dispose()
      sessionRef.current = null
      setSession(null)

      setWorkspace(selected)
      setRefresh((value) => value + 1)
      setMessage("")

      if (adapter.recent) setRecentWorkspaces(await adapter.recent())

      const previous = lastLocation(selected.key)

      if (previous) {
        try {
          const next = new DocumentSession(
            adapter,
            previous.path,
            await adapter.read(previous.path),
          )

          sessionRef.current = next
          pendingLine.current = previous.line
          setSession(next)

          rememberLocation(selected.key, previous.path, previous.line)

          await recoveryNotice(next)
        } catch {
          setMessage(
            "Workspace opened. The previously used file is unavailable; choose another file from the Index.",
          )
        }
      }
    })

  const reload = () =>
    void run(async () => {
      const active = sessionRef.current
      if (!active) return

      await active.pauseWrites()

      if (
        active.getSnapshot().dirty &&
        !window.confirm(
          "Discard the editor's unsaved changes and reload the disk version? Export a copy first if you need both versions.",
        )
      ) {
        active.configure(settings.autoSave)
        return
      }

      try {
        const next = new DocumentSession(
          adapter,
          active.path,
          await adapter.read(active.path),
        )

        pendingLine.current = editor.current
          ? editor.current.state.doc.lineAt(
              editor.current.state.selection.main.head,
            ).number
          : 1

        active.dispose()
        sessionRef.current = next
        setSession(next)
        setMessage("")
      } catch (error) {
        active.configure(settings.autoSave)
        throw error
      }
    })

  const renameDocument = (destination: string) =>
    void run(async () => {
      const active = sessionRef.current

      if (!active || !workspace || !adapter.rename) return

      setMessage("")

      if (!(await settle())) return

      const line = editor.current
        ? editor.current.state.doc.lineAt(
            editor.current.state.selection.main.head,
          ).number
        : 1

      const snapshot = await adapter.rename(
        active.path,
        destination,
        active.version,
      )

      const next = new DocumentSession(adapter, destination, snapshot)

      renameLocation(workspace.key, active.path, destination)

      rememberLocation(workspace.key, destination, line)

      active.dispose()
      sessionRef.current = next
      pendingLine.current = line

      setSession(next)
      setRefresh((n) => n + 1)
      setModal(null)
      setMessage(
        `Moved to ${destination}. Links in other documents were not changed.`,
      )
    })

  const exportCopy = () => {
    const active = sessionRef.current
    if (!active) return

    if (adapter.exportCopy) {
      void run(async () => {
        if (await adapter.exportCopy!(active.path, active.serialize()))
          setMessage("Exported a Markdown copy.")
      })
      return
    }

    const url = URL.createObjectURL(
      new Blob([active.serialize()], { type: "text/markdown;charset=utf-8" }),
    )

    const link = document.createElement("a")
    link.href = url
    link.download = active.path
      .split("/")
      .pop()!
      .replace(/\.(md|markdown)$/i, "-recovery.md")
    link.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)

    setMessage(
      "Recovery download requested. Confirm it reached your downloads before discarding edits.",
    )
  }

  const showPreview = () => {
    if (!session) return

    const doc = session.text

    const anchor = editor.current?.state.selection.main.head ?? 0

    const first = doc.lineAt(Math.min(anchor, doc.length))

    const last = doc.line(Math.min(doc.lines, first.number + 200))

    setPreview({
      firstLine: first.number,
      text: doc.sliceString(first.from, Math.min(last.to, first.from + 30000)),
    })
  }

  useEffect(() => {
    if (!workspace || !session) return

    const savePosition = () => {
      const view = editor.current

      rememberLocation(
        workspace.key,
        session.path,
        view ? view.state.doc.lineAt(view.state.selection.main.head).number : 1,
      )
    }

    const timer = window.setInterval(savePosition, 15000)

    window.addEventListener("pagehide", savePosition)

    return () => {
      clearInterval(timer)
      window.removeEventListener("pagehide", savePosition)
    }
  }, [workspace, session])

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (sessionRef.current?.getSnapshot().dirty) {
        event.preventDefault()
        event.returnValue = ""
      }
    }

    const onFocus = () => {
      if (!operation.current) void sessionRef.current?.inspectExternal()
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") onFocus()
    }, 5000)

    window.addEventListener("beforeunload", beforeUnload)
    window.addEventListener("focus", onFocus)

    return () => {
      clearInterval(timer)
      window.removeEventListener("beforeunload", beforeUnload)
      window.removeEventListener("focus", onFocus)
    }
  }, [])

  useEffect(() => {
    if (!isDesktop) return

    let canceled = false
    let unlisten: (() => void) | undefined

    void import("@tauri-apps/api/window")
      .then(async ({ getCurrentWindow }) => {
        const current = getCurrentWindow()

        const stop = await current.onCloseRequested(async (event) => {
          event.preventDefault()

          if (operation.current) return

          operation.current = true
          setBusy(true)

          try {
            const active = sessionRef.current
            const view = editor.current

            const currentWorkspace = workspaceRef.current

            if (active && currentWorkspace)
              rememberLocation(
                currentWorkspace.key,
                active.path,
                view
                  ? view.state.doc.lineAt(view.state.selection.main.head).number
                  : 1,
              )

            if (!active || (await active.flush())) await current.destroy()
            else
              setMessage(
                "Kora stayed open because saving failed. Resolve the conflict or export your changes.",
              )
          } catch (error) {
            setMessage(errorMessage(error))
          } finally {
            operation.current = false
            setBusy(false)
          }
        })

        if (canceled) stop()
        else unlisten = stop
      })
      .catch((e) =>
        setMessage(
          `Desktop close protection could not start: ${errorMessage(e)}`,
        ),
      )

    return () => {
      canceled = true
      unlisten?.()
    }
  }, [])

  const workspaceRef = useRef(workspace)
  workspaceRef.current = workspace

  const actions = useRef({ chooseFolder, openDocument })
  actions.current = { chooseFolder, openDocument }

  useEffect(() => {
    let active = true

    if (adapter.recent)
      void adapter
        .recent()
        .then((items) => {
          if (!active) return

          setRecentWorkspaces(items)

          if (readSettings().reopenLast && items[0])
            actions.current.chooseFolder(items[0].key)
        })
        .catch((error) => {
          if (active)
            setMessage(
              `Recent folders could not be loaded: ${errorMessage(error)}`,
            )
        })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (sessionRef.current?.getSnapshot().recoveryPending) return;

      if (event.key === "Escape") {
        if (!modal && !preview) setFocus(false)
        return
      }

      if (modal || preview || operation.current) return

      if (!event.ctrlKey && !event.metaKey) return

      const key = event.key.toLowerCase()

      if (key === "s") {
        event.preventDefault()
        void sessionRef.current?.save()
      }

      if (key === "o") {
        event.preventDefault()
        actions.current.chooseFolder()
      }

      if (key === "k") {
        event.preventDefault()
        setModal("commands")
      }

      if (key === "p") {
        event.preventDefault()
        if (workspace) setModal("search")
      }

      if (key === "n") {
        event.preventDefault()
        if (workspace) setModal("file")
      }

      if (key === "g") {
        event.preventDefault()
        if (sessionRef.current) setModal("line")
      }

      if (key === "f" && event.shiftKey) {
        event.preventDefault()
        setFocus((value) => !value)
      }
    }

    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [workspace, modal, preview])

    { label: "Writing preferences", action: () => setModal("settings") },

    { label: "Toggle focus mode", action: () => setFocus((value) => !value) },

    {
      label: "Recovery copies",
      action: () => setModal("history"),
      disabled: !session,
    },

    { label: "Export current text", action: exportCopy, disabled: !session },

    { label: "Preview from cursor", action: showPreview, disabled: !session },

    {
      label: "Go to line",
      shortcut: "Ctrl G",
      action: () => setModal("line"),
      disabled: !session,
    },

    {
      label: "Rename or move document",
      action: () => {
        setMessage("")
        setModal("rename")
      },
      disabled: !session || !adapter.rename,
    },

    {
      label: "Fold all headings",
      action: () => {
        if (editor.current) foldAll(editor.current)
      },
      disabled: !session,
    },

    {
      label: "Unfold all headings",
      action: () => {
        if (editor.current) unfoldAll(editor.current)
      },
      disabled: !session,
    },

    {
      label: "Toggle dark theme",
      action: () =>
        updateSettings({
          ...settings,
          theme: settings.theme === "dark" ? "light" : "dark",
        }),
    },

    {
      label: "Toggle line wrapping",
      action: () => updateSettings({ ...settings, wrap: !settings.wrap }),
    },

    {
      label: "Toggle Index",
      action: () =>
        updateSettings({ ...settings, indexOpen: !settings.indexOpen }),
    },

    {
      label: "Toggle Outline",
      action: () =>
        updateSettings({ ...settings, outlineOpen: !settings.outlineOpen }),
    },

    {
      label: "Pin or unpin this document",
      action: () => {
        if (session && workspace) {
          try {
            togglePinned(workspace.key, session.path)
            setRecentRefresh((n) => n + 1)
          } catch (error) {
            setMessage(errorMessage(error))
          }
        }
      },
      disabled: !session,
    },
  ]

  return (
    <div
      className={`kora-app ${settings.theme === "dark" ? "theme-dark" : ""}`}
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">K</span>Kora
        </div>
        <button
          className="workspace-switcher"
          disabled={busy}
          onClick={() =>
            adapter.recent ? setModal("workspaces") : chooseFolder()
          }
          title="Workspaces"
        >
          {workspace?.name ?? "Open folder"} ▾
        </button>
        <div className="breadcrumb">
          <strong>{session?.path ?? "A place to think"}</strong>
        </div>
        <div className="topbar-actions">
          <button
            className="quiet-button"
            disabled={!workspace || busy}
            onClick={() => setModal("search")}
          >
            Search <kbd>Ctrl P</kbd>
          </button>
          <button
            className="quiet-button"
            onClick={() => setModal("commands")}
            title="Commands (Ctrl+K)"
          >
            Commands
          </button>
          <button className="quiet-button" onClick={() => setModal("settings")}>
            Settings
          </button>
        </div>
      </header>
      {(message || state.error) && (
        <div className="notice" role="status">
          <span>{state.error || message}</span>
          {session && (
            <>
              <button disabled={busy} onClick={reload}>
                Reload disk
              </button>
              <button onClick={exportCopy}>Export copy</button>
            </>
          )}
          {!state.error && (
            <button aria-label="Dismiss" onClick={() => setMessage("")}>
              ×
            </button>
          )}
        </div>
      )}
      <div className="kora-workspace">
        {!focus && settings.indexOpen && (
          <aside className="kora-index">
            <div className="panel-header">
              <div>
                <span className="panel-eyebrow">Workspace</span>
                <strong>Index</strong>
              </div>
              <button
                className="quiet-button"
                onClick={() =>
                  updateSettings({ ...settings, indexOpen: false })
                }
                aria-label="Hide Index"
              >
                ×
              </button>
            </div>
            <div className="index-tools">
              <button
                disabled={!workspace || busy}
                onClick={() => setModal("file")}
              >
                + File
              </button>
              <button
                disabled={!workspace || busy}
                onClick={() => setModal("directory")}
              >
                + Folder
              </button>
              <button
                disabled={!workspace || busy}
                onClick={() => {
                  setRefresh((n) => n + 1)
                  void session?.inspectExternal()
                }}
              >
                Refresh
              </button>
            </div>
            <div className="kora-tree">
              {workspace ? (
                <>
                  <RecentDocuments
                    workspaceKey={workspace.key}
                    selected={session?.path ?? ""}
                    busy={busy}
                    onOpen={openDocument}
                    onChange={() => setRecentRefresh((n) => n + 1)}
                    onError={setMessage}
                  />
                  <h3 className="tree-section-title">Files</h3>
                  <FileTree
                    key={workspace.key}
                    adapter={adapter}
                    selected={session?.path ?? ""}
                    refresh={refresh}
                    locked={busy}
                    onOpen={openDocument}
                  />
                </>
              ) : (
                <p className="tree-hint">
                  Your existing folders and Markdown files appear here after you
                  open a workspace.
                </p>
              )}
            </div>
            <div className="sidebar-note">
              {adapter.mode === "desktop"
                ? "Local Markdown workspace"
                : "Browser folder access"}
            </div>
          </aside>
        )}
        <main className="kora-main">
          <div className="editor-toolbar">
            <div className="view-tabs">
              <button
                onClick={() =>
                  updateSettings({
                    ...settings,
                    indexOpen: !settings.indexOpen,
                  })
                }
              >
                Index
              </button>
              <button
                onClick={() =>
                  updateSettings({
                    ...settings,
                    outlineOpen: !settings.outlineOpen,
                  })
                }
              >
                Outline
              </button>
            </div>
            <div className="document-actions">
              <button
                className="quiet-button"
                disabled={!session}
                onClick={showPreview}
              >
                Preview
              </button>
              <button
                className="quiet-button"
                disabled={!session}
                onClick={() => {
                  if (editor.current) openSearchPanel(editor.current)
                }}
              >
                Find
              </button>
              <button
                className="quiet-button"
                disabled={!session || busy}
                onClick={() => setModal("history")}
              >
                Recovery
              </button>
              <button
                className="quiet-button"
                disabled={!session || !state.dirty || busy}
                onClick={() => void session?.save()}
              >
                Save
              </button>
              <button
                className="quiet-button"
                onClick={() => setFocus((value) => !value)}
              >
                {focus ? "Exit focus" : "Focus"}
              </button>
            </div>
          </div>
          {session ? (
            <MarkdownEditor
              session={session}
              settings={settings}
              generation={state.generation}
              locked={busy}
              onReady={(view) => {
                editor.current = view
                if (view && pendingLine.current !== null) {
                  const line = pendingLine.current
                  pendingLine.current = null
                  jump(line)
                }
              }}
            />
          ) : (
            <div className="welcome">
              <span className="welcome-kicker">YOUR WORDS, YOUR FILES</span>
              <h1>A place to think.</h1>
              <p>
                Open your Markdown folder and continue writing where you left
                off. Your files stay in their original location.
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() => chooseFolder()}
              >
                {busy ? "Opening…" : "Open a folder"}
              </button>
              {recentWorkspaces.length > 0 && (
                <div className="welcome-recents">
                  <h3>Continue writing</h3>
                  {recentWorkspaces.slice(0, 3).map((item) => (
                    <button
                      key={item.key}
                      disabled={busy}
                      onClick={() => chooseFolder(item.key)}
                    >
                      {item.name} →
                    </button>
                  ))}
                </div>
              )}
              <p className="welcome-detail">
                Source editing · Outline · Local recovery
                <br />
                No account or AI required.
              </p>
              <p className="implementation-note">
                Development preview. Start with a copy of your writing folder
                while we verify everyday use.
              </p>
            </div>
          )}
          <footer className="statusbar">
            <span>
              {busy
                ? "Working…"
                : session
                  ? ({
                      saved: "Saved to local file",
                      dirty: "Unsaved changes",
                      saving: "Saving…",
                      error: "Save needs attention",
                      conflict: "External change detected",
                      "read-only": "Read-only",
                    } as const)[state.status]
                  : "No document open"}
            </span>
            <span>
              {session
                ? `${analysis.words.toLocaleString()} words · ${state.lines.toLocaleString()} lines`
                : "Markdown"}
            </span>
            <span>
              {session?.format.newline === "\r\n"
                ? "CRLF"
                : session?.format.newline === "\r"
                  ? "CR"
                  : "LF"}{" "}
              · UTF-8
            </span>
            <span>{settings.autoSave ? "Autosave on" : "Manual save"}</span>
          </footer>
        </main>
        {!focus && settings.outlineOpen && (
          <aside className="kora-outline">
            <div className="panel-header">
              <div>
                <span className="panel-eyebrow">This document</span>
                <strong>Outline</strong>
              </div>
              <button
                className="quiet-button"
                onClick={() =>
                  updateSettings({ ...settings, outlineOpen: false })
                }
                aria-label="Hide Outline"
              >
                ×
              </button>
            </div>
            <input
              className="heading-filter"
              aria-label="Filter headings"
              value={filter}
              placeholder="Filter headings…"
              onChange={(e) => setFilter(e.target.value)}
            />
            <div className="kora-headings">
              {headings.slice(0, 500).map((item) => (
                <button
                  key={item.line}
                  onClick={() => jump(item.line)}
                  style={{ paddingLeft: 14 + (item.depth - 1) * 12 }}
                >
                  {item.title}
                </button>
              ))}
              {!headings.length && (
                <p className="tree-hint">
                  Markdown headings form your document's outline.
                </p>
              )}
              {(headings.length > 500 || analysis.truncated) && (
                <p className="tree-hint">
                  Showing up to 500 matching headings. Filter to narrow the
                  list.
                </p>
              )}
            </div>
            <div className="sidebar-note">
              {analysis.headings.length} headings · updated after a pause
            </div>
          </aside>
        )}
      </div>
    </header>
    {(message || state.error) && <div className="notice" role="status"><span>{state.error || message}</span>{session && <><button disabled={busy} onClick={reload}>Reload disk</button><button onClick={exportCopy}>Export copy</button></>}{!state.error && <button aria-label="Dismiss" onClick={() => setMessage("")}>×</button>}</div>}
    <div className="kora-workspace">
      {!focus && settings.indexOpen && <aside className="kora-index">
        <div className="panel-header"><div><span className="panel-eyebrow">Workspace</span><strong>Index</strong></div><button className="quiet-button" onClick={() => updateSettings({ ...settings, indexOpen: false })} aria-label="Hide Index">×</button></div>
        <div className="index-tools"><button disabled={!workspace || busy} onClick={() => setModal("file")}>+ File</button><button disabled={!workspace || busy} onClick={() => setModal("directory")}>+ Folder</button><button disabled={!workspace || busy} onClick={() => { setRefresh(n => n + 1); void session?.inspectExternal(); }}>Refresh</button></div>
        <div className="kora-tree">{workspace ? <FileTree key={workspace.key} adapter={adapter} selected={session?.path ?? ""} refresh={refresh} locked={busy} onOpen={openDocument} /> : <p className="tree-hint">Your existing folders and Markdown files appear here after you open a workspace.</p>}</div>
        <div className="sidebar-note">{adapter.mode === "desktop" ? "Local Markdown workspace" : "Browser folder access"}</div>
      </aside>}
      <main className="kora-main">
        <div className="editor-toolbar"><div className="view-tabs"><button onClick={() => updateSettings({ ...settings, indexOpen: !settings.indexOpen })}>Index</button><button onClick={() => updateSettings({ ...settings, outlineOpen: !settings.outlineOpen })}>Outline</button></div><div className="document-actions"><button className="quiet-button" disabled={!session} onClick={showPreview}>Preview</button><button className="quiet-button" disabled={!session} onClick={() => { if (editor.current) openSearchPanel(editor.current); }}>Find</button><button className="quiet-button" disabled={!session || busy} onClick={() => setModal("history")}>Recovery</button><button className="quiet-button" disabled={!session || !state.dirty || busy} onClick={() => void session?.save()}>Save</button><button className="quiet-button" onClick={() => setFocus(value => !value)}>{focus ? "Exit focus" : "Focus"}</button></div></div>
        {session ? <MarkdownEditor session={session} settings={settings} generation={state.generation} locked={busy || state.recoveryPending} onReady={view => { editor.current = view; if (view && pendingLine.current !== null) { const line = pendingLine.current; pendingLine.current = null; jump(line); } }} /> : <div className="welcome"><span className="welcome-kicker">YOUR WORDS, YOUR FILES</span><h1>A place to think.</h1><p>Open your Markdown folder and continue writing where you left off. Your files stay in their original location.</p><button className="primary" disabled={busy} onClick={chooseFolder}>{busy ? "Opening…" : "Open a folder"}</button><p className="welcome-detail">Source editing · Outline · Local recovery<br />No account or AI required.</p><p className="implementation-note">Early implementation. Saving and recovery have not yet been tested. Start with a copy of your writing folder.</p></div>}
        <footer className="statusbar"><span>{busy ? "Working…" : session ? ({ saved: "Saved to local file", dirty: "Unsaved changes", saving: "Saving…", error: "Save needs attention", conflict: "External change detected", "read-only": "Read-only" } as const)[state.status] : "No document open"}</span><span>{session ? `${analysis.words.toLocaleString()} words · ${state.lines.toLocaleString()} lines` : "Markdown"}</span><span>{session?.format.newline === "\r\n" ? "CRLF" : session?.format.newline === "\r" ? "CR" : "LF"} · UTF-8</span><span>{settings.autoSave ? "Autosave on" : "Manual save"}</span></footer>
      </main>
      {!focus && settings.outlineOpen && <aside className="kora-outline"><div className="panel-header"><div><span className="panel-eyebrow">This document</span><strong>Outline</strong></div><button className="quiet-button" onClick={() => updateSettings({ ...settings, outlineOpen: false })} aria-label="Hide Outline">×</button></div><input className="heading-filter" aria-label="Filter headings" value={filter} placeholder="Filter headings…" onChange={e => setFilter(e.target.value)} /><div className="kora-headings">{headings.slice(0, 500).map(item => <button key={item.line} onClick={() => jump(item.line)} style={{ paddingLeft: 14 + (item.depth - 1) * 12 }}>{item.title}</button>)}{!headings.length && <p className="tree-hint">Markdown headings form your document's outline.</p>}{(headings.length > 500 || analysis.truncated) && <p className="tree-hint">Showing up to 500 matching headings. Filter to narrow the list.</p>}</div><div className="sidebar-note">{analysis.headings.length} headings · updated after a pause</div></aside>}
    </div>
    {modal === "settings" && <SettingsDialog settings={settings} onChange={updateSettings} onClose={() => setModal(null)} />}
    {session && state.recoveryPending && <RecoveryPrompt session={session} onExport={exportText} onResolve={useDraft => {
      session.resolveRecovery(useDraft);
      if (useDraft) { updateSettings({ ...settings, autoSave: false }); setMessage("Draft loaded. Review it, then save explicitly. Autosave is paused."); }
    }} />}
    {preview && <ReadingPreview {...preview} onClose={() => setPreview(null)} />}
    {modal === "search" && workspace && <SearchDialog adapter={adapter} onOpen={openDocument} onClose={() => setModal(null)} />}
    {(modal === "file" || modal === "directory") && workspace && <CreateDialog adapter={adapter} kind={modal} onCreated={path => { setRefresh(n => n + 1); if (modal === "file") openDocument(path); }} onClose={() => setModal(null)} />}
    {modal === "history" && session && <HistoryDialog session={session} onClose={() => setModal(null)} onRestore={text => { void run(async () => { await session.pauseWrites(); if (session.getSnapshot().dirty && !window.confirm("Replace unsaved editor text with this recovery copy? Export your current text first if needed.")) { session.configure(settings.autoSave); return; } updateSettings({ ...settings, autoSave: false }); session.restore(text); setModal(null); setMessage("Recovery copy loaded. Review it, then save explicitly. Autosave is paused."); }); }} />}
    {modal === "commands" && <CommandPalette commands={commands.map(command => ({ ...command, disabled: busy || command.disabled }))} onClose={() => setModal(null)} />}
    {modal === "line" && session && <GoToLineDialog lines={state.lines} onJump={jump} onClose={() => setModal(null)} />}
    {modal === "rename" && session && <RenameDialog path={session.path} busy={busy} externalError={message} onRename={renameDocument} onClose={() => setModal(null)} />}
    {modal === "workspaces" && <WorkspaceDialog items={recentWorkspaces} busy={busy} onChoose={() => chooseFolder()} onOpen={chooseFolder} onForget={(key) => { void run(async () => { await adapter.forget?.(key); setRecentWorkspaces(await adapter.recent!()); }); }} onClose={() => setModal(null)} />}
  </div>;
}
