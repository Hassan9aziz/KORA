import Dialog from "../../components/Dialog"

import type { Settings } from "./settings"

import { isDesktop } from "../../platform"

export default function SettingsDialog({
  settings,
  onChange,
  onClose,
}: {
  settings: Settings
  onChange(value: Settings): void
  onClose(): void
}) {
  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    onChange({ ...settings, [key]: value })

  return (
    <Dialog title="Writing preferences" onClose={onClose}>
      <div className="settings-form">
        <p>
          Appearance changes stay in Kora. They do not rewrite your Markdown
          files.
        </p>
        <label>
          Theme
          <select
            value={settings.theme}
            onChange={(e) =>
              update("theme", e.target.value as Settings["theme"])
            }
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label>
          Typeface
          <select
            value={settings.font}
            onChange={(e) => update("font", e.target.value as Settings["font"])}
          >
            <option value="serif">Source Serif</option>
            <option value="sans">DM Sans</option>
            <option value="mono">Monospace</option>
          </select>
        </label>
        <label>
          Font size · {settings.fontSize}px
          <input
            type="range"
            min="12"
            max="32"
            value={settings.fontSize}
            onChange={(e) => update("fontSize", Number(e.target.value))}
          />
        </label>
        <label>
          Line spacing · {settings.lineHeight}
          <input
            type="range"
            min="1.2"
            max="2.4"
            step="0.1"
            value={settings.lineHeight}
            onChange={(e) => update("lineHeight", Number(e.target.value))}
          />
        </label>
        <label>
          Writing width · {settings.width}px
          <input
            type="range"
            min="480"
            max="1600"
            step="20"
            value={settings.width}
            onChange={(e) => update("width", Number(e.target.value))}
          />
        </label>
        {([
          ["wrap", "Wrap long lines"],
          ["lineNumbers", "Show line numbers"],
          ["spellcheck", "Check spelling while writing"],
          ["autoSave", "Autosave after a pause"],
        ] as const).map(([key, label]) => (
          <label className="check-setting" key={key}>
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={(e) => update(key, e.target.checked)}
            />
            {label}
          </label>
        ))}
        {isDesktop && (
          <label className="check-setting">
            <input
              type="checkbox"
              checked={settings.reopenLast}
              onChange={(e) => update("reopenLast", e.target.checked)}
            />
            Reopen the last workspace on startup
          </label>
        )}
        <p>
          Recovery keeps the latest draft and up to 20 previous disk versions
          per file. Desktop copies live in Kora's local app-data folder; browser
          copies depend on this browser profile. They are not an independent
          off-device backup.
        </p>
      </div>
    </Dialog>
  )
}
