// Stationery: the print templates, laid out in millimetres. Every sheet declares its size in mm and the
// play measures the rendered box back against CSS's own 96 px/inch, so a sheet that claims A4 and renders
// something else fails here. The lockups on them are the real ones -- the same `Logo` the library ships and
// the same supplied mark -- never a redrawn version.
import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Logo } from '../../logo/Logo';
import markLight from '../mark.svg';

/** CSS's own ratio: 96 device pixels to the inch, so 1 mm is 96/25.4 px. */
const PX_PER_MM = 96 / 25.4;
const MM = (mm: number) => `${mm}mm`;

/**
 * The stationery's demo identity -- one record every template below reads, so the letterhead, the card, the
 * envelope and the signature never drift apart. The data is generic on purpose: this file is a template copied
 * into customer repositories, so it carries no real person, client or vendor.
 */
const COMPANY = {
  name: 'My Demo App',
  street: '1 Example Street',
  city: 'Anytown, NY 10001',
  country: 'United States',
  email: 'hello@example.com',
  website: 'example.com',
} as const;

/** The address as it prints: street, city/region/postcode, country -- one entry per line. */
const ADDRESS_LINES = [COMPANY.street, COMPANY.city, COMPANY.country] as const;

const meta = { title: 'Foundations/Stationery', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Sheet({
  name,
  w,
  h,
  used,
  children,
}: {
  name: string;
  w: number;
  h: number;
  used: string;
  children: ReactNode;
}) {
  return (
    <figure data-part="frame" data-name={name} className="m-0 flex max-w-full min-w-0 flex-col gap-2">
      {/* A sheet that overflows the viewport scrolls HERE, and a region that scrolls must be keyboard
          reachable (`scrollable-region-focusable`, an error in this preview). */}
      <div
        role="region"
        aria-label={`${name} sheet`}
        tabIndex={0}
        className="max-w-full overflow-auto rounded-md border border-border-default bg-surface-sunken p-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
      >
        <div
          data-part="sheet"
          data-name={name}
          data-mm-w={w}
          data-mm-h={h}
          style={{
            width: MM(w),
            height: MM(h),
            background: 'var(--color-surface-raised)',
            color: 'var(--color-text-heading)',
            fontFamily: 'var(--font-family-sans)',
            boxShadow: 'var(--shadow-md)',
            overflow: 'hidden',
          }}
        >
          {children}
        </div>
      </div>
      <figcaption className="text-caption text-text-muted">
        <span className="font-mono text-text-body">
          {w} × {h} mm
        </span>
        {' — '}
        {used}
      </figcaption>
    </figure>
  );
}

/** The letterhead: the lockup in the clear-space box at the head, a footer rule, and the contact block. */
function Letterhead() {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: MM(18) }}>
      {/* Clear space is half the mark's height, so the head is padded by the same expression the spec draws. */}
      <div style={{ padding: 'calc(var(--component-logo-size-xl) * 0.5)' }}>
        <Logo alt={COMPANY.name} size="xl" />
      </div>
      <div style={{ marginTop: MM(6), borderTop: '1px solid var(--color-border-default)' }} />
      <div style={{ flex: 1, marginTop: MM(14), display: 'flex', flexDirection: 'column', gap: MM(4) }}>
        {[92, 100, 96, 88, 74].map((pct, i) => (
          <div key={i} style={{ height: '3px', width: `${pct}%`, background: 'var(--color-border-default)' }} />
        ))}
      </div>
      <div style={{ borderTop: '1px solid var(--color-border-default)', paddingTop: MM(4), fontSize: '9pt', lineHeight: 1.5, color: 'var(--color-text-muted)' }}>
        <div style={{ fontWeight: 600 }}>{COMPANY.name}</div>
        {ADDRESS_LINES.map((line) => (
          <div key={line}>{line}</div>
        ))}
        <div>
          {COMPANY.email} · {COMPANY.website}
        </div>
      </div>
    </div>
  );
}

/**
 * A4 letterhead -- 210 × 297 mm, the ISO default. The lockup sits in its clear-space box, the body is a
 * text column, and the address block is the only small type on the sheet.
 */
export const LetterheadA4: Story = {
  render: () => (
    <Sheet name="letterhead-a4" w={210} h={297} used="A4 letterhead — ISO 216, the default outside North America.">
      <Letterhead />
    </Sheet>
  ),
  play: async ({ canvasElement }) => {
    await assertMm(canvasElement, { 'letterhead-a4': [210, 297] });
  },
};

/**
 * US Letter letterhead -- 215.9 × 279.4 mm. A different sheet, not a resize: the same head and foot sit
 * on a shorter, wider page, which is why the body column is measured rather than stretched.
 */
export const LetterheadLetter: Story = {
  render: () => (
    <Sheet name="letterhead-us-letter" w={215.9} h={279.4} used="US Letter letterhead — ANSI A, 8.5 × 11 in.">
      <Letterhead />
    </Sheet>
  ),
  play: async ({ canvasElement }) => {
    await assertMm(canvasElement, { 'letterhead-us-letter': [215.9, 279.4] });
  },
};

/**
 * The business card -- 85 × 55 mm, the ISO/IEC 7810 ID-1 card, front and back. The mark alone is the front; the
 * wordmark is the only type there. The back carries the contact block at the same margin, because at this size
 * a tagline is unreadable and a paragraph is a mistake.
 */
