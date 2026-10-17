# Desktop setup and launch

Checkpoint: 2026-10-16. Current builds, installation and installed-app checks passed; see CURRENT_STATE for the latest wrapping fallback and safety evidence. Older setup attempts below are historical.

## Current machine check — October 16

Rust/Cargo 1.99.0 (stable MSVC), Visual Studio Community 2026 C++ tools and Windows SDK 10.0.26100.0 are now detected. If Cargo is absent from an existing terminal's PATH, prepend `$env:USERPROFILE\.cargo\bin` for that terminal; a new terminal can also use the explicit executable path. Native tests (8), release packaging, installation and installed-app save/close/reopen plus durable-draft crash/read-only/moved/conflict checks passed. The safety checks also passed for local files under OneDrive. Kora 0.2.0 is installed at `%LOCALAPPDATA%\Kora\kora.exe`; the installer is at `%LOCALAPPDATA%\Kora\build-target\release\bundle\nsis\Kora_0.2.0_x64-setup.exe`. Cargo was added to the user PATH for future terminals. See CURRENT_STATE for remaining OS/failure cases and extreme-paragraph performance.

## Historical setup attempt — October 15

The tool versions and native package below are historical October 9 evidence. On the current host, Node 26.10.0 and the bundled pnpm 11.25.0 runner were observed. Current type check, frontend builds, 13 core tests and 6 headless Edge tests passed. Cargo was not available; Visual Studio Community 2026 was present without a detected C++ tools component or Windows SDK include directory. Install/finish Rust stable MSVC plus Visual Studio's **Desktop development with C++** workload before native checks. The owner has authorized verification; no new permission is required for these steps.

`pnpm-workspace.yaml` permits esbuild's required setup script. Run `pnpm rebuild esbuild` after dependency restoration if it was previously skipped. Browser tests simulate the desktop IPC boundary and do not replace Rust/native file checks.

## Already prepared

- JavaScript dependencies and Tauri CLI installed through pnpm; lockfile updated.
- Tauri Rust project, Windows packaging config, icons, restricted local-window capabilities.
- Separate desktop Vite config and bundled fonts.

## Installed on this machine

Node 24.21.0, pnpm 10.34.3, and Rust/cargo 1.99.0 are now installed. Rust uses stable-x86_64-pc-windows-msvc. Visual Studio 2022 Community C++ tools, Windows SDKs, and WebView2 are present. These tools successfully compiled and packaged Kora. The repository's .mise.toml still specifies Node 22; frontend checks passed with Node 22 and subsequently TypeScript/desktop frontend passed with the owner's Node 24 installation.

The owner authorized the first compile/build verification step on 2026-10-09. Runtime walkthroughs and performance checks remain outstanding.

## Verified frontend commands in the current checkout

Historical build path: `Z:\KORA repo ipc stf\KORA`. The October 15 source checkout is `F:\MY PROJECTS\KORA`; repeat authorized verification there before relying on the current source. During initial setup, Node was 20.18.0, pnpm was absent from PATH, and bundled Corepack failed signature validation. Temporary npm-exec tooling enabled the first checks before the owner installed the current tools. The default pnpm install hit a symlink permission error on Z:; a local C: store and hoisted copied dependencies succeeded without changing the lockfile.

```powershell
npm exec --yes --package=node@22 --package=pnpm@10.34.3 -- pnpm install --frozen-lockfile --store-dir "$env:LOCALAPPDATA/kora-pnpm-store" --node-linker=hoisted --package-import-method=copy
npm exec --yes --package=node@22 --package=pnpm@10.34.3 -- pnpm check:types
npm exec --yes --package=node@22 --package=pnpm@10.34.3 -- pnpm build
npm exec --yes --package=node@22 --package=pnpm@10.34.3 -- pnpm build:desktop
```

All three checks exited 0 with Node 22.23.3, pnpm 10.34.3, and Vite 8.0.5. The browser build reported a large-chunk warning; this is not a runtime performance measurement. Both builds write `dist`, so run them sequentially. After Rust installation, the same npm-exec prefix can run `pnpm desktop:package`.

## Native build and development commands

Run from the current repository root. Use a C: build target: the initial native compilation on Z: failed with Windows error 112 (no space), even though Z: reported free capacity. The C: retry succeeded.

```powershell
cd "F:\MY PROJECTS\KORA"
$env:CARGO_TARGET_DIR = Join-Path $env:LOCALAPPDATA 'Kora/build-target'
pnpm.cmd desktop
```

The desktop command starts its own loopback Vite instance on port 8444, separate from the existing Figma/browser server on 8443. Do not start duplicate servers on the same port.

For a Windows installer:

```powershell
$env:CARGO_TARGET_DIR = Join-Path $env:LOCALAPPDATA 'Kora/build-target'
pnpm.cmd desktop:package
```

The environment variable applies to the current terminal session. The successful build produced `%LOCALAPPDATA%\Kora\build-target\release\kora.exe` and `%LOCALAPPDATA%\Kora\build-target\release\bundle\nsis\Kora_0.1.0_x64-setup.exe` (2.68 MiB). This is an unsigned private development package; installation, launch, saving, and recovery remain unverified. No public hosting/store upload is part of these commands.

## Browser folder access

The normal app can also open a folder using Chromium's File System Access API. Use a supported browser such as Edge/Chrome in its own tab; an embedded preview may block selection. It must be a secure context such as localhost. A missing picker produces an explanatory error.

Select a copy of a Markdown folder. Subfolders load on expansion. Create file/folder, edit, search, and save are implemented in source but unverified. Reselecting the same folder reuses its recovery identity and last document/line. Browser site data removal removes browser recovery/preferences.

## Recovery and limitations

Desktop copies are under the platform app-data directory for `app.kora.desktop`, in `recovery/<workspace-hash>/<document-hash>/`. Browser copies are in IndexedDB `kora-recovery-v1`; folder identities are in `kora-workspaces-v1`. Source files are not copied wholesale or uploaded.

The UI keeps one draft and up to twenty pre-save versions per file. Recovery loads into the editor with autosave paused, allowing review before saving. Export copy requests a Markdown download; verify receipt before discarding an edit. Browser/native export behavior still requires evaluation.

OneDrive remains responsible for sync. Make the folder available offline where needed. Local save success does not mean cloud upload success. Do not simultaneously edit the same original file in several apps until conflict behavior is evaluated; the current checks do not eliminate every outside-writer race.

Native optional recent-folder reopening is now present in source. No automatic updater, signed release, rich-text round-trip support, destructive delete UI, plugins, AI, or mobile app is provided in this slice.
