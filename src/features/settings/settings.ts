export interface Settings {
  theme: "light" | "dark"
  font: "serif" | "sans" | "mono"
  fontSize: number
  lineHeight: number
  width: number
  wrap: boolean
  autoSave: boolean
  lineNumbers: boolean
  indexOpen: boolean
  outlineOpen: boolean
  spellcheck: boolean
  reopenLast: boolean
}

export const defaults: Settings = {
  theme: "light",
  font: "serif",
  fontSize: 18,
  lineHeight: 1.8,
  width: 860,
  wrap: true,
  autoSave: true,
  lineNumbers: false,
  indexOpen: true,
  outlineOpen: true,
  spellcheck: false,
  reopenLast: false,
}

const bounded = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback

export function readSettings(): Settings {
  try {
    const stored = JSON.parse(localStorage.getItem("kora.settings.v1") ?? "{}")

    return {
      ...defaults,
      theme: stored.theme === "dark" ? "dark" : "light",
      font: ["serif", "sans", "mono"].includes(stored.font)
        ? stored.font
        : defaults.font,
      fontSize: bounded(stored.fontSize, 18, 12, 32),
      lineHeight: bounded(stored.lineHeight, 1.8, 1.2, 2.4),
      width: bounded(stored.width, 860, 480, 1600),
      ...Object.fromEntries(
        [
          "wrap",
          "autoSave",
          "lineNumbers",
          "indexOpen",
          "outlineOpen",
          "spellcheck",
          "reopenLast",
        ].map((key) => [
          key,
          typeof stored[key] === "boolean"
            ? stored[key]
            : defaults[(key as keyof Settings)],
        ]),
      ),
    }
  } catch {
    return { ...defaults }
  }
}

export function saveSettings(settings: Settings) {
  localStorage.setItem("kora.settings.v1", JSON.stringify(settings))
}
