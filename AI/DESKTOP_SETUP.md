# Desktop setup and launch

Checkpoint: 2026-10-08. Instructions only; no native build or app launch has been performed.

## Already prepared

- JavaScript dependencies and Tauri CLI installed through pnpm; lockfile updated.
- Tauri Rust project, Windows packaging config, icons, restricted local-window capabilities.
- Separate desktop Vite config and bundled fonts.

## Still needed on this machine

Rust/cargo were not on PATH during implementation. Before native development, install the Windows prerequisites described by [Tauri](https://tauri.app/start/prerequisites/): Rust with the MSVC toolchain, Microsoft C++ build tools/Windows SDK, and WebView2 runtime. Node and pnpm are already available. Exact native prerequisites still need inspection; do not assume every build component is absent or reinstall existing components blindly.

The owner permits dependency installation but has explicitly deferred tests/builds/launches. Installing prerequisites does not authorize running the app or compiler checks.

## Commands once checks/launches are authorized

Run from `F:\MY PROJECTS\KORA`:

```powershell
pnpm install
pnpm desktop
```

The desktop command starts its own loopback Vite instance on port 8444, separate from the existing Figma/browser server on 8443. Do not start duplicate servers on the same port.

For a Windows installer:

```powershell
pnpm desktop:package
```

Expected Tauri bundle output is under `src-tauri/target/release/bundle/`. This is an unsigned private development package unless signing is configured later; no installer currently exists. No public hosting/store upload is part of these commands.

## Browser folder access

The normal app can also open a folder using Chromium's File System Access API. Use a supported browser such as Edge/Chrome in its own tab; an embedded preview may block selection. It must be a secure context such as localhost. A missing picker produces an explanatory error.

Select a copy of a Markdown folder. Subfolders load on expansion. Create file/folder, edit, search, and save are implemented in source but unverified. Reselecting the same folder reuses its recovery identity and last document/line. Browser site data removal removes browser recovery/preferences.

## Recovery and limitations

Desktop copies are under the platform app-data directory for `app.kora.desktop`, in `recovery/<workspace-hash>/<document-hash>/`. Browser copies are in IndexedDB `kora-recovery-v1`; folder identities are in `kora-workspaces-v1`. Source files are not copied wholesale or uploaded.

The UI keeps one draft and up to twenty pre-save versions per file. Recovery loads into the editor with autosave paused, allowing review before saving. Export copy requests a Markdown download; verify receipt before discarding an edit. Browser/native export behavior still requires evaluation.

OneDrive remains responsible for sync. Make the folder available offline where needed. Local save success does not mean cloud upload success. Do not simultaneously edit the same original file in several apps until conflict behavior is evaluated; the current checks do not eliminate every outside-writer race.

No automatic updater, signed release, automatic folder reopening, rich-text round-trip support, rename/delete UI, plugins, AI, or mobile app is provided in this slice.
