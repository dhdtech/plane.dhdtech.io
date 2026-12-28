# Gyro favicons & web app metadata

Copy the `favicon/` and `app-icons/` folders to the site root so the absolute paths in `head-snippet.html` resolve.

| File | Purpose |
|---|---|
| `favicon.svg`, `favicon-transparent.svg` | SVG favicon (small mark geometry), with and without the Night Violet tile |
| `favicon.ico` | Multi-size ICO carrying 16/24/32/48/64/128/256px PNG frames |
| `favicon-16.png` … `favicon-256.png` | PNG favicons for browser and tooling fallbacks |
| `apple-touch-icon.png` | 180px dark app icon (matches `../app-icons/apple-touch-icon.png`) |
| `safari-pinned-tab.svg` | Monochrome Safari pinned-tab mask; tint with brand violet `#7C3AED` |
| `site.webmanifest` | Dark-default PWA manifest with any + maskable icons |
| `site-light.webmanifest` | Paper-surface PWA manifest for light-first deployments |
| `head-snippet.html` | Copy-ready head tags with media-specific `theme-color` |

The manifest icon paths are relative (`../app-icons/…`) so they work whether the kit is copied to the site root or served in place.
