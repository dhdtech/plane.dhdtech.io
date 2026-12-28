# Gyro UI icons

24px grid, 1.75px stroke, round caps/joins, `currentColor`. Use the line icons beside the Gyro mark; never redraw the Gyro mark in this stroke style — use the logo masters for the mark. Available symbols (19):

- `plus`, `search`, `filter`, `calendar`, `check`, `arrow-right`, `arrow-up-right`, `chevron-down`, `settings`, `bell`, `board`, `cycle`, `issue`, `user`, `close`, `lock`, `command`, `layers`, `panel-left`

Individual SVGs carry `fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"` on the root `<svg>`. The sprite (`plane-ui-icons.svg`, filename kept for compatibility) repeats those presentation attributes on every `<symbol>`, so `<use>` renders correctly without host styling:

```html
<svg width="24" height="24" aria-hidden="true"><use href="icons/ui/plane-ui-icons.svg#i-plus"></use></svg>
```
