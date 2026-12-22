/** Overview landing page for the Plane design system catalogue. */
import {
  Accessibility,
  ArrowRight,
  Check,
  Compass,
  Keyboard,
  Languages,
  Layers,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SunMoon,
  Type,
} from 'lucide-react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { InputText } from '../input-text/InputText';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { ThemeSwitcher } from '../theme-switcher/ThemeSwitcher';
import './overview.css';

const STATS = [
  { value: '285', label: 'documented components' },
  { value: '2,340', label: 'catalogue states and stories' },
  { value: '620', label: 'design tokens' },
  { value: 'AA', label: 'WCAG 2.2 baseline' },
];

const SWATCHES = [
  ['Brand', '--color-brand-500'],
  ['Surface brand', '--color-surface-brand'],
  ['Surface default', '--color-surface-default'],
  ['Surface raised', '--color-surface-raised'],
  ['Text heading', '--color-text-heading'],
  ['Text muted', '--color-text-muted'],
  ['Success', '--color-success'],
  ['Warning', '--color-warning'],
  ['Error', '--color-error'],
  ['Info', '--color-info'],
];

const CATEGORIES: Array<{ label: string; count: number; id: string; blurb: string; icon: typeof Layers }> = [
  { label: 'Foundations', count: 6, id: 'foundations-colortokens--docs', blurb: 'Color, type, logo and icons.', icon: Palette },
  { label: 'Buttons & Actions', count: 9, id: 'buttons-actions-button--docs', blurb: 'Actions, links and theme controls.', icon: Sparkles },
  { label: 'Inputs', count: 10, id: 'inputs-inputtext--docs', blurb: 'Every field, validated and labelled.', icon: Type },
  { label: 'Pickers', count: 5, id: 'pickers-inputselect--docs', blurb: 'Select, date, color and emoji pickers.', icon: Compass },
  { label: 'Selection', count: 5, id: 'selection-inputcheckbox--docs', blurb: 'Checkbox, radio and switch controls.', icon: Check },
  { label: 'Data Display', count: 10, id: 'data-display-paginatedtable--docs', blurb: 'Tables, lists, badges and metrics.', icon: Layers },
  { label: 'Charts', count: 3, id: 'charts-chart--docs', blurb: 'Accessible data visualisation.', icon: Layers },
  { label: 'Navigation', count: 9, id: 'navigation-header--docs', blurb: 'Headers, menus and wayfinding.', icon: Compass },
  { label: 'Overlays', count: 6, id: 'overlays-dialog--docs', blurb: 'Dialogs, menus, tooltips and toast.', icon: Layers },
  { label: 'Feedback & States', count: 8, id: 'feedback-states-toast--docs', blurb: 'Alerts, empty and error states.', icon: ShieldCheck },
  { label: 'Records & Process', count: 9, id: 'records-process-recordheader--docs', blurb: 'Record headers and workflow panels.', icon: Layers },
  { label: 'Data Grids', count: 8, id: 'data-grids-treegrid--docs', blurb: 'Editable, tree and pivot grids.', icon: Layers },
  { label: 'Documents', count: 4, id: 'documents-diffview--docs', blurb: 'Editors, diffs and file browsers.', icon: Type },
  { label: 'Planning', count: 3, id: 'planning-kanbanboard--docs', blurb: 'Kanban and timeline planning.', icon: Layers },
  { label: 'Collaboration', count: 2, id: 'collaboration-commentthread--docs', blurb: 'Threads and live discussion.', icon: Languages },
  { label: 'Console', count: 6, id: 'console-tenantswitcher--docs', blurb: 'Operator and tenant surfaces.', icon: ShieldCheck },
  { label: 'Surfaces', count: 20, id: 'surfaces-animatedbackgroundmeridian--docs', blurb: 'Ambient backgrounds and brand surfaces.', icon: Sparkles },
  { label: 'Inventory closure', count: 162, id: 'plane-inventory-gaps-adminshell--docs', blurb: 'The extended Plane domain component set.', icon: Layers },
];

const PRINCIPLES = [
  ['WCAG 2.2 AA', 'Semantic roles, accessible names and 4.5:1 text contrast in both themes.'],
  ['Keyboard first', 'Visible focus, logical order and Enter/Space/Escape behaviour on every control.'],
  ['44px touch targets', 'Interactive controls clear the 44×44 px minimum without overlapping.'],
  ['Light & dark themes', 'Semantic tokens drive every surface; components never hardcode colour.'],
  ['pt-BR & en-US', 'Whole translatable messages, locale-aware dates, numbers and plurals.'],
  ['320px mobile-first', 'No horizontal scroll, no hover-only primary action, reduced-motion parity.'],
];

/**
 * Render the design-system overview landing page.
 *
 * @returns The overview page.
 */
