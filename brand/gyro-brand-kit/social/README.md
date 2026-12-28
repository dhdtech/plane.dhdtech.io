# Gyro — social preview images

All previews use the Gyro grid, Gyro mark and the Space Grotesk/Martian Mono lockup. Each network has a dark and a light variant; secondary metadata is 22px so it stays legible in 600px previews.

| Network | Size | Files |
|---|---|---|
| Open Graph (general) | 1200 × 630 | `og-1200x630.{svg,png}`, `og-1200x630-light.{svg,png}` |
| X / Twitter `summary_large_image` | 1200 × 675 | `x-1200x675.{svg,png}`, `x-1200x675-light.{svg,png}` |
| LinkedIn | 1200 × 627 | `linkedin-1200x627.{svg,png}`, `linkedin-1200x627-light.{svg,png}` |
| GitHub social preview | 1280 × 640 | `github-1280x640.{svg,png}`, `github-1280x640-light.{svg,png}` |

Copy `meta-tags.html` into the app `<head>` and replace `${SITE_URL}` with your production origin. Use the dark variant as the default; the light variant is for light-mode guides and press sheets.
