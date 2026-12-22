/**
 * The six flags as inline SVG markup. Flags are assets, not tokens: national
 * colours are not design tokens. No width/height on the root, so the binding
 * sizes them; never emoji (two letters on Windows).
 */
import type { Country } from './core';

/**
 * Wrap flag body markup in a 20x14 viewBox SVG root.
 *
 * @param body - Inner SVG markup for the flag.
 * @returns Complete SVG markup string.
 */
const svg = (body: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 14">${body}</svg>`;

export const FLAG_SVG: Readonly<Record<Country, string>> = {
  BR: svg('<rect width="20" height="14" fill="#009C3B"/><path d="M10 1.4 18.8 7 10 12.6 1.2 7Z" fill="#FFDF00"/><circle cx="10" cy="7" r="3.2" fill="#002776"/><path d="M6.6 6.1a10 10 0 0 1 6.6 2.1" stroke="#fff" stroke-width=".9" fill="none"/>'),
  US: svg('<rect width="20" height="14" fill="#fff"/><g fill="#B22234"><rect width="20" height="2"/><rect width="20" height="2" y="4"/><rect width="20" height="2" y="8"/><rect width="20" height="2" y="12"/></g><rect width="9" height="7.6" fill="#3C3B6E"/><g fill="#fff"><circle cx="1.7" cy="1.4" r=".6"/><circle cx="4.2" cy="1.4" r=".6"/><circle cx="6.7" cy="1.4" r=".6"/><circle cx="2.9" cy="3.1" r=".6"/><circle cx="5.4" cy="3.1" r=".6"/><circle cx="1.7" cy="4.8" r=".6"/><circle cx="4.2" cy="4.8" r=".6"/><circle cx="6.7" cy="4.8" r=".6"/><circle cx="2.9" cy="6.4" r=".6"/><circle cx="5.4" cy="6.4" r=".6"/></g>'),
  CA: svg('<rect width="20" height="14" fill="#fff"/><rect width="5" height="14" fill="#D80621"/><rect x="15" width="5" height="14" fill="#D80621"/><path d="M10 2.2 10.9 4.9l1.7-1-.6 2.2 1.8.4-1.4 1.4.4 1.9-2-.6-.8 2.1-.8-2.1-2 .6.4-1.9-1.4-1.4 1.8-.4-.6-2.2 1.7 1Z" fill="#D80621"/>'),
  FR: svg('<rect width="6.67" height="14" fill="#002395"/><rect x="6.67" width="6.66" height="14" fill="#fff"/><rect x="13.33" width="6.67" height="14" fill="#ED2939"/>'),
  ES: svg('<rect width="20" height="14" fill="#AA151B"/><rect width="20" height="7" y="3.5" fill="#F1BF00"/>'),
  AU: svg('<rect width="20" height="14" fill="#00247D"/><path d="M0 0 9 7M9 0 0 7" stroke="#fff" stroke-width="1.6"/><path d="M0 0 9 7M9 0 0 7" stroke="#CF142B" stroke-width=".8"/><path d="M4.5 0v7M0 3.5h9" stroke="#fff" stroke-width="2.2"/><path d="M4.5 0v7M0 3.5h9" stroke="#CF142B" stroke-width="1.1"/><g fill="#fff"><circle cx="14.5" cy="3" r="1"/><circle cx="17" cy="6.5" r=".8"/><circle cx="12" cy="8.5" r=".8"/><circle cx="16" cy="11" r=".8"/><circle cx="14.5" cy="7.5" r=".6"/></g>'),
};
