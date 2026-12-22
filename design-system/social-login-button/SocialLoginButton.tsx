/** Social login button with provider palettes, marks and accessible labels. */
import { forwardRef, useEffect, useState, type ButtonHTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { useMessages } from '../messages-provider/context';
import { SOCIAL_MARKS } from './social-marks';

export type SocialProviderId = 'google' | 'microsoft' | 'apple' | 'github' | 'facebook' | 'linkedin';
export type SocialIntent = 'signIn' | 'signUp' | 'continue';
export type SocialAppearance = 'brand' | 'mono' | 'minimal';
export type SocialShape = 'rect' | 'pill';

type ThemeName = 'light' | 'dark';
/** The declared `providers.<id>.palette` constants. A `null` border is the provider drawing none. */
type Palette = { fill: string; border: string | null; text: string };

export interface SocialLoginButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  provider: SocialProviderId;
  intent?: SocialIntent;
  appearance?: SocialAppearance;
  short?: boolean;
  shape?: SocialShape;
  disabled?: boolean;
  onActivate?: (provider: SocialProviderId) => void;
}

// Provider-mandated palettes, verbatim from contract.json; not library tokens.
const PALETTE: Record<SocialProviderId, { brand: Record<ThemeName, Palette>; mono: Record<ThemeName, Palette> }> = {
  google: {
    brand: { light: { fill: '#FFFFFF', border: '#747775', text: '#1F1F1F' }, dark: { fill: '#131314', border: '#8E918F', text: '#E3E3E3' } },
    mono: { light: { fill: 'white', border: 'black', text: 'black' }, dark: { fill: 'white', border: null, text: 'black' } },
  },
  microsoft: {
    brand: { light: { fill: '#FFFFFF', border: '#8C8C8C', text: '#5E5E5E' }, dark: { fill: '#2F2F2F', border: null, text: '#FFFFFF' } },
    mono: { light: { fill: 'white', border: 'black', text: 'black' }, dark: { fill: 'white', border: null, text: 'black' } },
  },
  apple: {
    brand: { light: { fill: 'black', border: null, text: 'white' }, dark: { fill: 'black', border: null, text: 'white' } },
    mono: { light: { fill: 'white', border: 'black', text: 'black' }, dark: { fill: 'white', border: null, text: 'black' } },
  },
  github: {
    brand: { light: { fill: 'black', border: null, text: 'white' }, dark: { fill: 'white', border: null, text: 'black' } },
    mono: { light: { fill: 'white', border: 'black', text: 'black' }, dark: { fill: 'white', border: null, text: 'black' } },
  },
  facebook: {
    brand: { light: { fill: '#1877F2', border: null, text: '#FFFFFF' }, dark: { fill: '#1877F2', border: null, text: '#FFFFFF' } },
    mono: { light: { fill: 'white', border: 'black', text: 'black' }, dark: { fill: 'white', border: null, text: 'black' } },
  },
  linkedin: {
    brand: { light: { fill: 'white', border: 'black', text: 'black' }, dark: { fill: 'white', border: null, text: 'black' } },
    mono: { light: { fill: 'white', border: 'black', text: 'black' }, dark: { fill: 'white', border: null, text: 'black' } },
  },
};

// Every label is a messages key; Microsoft alone has a short title.
const LABELS: Record<SocialProviderId, Record<string, string>> = {
  google: { signIn: 'googleSignIn', signUp: 'googleSignUp', continue: 'googleContinue', minimal: 'googleName' },
  microsoft: { signIn: 'microsoftSignIn', signUp: 'microsoftSignIn', continue: 'microsoftSignIn', short: 'microsoftSignInShort', minimal: 'microsoftName' },
  apple: { signIn: 'appleSignIn', signUp: 'appleSignUp', continue: 'appleContinue', minimal: 'appleName' },
  github: { signIn: 'githubSignIn', signUp: 'githubContinue', continue: 'githubContinue', minimal: 'githubName' },
  facebook: { signIn: 'facebookLogin', signUp: 'facebookContinue', continue: 'facebookContinue', minimal: 'facebookName' },
  linkedin: { signIn: 'linkedinSignIn', signUp: 'linkedinContinue', continue: 'linkedinContinue', minimal: 'linkedinName' },
};

const SHAPES: Record<SocialProviderId, string[]> = {
  google: ['rect', 'pill'],
  microsoft: ['square'],
  apple: ['rect', 'pill'],
  github: ['rect', 'pill'],
  facebook: ['rect'],
  linkedin: ['rect', 'pill'],
};

// Missing marks render the label alone; each mark matches the surface it sits on.
type MarkMap = Partial<Record<SocialAppearance, Partial<Record<ThemeName, string>>>>;

const MARKS: Partial<Record<SocialProviderId, MarkMap>> = SOCIAL_MARKS;

