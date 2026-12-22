/** Icon gallery story covering every shipped glyph and a consumer-registered one. */
import type { SVGProps } from 'react';
import { expect } from 'storybook/test';
import { Icon } from './Icon';
import { registerIcons, iconNames } from './registry';

/**
 * A glyph a project owns, not one the pack ships: the extension API worked end to end. Registered
 * at module scope, before any story renders. It forwards width/height, which is all `Icon` passes
 * to a glyph, so it fills the slot exactly as a lucide glyph does.
 *
 * @param props - SVG props forwarded to the glyph.
 * @returns The hexagon glyph component.
 */
const Hexagon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M12 2 20 6.9v10.2L12 22l-8-4.9V6.9Z" />
    <path d="M12 8v4l2.5 1.5" />
  </svg>
);
registerIcons({ 'brand-hexagon': Hexagon });

/** Every name the gallery draws, grouped by domain. Each name belongs to exactly one group. */
const DOMAINS: Record<string, string[]> = {
  'Navigation & arrows': [
    'chevron', 'chevron-down', 'chevron-up', 'chevron-left', 'chevron-right', 'chevrons-up-down', 'arrow-up',
    'arrow-down', 'arrow-left', 'arrow-right', 'arrow-left-right', 'arrow-up-down', 'arrow-up-right',
    'arrow-down-right', 'chevron-first', 'chevron-last', 'corner-up-left', 'corner-up-right', 'corner-down-left',
    'corner-down-right', 'move', 'navigation',
  ],
  'Actions': [
    'copy', 'edit', 'trash', 'trash-2', 'plus', 'minus', 'check', 'close', 'x', 'search', 'download', 'upload',
    'save', 'refresh-cw', 'rotate-ccw', 'undo', 'redo', 'external-link', 'more-horizontal', 'loader', 'link',
    'pencil', 'pin', 'bookmark', 'flag', 'link-2', 'unlink', 'repeat', 'shuffle', 'history', 'power', 'ellipsis',
    'loader-circle',
  ],
  'Files & media': [
    'file', 'file-text', 'file-spreadsheet', 'folder', 'folder-open', 'image', 'play', 'pause', 'square',
    'archive', 'hard-drive', 'zoom-in', 'zoom-out', 'file-plus', 'file-check', 'file-search', 'file-code',
    'file-json', 'file-image', 'file-video', 'folder-plus', 'paperclip', 'book',
  ],
  'Communication': [
    'mail', 'phone', 'send', 'share-2', 'bell', 'message-square', 'message-circle', 'at-sign', 'inbox', 'forward',
    'reply', 'reply-all', 'languages',
  ],
  'Commerce & finance': [
    'money', 'percent', 'shopping-cart', 'wallet', 'credit-card', 'banknote', 'dollar-sign', 'trending-up',
    'receipt', 'coins', 'piggy-bank', 'calculator', 'shopping-bag', 'qr-code', 'gift', 'circle-dollar-sign',
  ],
  'Data & analytics': [
    'chart', 'sort', 'filter', 'list-checks', 'list-filter', 'sliders-horizontal', 'pie-chart', 'database',
    'grid-2x2', 'layout-grid', 'columns-2', 'rows-3', 'activity', 'sparkles', 'chart-bar', 'chart-area',
    'chart-line', 'chart-pie', 'table', 'list', 'list-ordered', 'boxes', 'chart-column',
  ],
  'Development & infra': [
    'server', 'cloud', 'cpu', 'code', 'terminal', 'git-branch', 'git-merge', 'git-pull-request',
    'git-commit-horizontal', 'bug', 'code-xml', 'workflow', 'network',
  ],
  'Security': [
    'lock', 'lock-open', 'key', 'fingerprint', 'eye', 'eye-off', 'shield', 'shield-check', 'shield-alert',
    'shield-x', 'shield-off', 'shield-half', 'lock-keyhole', 'lock-keyhole-open', 'key-round', 'scan-face',
    'siren', 'id-card',
  ],
  'People & org': [
    'user', 'users', 'building', 'building-2', 'briefcase', 'user-plus', 'user-minus', 'user-x', 'user-check',
    'user-cog', 'user-round', 'users-round', 'smile', 'crown', 'graduation-cap',
  ],
  'Time & calendar': [
    'calendar', 'calendar-days', 'clock', 'calendar-check', 'calendar-x', 'calendar-plus', 'calendar-clock',
    'calendar-range', 'calendar-off', 'alarm-clock', 'timer', 'hourglass', 'sunrise', 'sunset',
  ],
  'Maps & location': [
    'map-pin', 'globe', 'map', 'map-pinned', 'compass', 'route', 'signpost', 'milestone', 'locate', 'locate-fixed',
    'crosshair', 'earth',
  ],
  'Status & alerts': [
    'info', 'circle-alert', 'triangle-alert', 'circle-check', 'circle-slash', 'circle-dashed', 'circle-x',
    'circle-plus', 'circle-minus', 'circle', 'tag', 'star', 'zap', 'circle-check-big', 'circle-help', 'circle-dot',
    'circle-stop', 'ban', 'bell-ring', 'bell-off', 'thumbs-up', 'thumbs-down',
  ],
  'Editing & formatting': [
    'type', 'bold', 'italic', 'underline', 'clipboard', 'clipboard-check', 'square-pen', 'align-left',
    'align-center', 'align-right', 'heading', 'quote', 'strikethrough', 'subscript', 'highlighter', 'palette',
    'indent-increase', 'indent-decrease',
  ],
  'Devices': [
    'wifi', 'smartphone', 'tablet', 'laptop', 'monitor', 'printer', 'keyboard', 'mouse', 'battery', 'bluetooth',
    'wifi-off',
  ],
  'Weather & nature': [
    'sun', 'moon', 'cloud-rain', 'cloud-sun', 'snowflake', 'droplets', 'wind', 'thermometer', 'umbrella', 'flame',
    'leaf', 'mountain',
  ],
  'Transport': [
    'package', 'truck', 'plane', 'plane-takeoff', 'plane-landing', 'car', 'bus', 'bike', 'ship', 'train-front',
    'rocket',
  ],
  'Health': [
    'heart', 'heart-pulse', 'stethoscope', 'pill', 'syringe', 'dna', 'microscope', 'flask-conical', 'baby',
    'hospital',
  ],
  'Settings & layout': [
    'settings', 'home', 'menu', 'maximize', 'minimize', 'settings-2', 'cog', 'wrench', 'panel-left', 'panel-right',
    'expand', 'shrink',
  ],
};

