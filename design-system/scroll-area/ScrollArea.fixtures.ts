/** Story data for ScrollArea. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { orientation: 'vertical', scrollType: 'scroll', size: 'md', 'aria-label': 'Scrollable list', children: 'Scrollable content' },
  horizontal: { orientation: 'horizontal', scrollType: 'always', size: 'sm', 'aria-label': 'Horizontal scroller', children: 'Scrollable content' },
  hover: { orientation: 'both', scrollType: 'hover', size: 'lg', 'aria-label': 'Overlay scroller', children: 'Scrollable content' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