// Mark size uses --icon-size-lg; LinkedIn is widened 9/8 because its art is wide.
const MARK_SIZE: Record<SocialProviderId, string> = {
  google: 'size-[var(--icon-size-lg)]',
  microsoft: 'size-[var(--icon-size-lg)]',
  apple: 'size-[var(--icon-size-lg)]',
  github: 'size-[var(--icon-size-lg)]',
  facebook: 'size-[var(--icon-size-lg)]',
  linkedin: 'size-[calc(var(--icon-size-lg)*9/8)]',
};

/** The active theme: `data-theme` on `<html>` when the library has written one, otherwise the OS reading --
 *  so an emulated dark system with no `data-theme` is dark, and the button's fill matches the page.
 *
 * @returns The active theme name.
 */
function useThemeName(): ThemeName {
  const read = (): ThemeName => {
    if (typeof document === 'undefined') return 'light';
    const declared = document.documentElement.getAttribute('data-theme');
    if (declared) return declared === 'dark' ? 'dark' : 'light';
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  const [theme, setTheme] = useState<ThemeName>(read);
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => setTheme(read());
    media.addEventListener('change', onMediaChange);
    setTheme(read());
    return () => {
      observer.disconnect();
      media.removeEventListener('change', onMediaChange);
    };
  }, []);
  return theme;
}

const ROOT =
  'group relative isolate inline-flex select-none items-center justify-start gap-3 px-4 ' +
  'min-h-[var(--component-social-height)] min-w-[var(--component-social-height)] h-[var(--component-social-height)] ' +
  'font-medium text-body leading-tight motion-safe:transition-[transform,box-shadow,filter,background-color] ' +
  'motion-safe:duration-slow motion-safe:ease-standard focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'cursor-pointer disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ds-suspends ' +
  'motion-safe:[animation:ds-row-enter_var(--duration-aggressive)_var(--easing-standard)_both]';

// Minimal is the library's own appearance: the button outline tokens.
const MINIMAL =
  'bg-surface-raised text-text-body border-[length:var(--border-width-hairline)] border-border-strong hover:bg-surface-raised';

/**
 * Resolve the messages key for a provider's button label.
 *
 * @param provider - The social provider id.
 * @param intent - The button intent.
 * @param appearance - The button appearance.
 * @param short - Whether the short title applies.
 * @returns The messages key for the label.
 */
const labelKeyFor = (provider: SocialProviderId, intent: SocialIntent, appearance: SocialAppearance, short: boolean): string => {
  const labels = LABELS[provider];
  if (appearance === 'minimal') return labels.minimal ?? labels.continue ?? '';
  return (short && labels.short ? labels.short : labels[intent] ?? labels.continue) ?? '';
};

export const SocialLoginButton = forwardRef<HTMLButtonElement, SocialLoginButtonProps>(function SocialLoginButton(
  { provider, intent = 'continue', appearance = 'brand', short = false, shape = 'rect', disabled = false, onActivate, className, ...rest },
  ref,
) {
  const theme = useThemeName();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const t = useMessages()('social-login-button');

  const palette = appearance === 'minimal' ? null : PALETTE[provider][appearance][theme];
  const mark = MARKS[provider]?.[appearance]?.[theme] ?? null;
  const pill = shape === 'pill' && SHAPES[provider].includes('pill');
  const radius = pill ? 'rounded-full' : SHAPES[provider].includes('rect') ? 'rounded-md' : 'rounded-none';
  const width = appearance === 'minimal' ? 'w-auto' : 'w-full';

  const state = [disabled ? 'disabled' : '', focused ? 'focused' : '', pressed ? 'pressed' : ''].filter(Boolean).join(' ');

  return (
    <Button
      bare
      {...rest}
      ref={ref}
      type={rest.type ?? 'button'}
      className={[ROOT, width, radius, appearance === 'minimal' ? MINIMAL : '', className].filter(Boolean).join(' ')}
      // Sweep reads data-provider off the button or its nearest ancestor.
      data-provider={provider}
      data-ui="social-login-button"
      data-part="root"
      data-state={state || undefined}
      disabled={disabled}
      style={
        palette
          ? {
              backgroundColor: palette.fill,
              color: palette.text,
              borderWidth: 'var(--border-width-hairline)',
              borderStyle: 'solid',
              borderColor: palette.border ?? palette.fill,
            }
          : undefined
      }
      onActivate={() => onActivate?.(provider)}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        setPressed(false);
      }}
    >
      {mark ? (
        // Empty alt: the label names the provider; the mark is never mirrored in RTL.
        <img
          data-part="mark"
          src={mark}
          alt=""
          draggable={false}
          className={`${MARK_SIZE[provider]} shrink-0 object-contain motion-safe:transition-transform motion-safe:duration-slow motion-safe:ease-standard motion-safe:group-active:scale-[var(--motion-press-scale)] `}
        />
      ) : null}
      {/* One full line, never truncated: an ellipsis would cut the label. */}
      <span data-part="label" className="whitespace-nowrap motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard motion-safe:group-active:translate-x-[var(--border-width-thin)] ">
        {t(labelKeyFor(provider, intent, appearance, short))}
      </span>
    </Button>
  );
});
