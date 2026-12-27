/**
 * Web font registration for the astryx.atmeta.com replica surfaces.
 *
 * Upstream facts (live probes, 2026-12):
 *
 * - The docsite (`/`, `/themes`, `/templates`, `/playground`, the playground
 *   preview iframe, the sandbox app) registers the theme families through one
 *   Google Fonts css2 stylesheet (font-display: swap). `Figtree` specifically
 *   resolves to Google Fonts' variable cut — the same woff2 file vendored in
 *   `./fonts/figtree-vf-*.woff2` — because upstream serves the variable file
 *   for every discrete weight it lists.
 * - The standalone Storybook bundle (`/storybook/`, `/storybook/iframe.html`)
 *   registers none of them: canvas documents have zero usable webfonts, so
 *   bare `Figtree`/`Outfit`/… inside stories fall back to system fonts. The
 *   upstream theme packages' npm `fonts.css` files are for downstream app
 *   consumers; upstream's own sites never bundle them.
 *
 * CSS `@font-face` cannot be conditional on the route, so registration lives
 * here: the Figtree variable cut is registered through the FontFace API under
 * the bare `Figtree` name (the exact shape Google Fonts' css2 response uses —
 * discrete weights pointing at the variable file, with its latin/latin-ext
 * unicode ranges), and the remaining families load through the upstream css2
 * link minus Figtree. Both are torn down whenever this document's hash route
 * enters the storybook surface, so a canvas story always measures against
 * system fonts even in a warm session.
 */

const LATIN =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATIN_EXT =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF';

const FIGTREE_WEIGHTS = [400, 500, 600, 700] as const;

// The upstream docsite css2 link with Figtree removed — the self-hosted
// variable cut covers that family byte-identically, so registering both would
// only double the downloads. Order otherwise matches upstream.
const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;500;600;700' +
  '&family=Crimson+Text:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700' +
  '&family=DM+Sans:wght@400;500;600;700' +
  '&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700' +
  '&family=Fustat:wght@400;500;600;700' +
  '&family=JetBrains+Mono:wght@400;500;600;700' +
  '&family=Manufacturing+Consent' +
  '&family=Montserrat:wght@400;500;600;700' +
  '&family=Outfit:wght@400;500;600;700' +
  '&family=PT+Serif:wght@400;700' +
  '&family=Playwrite+US+Trad:wght@400' +
  '&family=Poppins:wght@400;500;600;700' +
  '&family=Sarina' +
  '&family=UnifrakturMaguntia' +
  '&display=swap';

/**
 * True when this document currently renders the storybook surface — either a
 * dedicated upstream-style entry (`/storybook/`, `iframe.html`, or an
 * external `?path=/story/…` deep link) or the hash-routed replica inside the
 * main site shell. The viewport-frame canvas iframe inherits both signals
 * because its location carries the storybook canvas hash.
 */
export function isStorybookSurface(): boolean {
  if (typeof window === 'undefined') return false;
  const {pathname, search, hash} = window.location;
  if (/\/iframe\.html$/.test(pathname)) return true;
  if (/\/storybook(?:\/(?:index\.html)?)?$/.test(pathname)) return true;
  if (hash.replace(/^#/, '').startsWith('/storybook')) return true;
  const storyPath = new URLSearchParams(search).get('path');
  return storyPath != null && /^\/(story|docs)\//.test(storyPath);
}

let figtreeFaces: FontFace[] | undefined;
let fontsLink: HTMLLinkElement | undefined;
let registered = false;

function buildFigtreeFaces(): FontFace[] {
  const latinUrl = new URL('./fonts/figtree-vf-latin.woff2', import.meta.url).href;
  const latinExtUrl = new URL('./fonts/figtree-vf-latin-ext.woff2', import.meta.url).href;
  return FIGTREE_WEIGHTS.flatMap(weight => [
    new FontFace('Figtree', `url("${latinUrl}") format("woff2")`, {
      style: 'normal',
      weight: String(weight),
      display: 'swap',
      unicodeRange: LATIN,
    }),
    new FontFace('Figtree', `url("${latinExtUrl}") format("woff2")`, {
      style: 'normal',
      weight: String(weight),
      display: 'swap',
      unicodeRange: LATIN_EXT,
    }),
  ]);
}

function registerFonts(): void {
  if (registered || typeof document === 'undefined') return;
  registered = true;
  figtreeFaces ??= buildFigtreeFaces();
  for (const face of figtreeFaces) document.fonts.add(face);
  fontsLink ??= Object.assign(document.createElement('link'), {
    rel: 'stylesheet',
    href: GOOGLE_FONTS_URL,
  });
  document.head.append(fontsLink);
}

function unregisterFonts(): void {
  if (!registered || typeof document === 'undefined') return;
  registered = false;
  for (const face of figtreeFaces ?? []) document.fonts.delete(face);
  fontsLink?.remove();
}

function syncFonts(): void {
  if (isStorybookSurface()) unregisterFonts();
  else registerFonts();
}

if (typeof window !== 'undefined') {
  syncFonts();
  window.addEventListener('hashchange', syncFonts);
}