export const BusinessCard: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: MM(8) }}>
      <Sheet name="business-card-front" w={85} h={55} used="Business card, front — the mark and the wordmark.">
        <div style={{ height: '100%', background: 'var(--color-surface-brand)', display: 'flex', alignItems: 'center', padding: MM(7) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: MM(5) }}>
            <img src={markLight} alt="" style={{ height: MM(14), width: 'auto' }} />
            <span style={{ fontSize: '13pt', fontWeight: 600, color: 'var(--color-text-on-brand)' }}>{COMPANY.name}</span>
          </div>
        </div>
      </Sheet>
      <Sheet name="business-card-back" w={85} h={55} used="Business card, back — the contact block, same 85 × 55 mm.">
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: MM(2), padding: MM(7) }}>
          <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: 'var(--color-text-heading)' }}>{COMPANY.name}</div>
          <div style={{ fontSize: 'var(--font-size-xs)', lineHeight: 1.5, color: 'var(--color-text-muted)' }}>
            {ADDRESS_LINES.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-body)' }}>
            {COMPANY.email} · {COMPANY.website}
          </div>
        </div>
      </Sheet>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await assertMm(canvasElement, { 'business-card-front': [85, 55], 'business-card-back': [85, 55] });
  },
};

/**
 * The envelope -- DL, 220 × 110 mm, the size that takes an A4 letter folded in three. The sender block sits in
 * the top-left clear space; the delivery address is the lower half, left-aligned to the same margin as the letter.
 */
export const Envelope: Story = {
  render: () => (
    <Sheet name="envelope-dl" w={220} h={110} used="Envelope — DL, 220 × 110 mm; takes an A4 sheet folded in three.">
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: MM(14) }}>
        <div style={{ fontSize: 'var(--font-size-xs)', lineHeight: 1.5, color: 'var(--color-text-muted)' }}>
          <div style={{ fontWeight: 600, color: 'var(--color-text-heading)' }}>{COMPANY.name}</div>
          {ADDRESS_LINES.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div style={{ alignSelf: 'flex-end', fontSize: 'var(--font-size-sm)', lineHeight: 1.5, color: 'var(--color-text-heading)' }}>
          {ADDRESS_LINES.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      </div>
    </Sheet>
  ),
  play: async ({ canvasElement }) => {
    await assertMm(canvasElement, { 'envelope-dl': [220, 110] });
  },
};

/**
 * The email signature -- the one template that is not a sheet. It ships at a fixed 600 px, the width every
 * mail client tolerates, and carries the lockup, the role line and the contact line in that order.
 */
export const EmailSignature: Story = {
  render: () => (
    <figure data-part="frame" data-name="email-signature" className="m-0 flex max-w-full min-w-0 flex-col gap-2">
      <div
        role="region"
        aria-label="Email signature preview"
        tabIndex={0}
        className="max-w-full overflow-auto rounded-md border border-border-default bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
      >
        <div
          data-part="sheet"
          data-name="email-signature"
          data-px-w={600}
          data-px-h={180}
          style={{ width: 600, height: 180, padding: 24, fontFamily: 'var(--font-family-sans)', color: 'var(--color-text-body)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <img src={markLight} alt="" style={{ height: 48, width: 'auto' }} />
            <div>
              <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--color-text-heading)' }}>{COMPANY.name}</div>
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                {COMPANY.street}, {COMPANY.city}
              </div>
            </div>
          </div>
          <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--color-border-default)', fontSize: 12, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <a href={`mailto:${COMPANY.email}`} style={{ color: 'var(--color-text-link)' }}>
              {COMPANY.email}
            </a>
            <a href={`https://${COMPANY.website}`} style={{ color: 'var(--color-text-link)' }}>
              {COMPANY.website}
            </a>
          </div>
        </div>
      </div>
      <figcaption className="text-caption text-text-muted">
        <span className="font-mono text-text-body">600 × 180 px</span>
        {' — '}Email signature — the fixed width every mail client tolerates.
      </figcaption>
    </figure>
  ),
  play: async ({ canvasElement }) => {
    const sheet = canvasElement.querySelector<HTMLElement>('[data-part="sheet"][data-name="email-signature"]');
    expect(sheet, 'the signature is framed').not.toBeNull();
    expect(sheet!.getBoundingClientRect().width, 'the signature is 600 px wide').toBe(600);
    expect(sheet!.getBoundingClientRect().height, 'the signature is 180 px tall').toBe(180);
  },
};

/** Every sheet, measured back against 96 px/inch -- the mm a template declares is the mm it renders. */
async function assertMm(canvasElement: HTMLElement, sheets: Record<string, [number, number]>) {
  for (const [name, [w, h]] of Object.entries(sheets)) {
    const el = canvasElement.querySelector<HTMLElement>(`[data-part="sheet"][data-name="${name}"]`);
    expect(el, `the ${name} sheet is framed`).not.toBeNull();
    const box = el!.getBoundingClientRect();
    expect(Math.abs(box.width - w * PX_PER_MM), `the ${name} renders its declared width in millimetres`).toBeLessThanOrEqual(1);
    expect(Math.abs(box.height - h * PX_PER_MM), `the ${name} renders its declared height in millimetres`).toBeLessThanOrEqual(1);
  }
}
