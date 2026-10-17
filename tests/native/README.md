# Installed-app safety checks

Run only with owner authorization and with Kora closed:

```powershell
node tests/native/safety.mjs
```

The check launches `%LOCALAPPDATA%\Kora\kora.exe`, uses real Tauri disk calls, writes a synthetic disposable Markdown file, and force-terminates only the launched process tree after its recovery draft has been confirmed on disk. Restarting uses a fresh WebView profile to establish that recovery comes from native app data rather than browser storage. It also checks read-only save failure, a moved file, explicit retries and external conflicts.

The script temporarily registers its test folder in the recent-workspace catalog and restores the previous catalog bytes in `finally`. It refuses to start if Kora is already running. Do not open a second Kora instance or run another native check concurrently. An interruption of the verification process itself can prevent cleanup; the printed temporary path identifies its disposable data. The WebView diagnostic port is bound to loopback for this run.

By default the fixture lives in the Windows temporary directory. To check local I/O inside the configured OneDrive folder:

```powershell
$env:KORA_TEST_ROOT = $env:OneDrive
node tests/native/safety.mjs
Remove-Item Env:KORA_TEST_ROOT
```

This creates new synthetic test files; it never opens existing writing. Files and recovery copies remain for evidence. Success in a OneDrive folder does not prove remote synchronization, cloud-only placeholder downloads, offline hydration, power-loss recovery, or preservation of keystrokes before the recovery debounce completes. Native OS folder/export dialogs are not automated here; the recent-folder catalog supplies the workspace.
