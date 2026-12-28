# Gyro — app icons

The Gyro mark on a full-bleed `#16122F` Night Violet tile. OS-level corner masks are left to the platform — do not pre-round. Icons 16–32px use the compact favicon geometry so the mark stays legible; maskable icons use a deliberate safe-zone composition (~72% outer diameter, inside the 80% safe circle).

| File | Size | Purpose |
|---|---|---|
| `app-icon-1024.png`, `icon-1024.png` | 1024 | Master app icon / store listing (identical copies) |
| `icon-16.png` … `icon-96.png` | 16–96 | Desktop and small surfaces; 16–32px use the compact favicon geometry |
| `icon-128.png`, `icon-180.png`, `icon-192.png`, `icon-256.png`, `icon-348.png`, `icon-512.png` | 128–512 | Web, Android, PWA |
| `icon-maskable-192.png`, `icon-maskable-512.png` | 192 / 512 | Maskable PWA icons — mark inside 80% safe zone |
| `apple-touch-icon.png` | 180 | iOS add-to-home-screen (dark app icon, matches `../favicon/apple-touch-icon.png`) |
| `icon-192-light.png`, `icon-512-light.png` | 192 / 512 | Paper-surface PWA icons for light-first deployments |
| `icon-maskable-192-light.png`, `icon-maskable-512-light.png` | 192 / 512 | Paper-surface maskable icons for light-first deployments |

Favicons: `../favicon/favicon.svg`, `../favicon/favicon.ico`, `../favicon/favicon-16.png`–`../favicon/favicon-256.png`, `../favicon/apple-touch-icon.png`, `../favicon/safari-pinned-tab.svg`.
