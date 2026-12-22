/**
 * Marks the social login buttons render, keyed provider -> appearance -> theme -> the URL
 * of that provider's own file under `assets/social/<provider>/`.
 *
 * Every file here is the provider's official artwork, unmodified: Google's sign-in asset
 * pack (light and dark tiles), Microsoft's `ms-symbollockup_mssymbol_19.svg`, Apple's
 * "Sign in with Apple" logo-only SVG (black and white), GitHub's Invertocat (black and
 * white), Facebook's brand asset pack (primary and secondary), and LinkedIn's `in-logo`
 * pack. Each file is chosen against the surface the button paints behind it: a mark that
 * carries its own tile is paired with the fill it draws on, a transparent glyph with
 * whichever fill keeps it legible. A mark is never drawn, traced, recoloured or
 * substituted.
 */
import googleLight from '../assets/social/google/google-g-light.svg';
import googleDark from '../assets/social/google/google-g-dark.svg';
import microsoftSymbol from '../assets/social/microsoft/microsoft-symbol.svg';
import appleBlack from '../assets/social/apple/apple-logo-black.svg';
import appleWhite from '../assets/social/apple/apple-logo-white.svg';
import githubBlack from '../assets/social/github/github-mark-black.svg';
import githubWhite from '../assets/social/github/github-mark-white.svg';
import facebookPrimary from '../assets/social/facebook/facebook-logo-primary.png';
import facebookSecondary from '../assets/social/facebook/facebook-logo-secondary.png';
import linkedinBlue from '../assets/social/linkedin/linkedin-in-blue.png';
import linkedinBlack from '../assets/social/linkedin/linkedin-in-black.png';
import linkedinWhite from '../assets/social/linkedin/linkedin-in-white.png';

export type SocialProviderName = 'google' | 'microsoft' | 'apple' | 'github' | 'facebook' | 'linkedin';
export type SocialMarkAppearance = 'brand' | 'mono' | 'minimal';
export type SocialMarkTheme = 'light' | 'dark';
export type SocialProviderMarks = Partial<Record<SocialMarkAppearance, Partial<Record<SocialMarkTheme, string>>>>;
export type SocialMarks = Partial<Record<SocialProviderName, SocialProviderMarks>>;

export const SOCIAL_MARKS: SocialMarks = {
  // Google is a full sign-in tile: light white, dark #131314, matching the button fill.
  google: {
    brand: { light: googleLight, dark: googleDark },
    mono: { light: googleLight, dark: googleLight },
    minimal: { light: googleLight, dark: googleDark },
  },
  // Microsoft is the four-colour glyph on transparency, legible on every fill.
  microsoft: {
    brand: { light: microsoftSymbol, dark: microsoftSymbol },
    mono: { light: microsoftSymbol, dark: microsoftSymbol },
    minimal: { light: microsoftSymbol, dark: microsoftSymbol },
  },
  // brand paints a black tile (white mark); others paint a light tile or surface.
  apple: {
    brand: { light: appleWhite, dark: appleWhite },
    mono: { light: appleBlack, dark: appleBlack },
    minimal: { light: appleBlack, dark: appleWhite },
  },
  // brand light is a black tile (white mark); brand dark is white (black mark).
  github: {
    brand: { light: githubWhite, dark: githubBlack },
    mono: { light: githubBlack, dark: githubBlack },
    minimal: { light: githubBlack, dark: githubWhite },
  },
  // Brand is Facebook blue (white "f"); mono and minimal take the primary mark.
  facebook: {
    brand: { light: facebookSecondary, dark: facebookSecondary },
    mono: { light: facebookPrimary, dark: facebookPrimary },
    minimal: { light: facebookPrimary, dark: facebookPrimary },
  },
  // Brand and minimal light take the blue [in]; mono is black, minimal dark white.
  linkedin: {
    brand: { light: linkedinBlue, dark: linkedinBlue },
    mono: { light: linkedinBlack, dark: linkedinBlack },
    minimal: { light: linkedinBlue, dark: linkedinWhite },
  },
};
