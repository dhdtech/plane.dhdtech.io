# Gyro — Typography

| Role | Family | Source |
|---|---|---|
| Display, headings, interface, body | Space Grotesk Variable | `../fonts/SpaceGrotesk-VF.woff2` |
| Metadata, IDs, timestamps, code, labels | Martian Mono Variable | `../fonts/MartianMono-VF.woff2` |

Both are self-hosted and OFL 1.1; licenses are in `../fonts/`.

## Scale

| Token | Size / line | Tracking | Weight | Family |
|---|---|---|---|---|
| `display-xl` | 72 / 76 | -0.035em | 600 | Space Grotesk |
| `display-l` | 56 / 60 | -0.03em | 600 | Space Grotesk |
| `h1` | 40 / 46 | -0.025em | 600 | Space Grotesk |
| `h2` | 32 / 38 | -0.02em | 600 | Space Grotesk |
| `h3` | 24 / 30 | -0.015em | 600 | Space Grotesk |
| `h4` | 20 / 26 | -0.01em | 600 | Space Grotesk |
| `title` | 18 / 24 | -0.005em | 600 | Space Grotesk |
| `body-lg` | 18 / 28 | 0 | 400 | Space Grotesk |
| `body` | 16 / 24 | 0 | 400 | Space Grotesk |
| `body-sm` | 14 / 20 | 0 | 400 | Space Grotesk |
| `caption` | 12 / 16 | 0 | 500 | Space Grotesk |
| `label` | 11 / 16 | +0.12em, uppercase | 500 | Martian Mono |
| `mono` | 13 / 20 | 0 | 500 | Martian Mono |
| `mono-sm` | 11 / 16 | +0.06em | 500 | Martian Mono |

## Rules

- **Sentence case** in UI and product copy; Martian Mono labels may be uppercase with tracking.
- **Measure:** body copy 65–75ch; prose max 72ch.
- **Maximum display size:** 72px on screen; 96px only for brand-book/OG covers.
- **Weights:** 300–700; use 600 for headings, 400 for body, 500 for controls and metadata.
- **Numbers:** use tabular figures in tables and counters where supported.
- **No gradient text, no outlined text, no decorative letter-spacing on body copy.**
- **Fallbacks:** `"Space Grotesk Variable", "Space Grotesk", "Inter Variable", ui-sans-serif, system-ui, sans-serif` and `"Martian Mono Variable", "Martian Mono", ui-monospace, SFMono-Regular, Menlo, monospace`.

Typography is generated from `../tokens/plane.tokens.json` into `../tokens/plane.tokens.css` (`--plane-type-*`), `../tokens/plane.tokens.ts`, `../tokens/plane.tailwind.css` (`--text-plane-*`) and `../tokens/contrast.json`. The brand-book specimens read their tracking, weight and size from these tokens.