export function OverviewPage() {
  return (
    <main className="ds-overview">
      <header className="ds-overview__hero">
        <div className="ds-overview__eyebrow">
          <span className="ds-overview__chip">Plane design system</span>
          <span className="ds-overview__chip">Contract v30</span>
          <span className="ds-overview__chip">React 19 · TypeScript</span>
        </div>
        <h1 className="ds-overview__title">One library for every Plane surface.</h1>
        <p className="ds-overview__lead">
          A contract-driven React component library for Plane web, admin, space and live surfaces — documented states, accessible
          defaults, token-based theming and localised copy in every component.
        </p>
        <div className="ds-overview__actions">
          <a className="ds-overview__cta ds-overview__cta--primary" href="?path=/docs/foundations-colortokens--docs" target="_top">
            Explore foundations <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a className="ds-overview__cta ds-overview__cta--secondary" href="?path=/docs/buttons-actions-button--docs" target="_top">
            Browse components
          </a>
          <ThemeSwitcher />
        </div>
        <ul className="ds-overview__stats">
          {STATS.map((stat) => (
            <li key={stat.label} className="ds-overview__stat">
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>
      </header>

      <section className="ds-overview__section" aria-labelledby="overview-live">
        <div className="ds-overview__section-head">
          <h2 id="overview-live">Live components</h2>
          <p className="ds-overview__sub">Interactive states rendered by the shipped library — press, focus, toggle and switch theme.</p>
        </div>
        <div className="ds-overview__grid">
          <div className="ds-overview__demo">
            <h3>Button</h3>
            <div className="ds-overview__row">
              <Button variant="primary">Create work item</Button>
              <Button variant="secondary">Save draft</Button>
              <Button variant="outline">Cancel</Button>
            </div>
            <div className="ds-overview__row">
              <Button variant="ghost">More</Button>
              <Button variant="danger">Delete</Button>
              <Button variant="primary" loading>
                Publishing…
              </Button>
              <Button disabled>Unavailable</Button>
            </div>
          </div>
          <div className="ds-overview__demo">
            <h3>Badge</h3>
            <div className="ds-overview__row">
              <Badge tone="neutral" label="Backlog" />
              <Badge tone="info" label="In progress" />
              <Badge tone="success" label="Done" />
              <Badge tone="warning" label="At risk" />
              <Badge tone="error" label="Blocked" />
              <Badge tone="brand" label="New" />
            </div>
            <div className="ds-overview__row">
              <Badge tone="success" variant="solid" label="Approved" />
              <Badge tone="info" variant="outlined" label="Draft" />
              <Badge tone="error" variant="solid" label="Overdue" />
              <Badge tone="neutral" count={12} />
            </div>
          </div>
          <div className="ds-overview__demo">
            <h3>Input field</h3>
            <InputText label="Work item title" placeholder="e.g. Improve onboarding" helper="Shown to everyone in the project." />
            <InputText label="Workspace URL" defaultValue="acme" error="That URL is already taken." required />
          </div>
          <div className="ds-overview__demo">
            <h3>Inline alert</h3>
            <InlineAlert tone="success" title="Changes saved" description="Your view is up to date for every member." />
            <InlineAlert tone="warning" title="2 work items at risk" description="Their target date is within 3 days." />
          </div>
        </div>
      </section>

      <section className="ds-overview__section" aria-labelledby="overview-foundations">
        <div className="ds-overview__section-head">
          <h2 id="overview-foundations">Foundations</h2>
          <p className="ds-overview__sub">Semantic tokens flip with the theme; type styles come from one display scale and one mono family.</p>
        </div>
        <div className="ds-overview__grid">
          <div className="ds-overview__demo">
            <h3>Color tokens</h3>
            <div className="ds-overview__swatches">
              {SWATCHES.map(([label, token]) => (
                <div key={token} className="ds-overview__swatch">
                  <span className="ds-overview__swatch-chip" style={{ background: `var(${token})` }} />
                  <code>{label}</code>
                </div>
              ))}
            </div>
          </div>
          <div className="ds-overview__demo">
            <h3>Typography</h3>
            <div className="ds-overview__type-row">
              <span className="ds-overview__type-display">Display</span>
              <span>display</span>
            </div>
            <div className="ds-overview__type-row">
              <span className="ds-overview__type-heading">Heading</span>
              <span>heading</span>
            </div>
            <div className="ds-overview__type-row">
              <span className="ds-overview__type-body">Body copy for long-form content and controls.</span>
              <span>body</span>
            </div>
            <div className="ds-overview__type-row">
              <span className="ds-overview__type-caption">Caption and metadata</span>
              <span>caption</span>
            </div>
            <div className="ds-overview__type-row">
              <span className="ds-overview__type-mono">const token = 620;</span>
              <span>mono</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ds-overview__section" aria-labelledby="overview-catalogue">
        <div className="ds-overview__section-head">
          <h2 id="overview-catalogue">Component catalogue</h2>
          <p className="ds-overview__sub">Jump into any family. Every page documents anatomy, props, states, keyboard and accessibility behaviour.</p>
        </div>
        <div className="ds-overview__categories">
          {CATEGORIES.map(({ label, count, id, blurb, icon: Icon }) => (
            <a key={label} className="ds-overview__category" href={`?path=/docs/${id}`} target="_top">
              <span className="ds-overview__card-title">
                <Icon size={16} aria-hidden="true" />
                <span>
                  {label}
                  <span className="ds-overview__category-count"> — {blurb}</span>
                </span>
              </span>
              <span className="ds-overview__category-count">{count}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="ds-overview__section" aria-labelledby="overview-principles">
        <div className="ds-overview__section-head">
          <h2 id="overview-principles">Built-in quality bars</h2>
          <p className="ds-overview__sub">These are acceptance conditions on every component, not optional polish.</p>
        </div>
        <ul className="ds-overview__principles">
          {PRINCIPLES.map(([title, body]) => (
            <li key={title} className="ds-overview__principle">
              <Check size={16} aria-hidden="true" />
              <span>
                <strong>{title}</strong> — {body}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <footer className="ds-overview__foot">
        <Accessibility size={14} aria-hidden="true" /> <Keyboard size={14} aria-hidden="true" /> <SunMoon size={14} aria-hidden="true" />{' '}
        <Languages size={14} aria-hidden="true" /> <Smartphone size={14} aria-hidden="true" /> — Plane design system · every component
        page carries live states.
      </footer>
    </main>
  );
}
