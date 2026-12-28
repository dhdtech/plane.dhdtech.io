# Gyro — Logo system

The logo is the Gyro mark + the outlined `GYRO` wordmark. Gyro uses the Gyro mark exclusively.

## Files

| Variant | SVG | PNG |
|---|---|---|
| Horizontal on dark background | `svg/gyro-logo-on-dark.svg` | `png/on-dark/gyro-logo-{1280,640,320}.png` |
| Horizontal on light background | `svg/gyro-logo-on-light.svg` | `png/on-light/gyro-logo-{1280,640,320}.png` |
| Horizontal transparent | `svg/gyro-logo-transparent.svg` | `png/transparent/gyro-logo-{1280,640,320}.png` |
| Horizontal transparent (paper-theme ink for light backgrounds) | `svg/gyro-logo-transparent-light.svg` | `png/transparent-light/gyro-logo-{1280,640,320}.png` |
| Stacked | `stacked/gyro-logo-stacked-*.svg` | `png/*/gyro-logo-stacked-{640,320}.png` |
| Wordmark only | `wordmark/gyro-wordmark-*.svg` | `png/*/gyro-wordmark-{640,320}.png` |
| Gyro mark icon | `icon/svg/gyro-mark-*.svg` | `icon/png/{on-dark,on-light,transparent,transparent-light}/gyro-mark-{512,256,128,64,32}.png` |

`on-dark` and `on-light` SVGs include their `#16122F` / `#ffffff` background; `transparent` SVGs carry no background. `transparent-light` uses the paper-theme ink (Night Violet `#16122F` wordmark, `#6D28D9` → `#A78BFA` gradient mark) for light surfaces. `on-image` is an alias of the dark transparent lockup. All SVGs use outlined wordmark paths — no live text, no external font reference.

**Artboard padding:** mark masters use a 64-unit grid and logo lockups export at their artwork bounds (121.6-unit height for the horizontal lockup); favicon masters use the same proportions. When placing any mark or lockup, add clear space of one mark radius (21/64 of the mark height) on every side; do not rely on the SVG viewBox as padding.

## Construction

- Mark box: 64 × 64 construction grid.
- Ring: centre 32,32 · radius 21 · stroke 7 · round caps. Three equal rounded arc segments — dasharray 29 / gap 15 (three arcs around the full circumference), rotated −20°. Never fill the ring.
- Gradient: Violet `#7C3AED` → Lilac `#C4B5FD` (8,8 → 56,56 on the 64 grid); on paper `#6D28D9` → `#A78BFA`.
- Center dot: radius 5 at 32,32 in the same gradient.
- Wordmark: Space Grotesk 700, outlined vector paths; `#ffffff` on Night Violet `#16122F`, `#16122F` on paper.
- Small/favicon geometry: `icon/svg/gyro-mark-small*.svg` — same 64 box and three-arc proportions for 16–32px legibility.

## Rules

- **Clear space:** one mark radius (21/64 of the mark's height) on every side; masters carry only the safety margin above, so add this padding at placement. No text, border or other graphic inside it.
- **Minimum sizes:** Gyro mark 24px; horizontal lockup 180px wide; favicon uses the small geometry.
- **Backgrounds:** white-ink lockup on `#16122F` Night Violet; Night Violet ink lockup on `#f5f5f4` paper or `#ffffff` surface; transparent white-ink only on dark imagery; mono white/black only for single-color production.
- **Mono variants:** `gyro-mark-mono-white.svg` and `gyro-mark-mono-black.svg` use one ink for arcs and center dot.
- **Never:** rotate, skew, squash, crop the ring, outline the arcs, add glow/shadow/bevel, recolor outside the token palette, enclose in a custom badge, or set the wordmark in a different face.

## App icon & favicon

The app icon is the Gyro mark centred on a full-bleed `#16122F` Night Violet tile; do not pre-round. Maskable icons keep the mark inside the central 80% safe zone. `icon-512-light.png` is the paper-surface variant; `apple-touch-icon.png` matches the dark app icon. Favicon uses `favicon/favicon.svg` with the small geometry; `favicon/favicon.ico` carries 16/24/32/48/64/128/256px images.
