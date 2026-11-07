# Kora workspace guidance

Read [CURRENT.md](CURRENT.md) for the current portfolio alignment; historical implementation logs do not override newer explicit owner decisions.

Kora is a personal-first Markdown writing workspace with a future organized-knowledge network. Read AI/KORA_MASTER_CONTEXT.md for direction, AI/CURRENT_STATE.md for implementation evidence, and AI/FUTURE_IDEAS.md for the October 15 concepts and open proposals. The current implementation is the desktop/local writing foundation; public libraries, contextual collaboration and shared topics are future work.

Preserve ordinary Markdown files and the independently useful personal experience. Do not turn future concepts into implemented-feature claims or silently replace the local document model. Tests, builds, launches and deployments require owner authorization. The notes below retain browser scaffold details; use AI/ARCHITECTURE.md and current source for ownership when they differ.

## Development Server

A Vite browser development path exists (configured default port 8443). Do not assume a server is already running. Desktop setup and packaging instructions are in AI/DESKTOP_SETUP.md; recorded results are in AI/CURRENT_STATE.md.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

## Absurdity learning and language standard

Hassan owns this project within Absurdity, the parent umbrella for Kora, Circle, Jora, Jazab and Degree. Hassan and his brother Ali share a ChatGPT account; do not attribute one person's projects or preferences to the other.

- Write all authored project content in English: code identifiers, comments, explanations, documentation and developer-facing messages. Do not write Roman Urdu in project files.
- Make code teachable as it is written. Explain unfamiliar or complex statements line by line, beside the statement or immediately above it. Explain straightforward related statements as a short block.
- Introduce each substantial source file with its purpose, its callers/dependencies and its place in the data flow.
- Explain non-obvious functions: purpose, inputs, output, side effects, failure behavior and important assumptions. Define unfamiliar technical terms in plain English on first use.
- Explain why a choice exists and what could break if it changes, especially permissions, asynchronous work, persistence, recovery and state transitions.
- Keep examples concrete and comments close to the relevant code. Avoid comments that merely repeat an obvious assignment or closing brace.
- Update explanations with every behavior change. Never describe planned behavior, security guarantees or runtime verification that the code/evidence does not support.
- Keep tutorials and longer walkthroughs in LEARNING_GUIDE.md or a linked learning document; keep enough explanation beside the code to follow it without switching files.
- Do not insert comments into formats that prohibit them, such as JSON. Explain those settings in adjacent Markdown. Do not hand-edit generated files or lockfiles merely to add commentary.
- Preserve functional international-text coverage and user content. Where a source fixture needs non-English characters, represent them with Unicode escapes and explain the test in English; do not remove multilingual behavior to enforce an authoring-language rule.
- Apply this standard to every new or modified code section. Existing files without a completed explanation pass remain documentation work, not proof that the standard has already been applied everywhere.