const meta = {
  title: 'Foundations/Icon',
  component: Icon,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

const CELL =
  'flex flex-col items-center gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2';
const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6';

/** Render one gallery cell with a glyph and its name.
 *
 * @param props - Cell props with the icon name.
 * @returns The gallery cell element.
 */
const Cell = ({ name }: { name: string }) => (
  <div className={CELL}>
    <Icon name={name} size="lg" />
    <span className="text-caption text-text-muted">{name}</span>
  </div>
);

/**
 * Every shipped name, drawn at one size with its name under it, grouped by domain. A name the
 * registry does not carry renders an empty slot rather than another glyph, so a missing name is
 * visible here as a blank cell under its word.
 *
 * @returns The rendered gallery element.
 */
const renderGallery = () => (
  <div className="flex flex-col gap-6">
    {Object.entries(DOMAINS).map(([domain, names]) => (
      <section key={domain} className="flex flex-col gap-2">
        <h3 className="text-caption text-text-muted">{domain}</h3>
        <div className={GRID}>
          {names.map((name) => (
            <Cell key={name} name={name} />
          ))}
        </div>
      </section>
    ))}
    {/* The extension API beside the shipped set: a consumer-registered glyph. */}
    <section className="flex flex-col gap-2">
      <h3 className="text-caption text-text-muted">Registered by the consumer</h3>
      <div className={GRID}>
        <Cell name="brand-hexagon" />
      </div>
    </section>
    {/* The other half of the declared a11y fork: named, this glyph is an `img`. */}
    <section className="flex flex-col gap-2">
      <h3 className="text-caption text-text-muted">Named</h3>
      <div className={GRID}>
        <div className={CELL}>
          <Icon name="trash" size="lg" aria-label="Delete" />
          <span className="text-caption text-text-muted">trash (named)</span>
        </div>
      </div>
    </section>
  </div>
);

export const Gallery = {
  render: renderGallery,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const roots = Array.from(canvasElement.querySelectorAll('[data-part="root"]')) as SVGSVGElement[];
    await expect(roots.length, 'the gallery draws the whole set').toBeGreaterThan(30);
    // A glyph with no label is decoration: not a nameless image.
    const plain = roots.filter((el) => !el.hasAttribute('aria-label'));
    await expect(plain.length, 'the gallery is mostly decorative glyphs').toBeGreaterThan(30);
    for (const el of plain.slice(0, 5)) await expect(el.getAttribute('aria-hidden'), 'an unlabelled glyph is hidden from assistive tech').toBe('true');
    // A glyph with a label is an image that carries that name.
    const named = roots.filter((el) => el.hasAttribute('aria-label'));
    await expect(named.length, 'the labelled frame is in the gallery too').toBe(1);
    await expect(named[0].getAttribute('role'), 'a labelled glyph is an image').toBe('img');
    // Every cell draws a glyph; shape list covers all lucide primitives.
    const empty = roots.filter(
      (el) => (el.querySelector('path, circle, rect, line, polygon, polyline, ellipse') as Element | null) === null,
    );
    await expect(empty.map((el) => el.outerHTML.slice(0, 40)), 'every name in the gallery resolves to a glyph').toEqual([]);
    // Groups cover the hand-added registry; custom glyph is the only extra name.
    const grouped = Object.values(DOMAINS).flat();
    await expect(iconNames().filter((n) => !grouped.includes(n)), 'the custom glyph is the only name outside the shipped domains').toEqual(['brand-hexagon']);
    // The guard rule: a shipped name is never replaced silently.
    await expect(() => registerIcons({ trash: Hexagon }), 'a shipped name cannot be replaced without opting in').toThrow(/shipped/);
  },
};

