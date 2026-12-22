// The frame every brand asset is shown in. A brand asset is a FILE, so the only honest way to show it is
// at its TRUE pixel size on the ground it was built for, with its real dimensions under it and the place
// it is used. The size the story claims is asserted against the DECODED image in `assertNatural`, so a
// frame that shows the wrong thing fails here rather than in a reader's browser.
import type { ReactNode } from 'react';
import { expect } from 'storybook/test';

/**
 * The ground an artefact is built for. Named after the token surface, never a hex.
 *
 * `paper` and `press` are the two that do NOT follow the theme, and they are the ones a one-ink lockup
 * needs: a white-ink file on the theme's `inverse` surface is invisible in the dark theme, because
 * `inverse` means "the opposite of the page" and the opposite of a dark page is a light one.
 * `color.artwork.paper`, `color.artwork.press` and `color.artwork.checker` are the theme-invariant
 * grounds a brand asset is previewed on, so a re-skin can retune them and they still hold still.
 */
export type Ground = 'default' | 'raised' | 'brand' | 'checker' | 'paper' | 'press';

const GROUND: Record<Ground, { cls: string; bg?: string }> = {
  default: { cls: 'bg-surface-default' },
  raised: { cls: 'bg-surface-raised' },
  brand: { cls: 'bg-surface-brand' },
  checker: { cls: '' },
  paper: { cls: '', bg: 'var(--color-artwork-paper)' },
  press: { cls: '', bg: 'var(--color-artwork-press)' },
};

/** A checker for a file that ships with a transparent ground. Theme-invariant on purpose: a preview that
 *  flips its own ground when the theme changes makes the file's ink look different in the two themes,
 *  which is the one thing a brand preview must not do. */
const CHECKER = {
  backgroundImage: 'repeating-conic-gradient(var(--color-artwork-checker) 0 25%, var(--color-artwork-paper) 0 50%)',
  backgroundSize: '16px 16px',
} as const;

export interface FrameProps {
  /** The file's own name, and the key `assertNatural` reads. */
  name: string;
  w: number;
  h: number;
  /** Where this file is actually used. */
  used: string;
  ground?: Ground;
  children: ReactNode;
}

// `max-w-full min-w-0` on the figure is what keeps the PAGE from scrolling: without it a figure in a
// wrapping row or an `items-start` column sizes to its 1200px content, the inner scroller never gets a
// chance to scroll, and the story widens the page instead of its own frame.
export function Frame({ name, w, h, used, ground = 'default', children }: FrameProps) {
  return (
    <figure data-part="frame" data-name={name} className="m-0 flex max-w-full min-w-0 flex-col gap-2">
      {/* The frame scrolls, the page does not: a 1200px card inside a 320px viewport must not widen the
          story. This is the gallery's own allowance -- a component that did it would be a defect. A region
          that scrolls has to be reachable by keyboard (`scrollable-region-focusable`, run as an error in
          this preview), so the scroller is a labelled, focusable region rather than a silent one. */}
      <div
        data-part="scroll"
        role="region"
        aria-label={`${name} preview`}
        tabIndex={0}
        className="max-w-full overflow-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
      >
        <div
          data-part="ground"
          data-w={w}
          data-h={h}
          className={['flex items-start justify-start *:shrink-0', GROUND[ground].cls].filter(Boolean).join(' ')}
          style={{
            // Fluid ground: never wider than its declared size, never wider than the frame it sits in.
            // The declared size stays the ceiling, so an asset is still drawn 1:1 when there is room.
            width: '100%',
            maxWidth: w,
            height: 'auto',
            aspectRatio: `${w} / ${h}`,
            ...(GROUND[ground].bg ? { background: GROUND[ground].bg } : null),
            ...(ground === 'checker' ? CHECKER : null),
          }}
        >
          {children}
        </div>
      </div>
      <figcaption data-part="caption" className="text-caption text-text-muted">
        <span data-part="dims" className="font-mono text-text-body">
          {w} × {h} px
        </span>
        {' — '}
        {used}
      </figcaption>
    </figure>
  );
}

/** The file, drawn at its true size. `naturalWidth`/`naturalHeight` come from the bytes on disk. */
export function Asset({ src, name, w, h, alt = '' }: { src: string; name: string; w: number; h: number; alt?: string }) {
  return (
    <img
      data-part="asset"
      data-name={name}
      src={src}
      alt={alt}
      width={w}
      height={h}
      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
    />
  );
}

/**
 * Every framed asset, measured off the decoded element and compared to the size the story declares.
 * This is the whole verification of a file: the bytes decide `naturalWidth`, so a wrong file, a wrong
 * raster, or an SVG whose root size drifted is caught here and not by eye.
 */
export async function assertNatural(canvasElement: HTMLElement, sizes: Record<string, [number, number]>) {
  const imgs = Array.from(canvasElement.querySelectorAll<HTMLImageElement>('[data-part="asset"]'));
  expect(imgs.length, 'every asset the story declares is framed exactly once').toBe(Object.keys(sizes).length);
  await Promise.all(
    imgs.map((i) => (i.complete ? Promise.resolve() : new Promise((r) => i.addEventListener('load', r, { once: true })))),
  );
  for (const img of imgs) {
    const key = img.dataset.name ?? '';
    const want = sizes[key];
    expect(want, `the ${key} the frame declares is in the story's size map`).toBeDefined();
    expect(img.naturalWidth, `${key} renders its declared width`).toBe(want[0]);
    expect(img.naturalHeight, `${key} renders its declared height`).toBe(want[1]);
  }
}
