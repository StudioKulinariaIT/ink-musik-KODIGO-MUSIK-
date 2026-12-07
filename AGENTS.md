# AGENTS.md — INK MUSIK

## Project mission

Build **INK MUSIK**, a React Single Page Application focused exclusively on underground Techno. Follow `DESIGN.md` and the visual references in `references/` as the source of truth for product identity and interface decisions.

## Before making changes

1. Inspect the existing project and relevant files before editing.
2. Read `DESIGN.md`.
3. Inspect the relevant PNG reference in `references/` before implementing a screen or component.
4. Check `package.json` before adding, removing, or upgrading dependencies.
5. Preserve the existing Vite + React + pnpm setup unless a concrete technical reason requires a change.
6. Do not create a second project or replace the existing application scaffold.

## Reference files

- `references/ink_musik_inicio_png.png`
- `references/ink_musik_mi_biblioteca_png.png`
- `references/ink_musik_agregar_canci_n_png.png`

Treat these images as visual references, not as assets to render as full-page backgrounds. Recreate their interface using semantic React components and CSS.

## Technical conventions

- Use React with functional components and JavaScript ES modules.
- Use Vite as the development/build tool.
- Use pnpm for package management.
- Use `react-router-dom` for client-side routing when navigation is implemented. First check whether it is already installed; do not assume.
- Use reusable components and keep each component focused on one responsibility.
- Keep API communication in `services/`, reusable stateful logic in `hooks/`, shared application state in `context/` only when justified, and route-level screens in `pages/`.
- Keep global design tokens and shared styles centralized.
- Prefer clear, descriptive names and small, maintainable modules.
- Avoid unnecessary dependencies, abstractions, and empty placeholder files.
- Do not add TypeScript, a backend, a database, or a CSS framework unless explicitly requested.

## Product and UX rules

- Dark mode only; strictly monochromatic, following `DESIGN.md`.
- The product is exclusively for Techno and its subgenres.
- The intended shell has a persistent sidebar, routed main content, and persistent bottom player.
- The shell must adapt to desktop, tablet, and mobile layouts.
- All navigation and controls shown as interactive must work. Do not leave decorative buttons that imply functionality.
- Use accessible semantic HTML, keyboard-accessible controls, visible focus states, and useful labels.
- Provide loading, empty, and error states for asynchronous data.
- Do not claim that a song is playing unless audio playback has actually started successfully.

## Data and API integrity

- Audius is the planned primary music data provider, but do not integrate it until explicitly requested.
- Do not invent endpoint URLs, response fields, credentials, or API capabilities. Verify the current provider documentation when the integration stage begins.
- Do not expose private credentials or secrets in frontend code. Vite variables prefixed with `VITE_` are public to the browser and must never contain secrets.
- Keep provider-specific mapping inside the service layer so UI components do not depend directly on provider response shapes.
- Clearly distinguish API results from user-created/local entries and any demo fallback data.
- Filter for Techno using available metadata; do not silently relabel unrelated tracks as Techno.
- Respect provider terms for audio streaming, artwork, attribution, caching, and rate limits.

## Scope control

- Work only on the task explicitly requested in the current prompt.
- Do not implement future phases preemptively.
- Do not redesign approved screens without a clear instruction.
- Do not add unrelated features or broaden the product scope.
- If a requirement is ambiguous or conflicts with the existing project, explain the issue and ask before making a consequential change.

## Change safety

- Do not delete project files, assets, dependencies, or configuration unless they are confirmed unused and the current task explicitly permits cleanup.
- Do not edit `node_modules/`.
- Avoid unnecessary changes to `package.json`, `pnpm-lock.yaml`, `vite.config.js`, and ESLint configuration.
- Do not overwrite the reference PNGs or these instruction files.
- Keep changes limited and reviewable.

## Validation and reporting

After changes, run the relevant checks when available:

- `pnpm lint`
- `pnpm build`
- `pnpm dev` when runtime verification is relevant

Report:
1. What was inspected.
2. Which files were created or modified.
3. Dependencies added or changed, if any.
4. Commands/checks executed and their actual results.
5. Known limitations or remaining work.

Never claim a check passed unless it was actually run and passed.

## Current project stage

The initial architecture preparation has been completed. Do not repeat that work automatically. The next implementation task must be explicitly authorized by the user. At present, do not build screens, add routing, connect Audius, or implement playback unless the user requests that specific phase.