/**
 * The mirroring frame: the same gallery under `dir="rtl"`, where exactly the declared directional
 * list flips. The frame exists because no other Icon story sets the `direction` global, so without
 * it a glyph wrongly in (or out of) the mirror set is invisible.
 */
export const Rtl = {
  render: renderGallery,
  globals: { direction: 'rtl' },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const rootFor = (name: string) => {
      const cell = Array.from(canvasElement.querySelectorAll('div')).find(
        (d) => d.querySelector(':scope > span')?.textContent === name,
      );
      return (cell?.querySelector('[data-part="root"]') ?? null) as SVGSVGElement | null;
    };
    const mirror = (name: string) => {
      const el = rootFor(name);
      if (!el) return 'missing';
      const s = getComputedStyle(el).scale.trim();
      if (s === 'none' || s === '') return 'none';
      return parseFloat(s) < 0 ? 'mirrored' : 'upright';
    };
    // A horizontal direction mirrors in RTL ...
    await expect(mirror('chevron-right'), 'a chevron-right mirrors in RTL').toBe('mirrored');
    await expect(mirror('chevron-first'), 'the extended chevron-first mirrors in RTL').toBe('mirrored');
    await expect(mirror('reply'), 'reply heads the direction it points, so it mirrors').toBe('mirrored');
    await expect(mirror('indent-increase'), 'indent is a horizontal direction and mirrors').toBe('mirrored');
    await expect(mirror('external-link'), 'the external-link glyph mirrors in RTL').toBe('mirrored');
    // ... and a glyph whose meaning is not a horizontal direction never mirrors.
    await expect(mirror('send'), 'send never mirrors').toBe('none');
    await expect(mirror('share-2'), 'share-2 never mirrors').toBe('none');
    await expect(mirror('arrow-up-right'), 'a diagonal keeps its heading in either direction').toBe('none');
    await expect(mirror('corner-up-left'), 'a corner turn never mirrors').toBe('none');
  },
};
