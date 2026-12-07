# INK MUSIK — Design System

## 1. Product identity

- **Product:** INK MUSIK
- **Purpose:** Single Page Application for discovering and listening to underground Techno.
- **Audience and positioning:** A focused music experience inspired by underground electronic labels, industrial minimalism, brutalist architecture, and editorial precision.
- **Mode:** Dark mode only.
- **Visual principle:** Strictly monochromatic. Album artwork and track metadata are the visual focus.

## 2. Source of truth

Use these project references as the visual source of truth:

- `references/ink_musik_inicio_png.png` — Home page.
- `references/ink_musik_mi_biblioteca_png.png` — Music library.
- `references/ink_musik_agregar_canci_n_png.png` — Add-song form.

Before implementing or changing a screen, inspect the corresponding reference image. Match its layout, hierarchy, spacing, component proportions, and visual language as closely as practical.

This document defines shared tokens and behavior. The reference PNGs define the intended screen composition. Do not replace the references with a generic streaming template.

## 3. Color system

Use the following monochromatic palette. Prefer CSS custom properties in a shared stylesheet.

| Token | Value | Intended use |
|---|---|---|
| `--color-primary` | `#C8C5CA` | Primary controls and restrained emphasis |
| `--color-on-primary` | `#303033` | Text/icons on primary controls |
| `--color-primary-container` | `#18181B` | Selected or emphasized dark container |
| `--color-on-primary-container` | `#A8A6AA` | Content inside primary container |
| `--color-secondary` | `#C9C6C7` | Secondary interactive emphasis |
| `--color-secondary-container` | `#474648` | Secondary container |
| `--color-tertiary` | `#CBC6BD` | Restrained neutral tertiary detail |
| `--color-error` | `#FFB4AB` | Error states |
| `--color-background` | `#141313` | Main application background |
| `--color-surface` | `#141313` | Main surfaces |
| `--color-surface-lowest` | `#0E0E0E` | Sidebar and persistent player |
| `--color-surface-low` | `#1C1B1C` | Cards and raised rows |
| `--color-surface` | `#141313` | Main content surface |
| `--color-surface-container` | `#201F20` | Interactive containers |
| `--color-surface-container-high` | `#2B2A2A` | Higher-level containers |
| `--color-surface-container-highest` | `#353435` | Strongest neutral container |
| `--color-on-surface` | `#E5E2E1` | Primary text |
| `--color-on-surface-variant` | `#C8C5CB` | Secondary text and icons |
| `--color-outline` | `#919095` | Muted outlines and metadata |
| `--color-outline-variant` | `#47464B` | Hairline dividers and borders |

### Color restrictions

- Do not introduce saturated accent colors, neon, colored glows, or decorative gradients.
- Do not use pure `#000000` as a primary reading surface.
- Do not use glassmorphism or `backdrop-filter: blur()` as a visual effect.
- Keep contrast legible; muted metadata must remain readable.

## 4. Typography

Use three font families:

- **Alatsi:** display and major section headings.
- **Instrument Sans:** navigation, body copy, controls, labels, and track names.
- **Spline Sans Mono:** BPM, subgenre tags, timestamps, durations, and technical metadata.

Typography guidance:

| Role | Family | Size / line height |
|---|---|---|
| Display desktop | Alatsi | 56px / 60px |
| Display mobile | Alatsi | 32px / 36px |
| Headline large | Alatsi | 36px / 42px |
| Headline large mobile | Alatsi | 28px / 34px |
| Headline medium | Alatsi | 24px / 30px |
| Title large | Instrument Sans | 20px / 28px, weight 600 |
| Title medium | Instrument Sans | 16px / 24px, weight 600 |
| Body large | Instrument Sans | 16px / 24px |
| Body medium | Instrument Sans | 14px / 20px |
| Label medium | Spline Sans Mono | 12px / 16px |
| Label small | Spline Sans Mono | 11px / 16px |

Use `font-variant-numeric: tabular-nums` for durations, playback counters, timestamps, and BPM values. Load fonts reliably; provide sensible sans-serif/monospace fallbacks.

## 5. Layout and responsive behavior

### Desktop

- Persistent left sidebar: approximately 240px wide.
- Fluid main content area.
- Main horizontal page padding: approximately 32px.
- Section spacing: approximately 48px.
- Persistent bottom player: approximately 80px high.
- Sidebar and player use the darkest surface (`#0E0E0E`) and subtle top/right hairline borders.

### Tablet and mobile

- Collapse the desktop sidebar into a compact top bar and accessible slide-over navigation drawer.
- Reduce page margins and section spacing without making content cramped.
- Collapse multi-column grids to one or two columns depending on available width.
- Keep the player available in a compact bottom bar.
- Ensure the player does not cover page content; reserve appropriate bottom padding.
- Avoid horizontal overflow. Tables may use a deliberate compact layout or horizontal scrolling where appropriate.

Use a 4px / 8px spacing base scale:
`4px`, `8px`, `16px`, `24px`, `32px`, and `48px`.

## 6. Surfaces, borders, and shapes

- Establish hierarchy with tonal surface layering, not prominent drop shadows.
- Use 1px `--color-outline-variant` borders for subtle separators.
- Album artwork and category tiles should be square or nearly square, with 0–2px corner radius.
- Buttons, inputs, and interactive cards should use restrained 4px corners.
- Reserve pill shapes for circular play/pause controls and subtle filter chips.
- Avoid large rounded cards and bubbly visual language.

## 7. Motion and interaction

- Motion should feel crisp, mechanical, and restrained.
- Small hover/state transitions: approximately 120ms, `ease-out`.
- Surface entrance: approximately 220ms.
- Surface exit: approximately 150ms.
- Prefer opacity, color, and subtle transform changes.
- No bouncing, decorative looping animations, or exaggerated card lifts.
- Interactive elements must have visible hover, focus, active, and disabled states.

## 8. Content and language

- Interface language: Spanish.
- Preserve the hero phrase `ENTER THE UNDERGROUND`.
- Preserve international Techno subgenre names in English:
  - Hypnotic Techno
  - Industrial Techno
  - Raw Techno
  - Hard Techno
  - Minimal Techno
- Tone: direct, curated, underground, and restrained. Avoid exaggerated marketing copy.
- Use sentence case for general interface copy.
- Use uppercase, letter-spaced mono labels for subgenres, BPM, and technical metadata.

## 9. Music content rules

- INK MUSIK is exclusively focused on Techno and its subgenres.
- Do not intentionally display unrelated genres.
- Clearly distinguish live API data from local user-created entries or demo/fallback content.
- Never present invented tracks, artists, play counts, or metadata as verified API results.
- Album artwork should remain square and should not be distorted.
- Respect the source provider's playback, artwork, attribution, and API-use requirements.

## 10. Shared application shell

The intended application shell consists of:

1. Persistent desktop sidebar.
2. Main routed content area.
3. Persistent bottom music player.

On smaller screens, adapt the sidebar and player while preserving access to navigation and playback. The shell should be shared across routes rather than duplicated in each page.
