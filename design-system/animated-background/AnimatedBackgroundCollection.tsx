import { useState, type CSSProperties } from 'react';
import { AnimatedBackgroundMeridian } from './AnimatedBackgroundMeridian';
import { AnimatedBackgroundUndertow } from './AnimatedBackgroundUndertow';
import { AnimatedBackgroundFilament } from './AnimatedBackgroundFilament';
import { AnimatedBackgroundAurora } from './AnimatedBackgroundAurora';
import { AnimatedBackgroundTopography } from './AnimatedBackgroundTopography';
import { AnimatedBackgroundOrbit } from './AnimatedBackgroundOrbit';
import { AnimatedBackgroundPrism } from './AnimatedBackgroundPrism';
import { AnimatedBackgroundFacets } from './AnimatedBackgroundFacets';
import { AnimatedBackgroundDunes } from './AnimatedBackgroundDunes';
import { AnimatedBackgroundConstellation } from './AnimatedBackgroundConstellation';
import { AnimatedBackgroundCircuit } from './AnimatedBackgroundCircuit';
import { AnimatedBackgroundGrid } from './AnimatedBackgroundGrid';
import { AnimatedBackgroundRipple } from './AnimatedBackgroundRipple';
import { AnimatedBackgroundHelix } from './AnimatedBackgroundHelix';
import { AnimatedBackgroundMosaic } from './AnimatedBackgroundMosaic';
import { AnimatedBackgroundBubbles } from './AnimatedBackgroundBubbles';
import { AnimatedBackgroundRibbons } from './AnimatedBackgroundRibbons';
import { AnimatedBackgroundEclipse } from './AnimatedBackgroundEclipse';
import { AnimatedBackgroundOrigami } from './AnimatedBackgroundOrigami';
import { AnimatedBackgroundRain } from './AnimatedBackgroundRain';
import type { AnimatedBackgroundSvgProps } from './AnimatedBackgroundSvg';

const BACKGROUNDS = [{ name: 'Meridian', Component: AnimatedBackgroundMeridian, description: 'A translucent sphere spins its meridians while field lines sweep from its poles.' },
{ name: 'Undertow', Component: AnimatedBackgroundUndertow, description: 'Stacked translucent currents with lit seams drift against each other.' },
{ name: 'Filament', Component: AnimatedBackgroundFilament, description: 'Silk sheets of hair-thin threads twist and pinch into luminous knots.' },
{ name: 'Aurora', Component: AnimatedBackgroundAurora, description: 'Northern-light curtains with rising rays sway over a dark ridge.' },
{ name: 'Topography', Component: AnimatedBackgroundTopography, description: 'A computed contour map with index lines and pulsing high ground.' },
{ name: 'Orbit', Component: AnimatedBackgroundOrbit, description: 'Star systems with tilted tracks, rotating rings and trailing satellites.' },
{ name: 'Prism', Component: AnimatedBackgroundPrism, description: 'True-3D crystals tumble at three depths, casting split light beams.' },
{ name: 'Facets', Component: AnimatedBackgroundFacets, description: 'A low-poly mesh shimmers under a slowly moving light.' },
{ name: 'Dunes', Component: AnimatedBackgroundDunes, description: 'Six parallax dune layers with wind ripples under a hazy sun.' },
{ name: 'Constellation', Component: AnimatedBackgroundConstellation, description: 'A twinkling night sky with nebulae and star-chart figures.' },
{ name: 'Circuit', Component: AnimatedBackgroundCircuit, description: 'Routed PCB traces, chips and vias carry travelling current pulses.' },
{ name: 'Grid', Component: AnimatedBackgroundGrid, description: 'A glowing perspective floor and ceiling scroll toward a bright horizon.' },
{ name: 'Ripple', Component: AnimatedBackgroundRipple, description: 'Interfering rings expand from drop points over shimmering caustics.' },
{ name: 'Helix', Component: AnimatedBackgroundHelix, description: 'Double helices turn at three depths, front strands bright, back strands dim.' },
{ name: 'Mosaic', Component: AnimatedBackgroundMosaic, description: 'A Bauhaus tile grid of arcs, discs and stripes snaps through turns.' },
{ name: 'Bubbles', Component: AnimatedBackgroundBubbles, description: 'Glass bubbles with rim light and highlights rise at three speeds.' },
{ name: 'Ribbons', Component: AnimatedBackgroundRibbons, description: 'Wide metallic ribbons twist with fold shading and edge glints.' },
{ name: 'Eclipse', Component: AnimatedBackgroundEclipse, description: 'Dark planets with coronas and bright crescent rims drift in parallax.' },
{ name: 'Origami', Component: AnimatedBackgroundOrigami, description: 'Creased paper sheets fold while paper planes glide on dotted trails.' },
{ name: 'Rain', Component: AnimatedBackgroundRain, description: 'Three depths of diagonal rain, droplets on glass and distant bokeh.' }];
export function AnimatedBackgroundCollection(props: AnimatedBackgroundSvgProps) {
  const [held, setHeld] = useState<Record<string, boolean>>({});
  return <section style={{ padding: 24, color: 'var(--color-text-body)', background: 'var(--color-surface-default)' }}>
    <header style={{ maxWidth: 680, marginBottom: 28 }}><p style={{ fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase' }}>The ambient collection / 20 SVG studies</p><h2 style={{ fontSize: 30, lineHeight: 1.15, marginBlock: 12 }}>Motion for every space.</h2><p>Flat, dimensional and geometric backgrounds for login screens and screensavers. Choose a study, set your palette, and fill any screen.</p><p style={{ fontSize: 13 }}>Previews run like a screensaver: every study animates by default, honours reduced motion and pauses offscreen. Hold one on its current frame to study the still.</p></header>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 24 }}>
      {BACKGROUNDS.map(({name, Component, description}, i) => <article key={name} style={{ minWidth: 0, '--i': Math.min(i, 8) } as CSSProperties} className="ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-delay:calc(var(--i)*var(--stagger-step))] [animation-timing-function:var(--easing-standard)]">
        <div className="motion-safe:transition-transform motion-safe:duration-aggressive motion-safe:ease-standard" style={{ height: 208, borderRadius: 12, border: 'var(--border-width-hairline) solid var(--color-border-default)', overflow: 'hidden' }}><Component {...props} paused={props.paused || !!held[name]}/></div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 12 }}><h3 style={{ margin: 0, fontSize: 16 }}><span style={{ color: 'var(--color-text-muted)', marginRight: 8, fontSize: 12 }}>{String(i+1).padStart(2,'0')}</span>{name}</h3><button className="motion-safe:transition-[transform,scale,translate] motion-safe:duration-aggressive motion-safe:ease-standard  motion-safe:active:scale-[var(--motion-press-scale)]" type="button" aria-label={(held[name] ? 'Resume ' : 'Pause ') + name} onClick={() => setHeld((current) => ({ ...current, [name]: !current[name] }))}>{held[name] ? 'Resume' : 'Pause'}</button></div>
        <p style={{ fontSize: 13, minHeight: 36 }}>{description}</p>
        <a href={'?path=/docs/surfaces-animatedbackground' + name.toLowerCase() + '--docs'} target="_top" style={{ fontSize: 13 }}>Explore {name} →</a>
      </article>)}
    </div>
  </section>;
}
