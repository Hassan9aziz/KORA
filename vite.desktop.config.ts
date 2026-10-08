import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// Desktop builds intentionally omit Figma preview/deployment plugins and injected scripts.
export default defineConfig({ plugins: [react(), tailwindcss(), { name: "kora-desktop-html", transformIndexHtml: html => html.replace("<!-- figma:lang -->", "en").replace("<!-- figma:title -->", "Kora") }], clearScreen: false, server: { host: "127.0.0.1", port: 8444, strictPort: true }, build: { target: "es2021" } });
