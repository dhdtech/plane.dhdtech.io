import { createElement, useEffect, useRef } from 'react';

const Probe = () => {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) {
      c.width = c.clientWidth;
      c.height = c.clientHeight;
      ctx.fillStyle = '#6d4dff';
      ctx.fillRect(0, 0, 40, 40);
    }
  }, []);
  return createElement(
    'div',
    { 'data-part': 'root', style: { position: 'relative', width: '600px', height: '300px', background: '#eee' } },
    createElement(
      'svg',
      { 'data-part': 'effect', 'aria-hidden': 'true', style: { position: 'absolute', inset: 0, width: '100%', height: '100%' } },
      createElement(
        'foreignObject',
        { x: 0, y: 0, width: '100%', height: '100%' },
        createElement('canvas', { ref: canvas, style: { width: '100%', height: '100%', display: 'block' } }),
      ),
    ),
  );
};

const meta = { title: 'Probe/Probe', component: Probe, tags: ['autodocs'] };
export default meta;

export const Default = {
  args: {},
  parameters: { layout: 'padded' },
  play: async (ctx: any) => {
    const doc = ctx.canvasElement.ownerDocument;
    const part = (n: string) => doc.querySelector(`[data-part="${n}"]`) as HTMLElement;
    const a = part('effect');
    const own = a.tagName.toLowerCase() === 'svg';
    const slot = own ? (a.parentElement as HTMLElement) : a;
    const glyph = own ? a : a.querySelector('svg');
    const gb = glyph!.getBoundingClientRect();
    const sb = slot.getBoundingClientRect();
    const canvas = doc.querySelector('canvas') as HTMLCanvasElement;
    const cbox = canvas.getBoundingClientRect();
    let ink = -1;
    try {
      const data = canvas.getContext('2d')!.getImageData(0, 0, 40, 40).data;
      ink = Array.from(data).reduce((n, v) => n + v, 0);
    } catch (e) {
      ink = -2;
    }
    throw new Error(
      `PROBE own=${own} glyph=${gb.width}x${gb.height} slot=${sb.width}x${sb.height} canvas=${cbox.width}x${cbox.height} ink=${ink}`,
    );
  },
};
