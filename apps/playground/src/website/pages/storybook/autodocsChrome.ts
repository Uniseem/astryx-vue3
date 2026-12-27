/**
 * Static chrome fragments for the upstream storybook autodocs mirror.
 * Every SVG and wrapper class string below is copied verbatim from the
 * upstream rendered DOM (astryx.atmeta.com/storybook docs pages) — the mirror
 * reproduces the same skeleton so that layout-driven innerText serialization
 * (and the visual result) matches byte-for-byte.
 */

/** Anchor-link icon prepended to h2/h3 headings (hidden until hover upstream). */
export const anchorLinkSvg =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M11.841 2.159a2.25 2.25 0 00-3.182 0l-2.5 2.5a2.25 2.25 0 000 3.182.5.5 0 01-.707.707 3.25 3.25 0 010-4.596l2.5-2.5a3.25 3.25 0 014.596 4.596l-2.063 2.063a4.27 4.27 0 00-.094-1.32l1.45-1.45a2.25 2.25 0 000-3.182z" fill="currentColor"></path><path d="M3.61 7.21c-.1-.434-.132-.88-.095-1.321L1.452 7.952a3.25 3.25 0 104.596 4.596l2.5-2.5a3.25 3.25 0 000-4.596.5.5 0 00-.707.707 2.25 2.25 0 010 3.182l-2.5 2.5A2.25 2.25 0 112.159 8.66l1.45-1.45z" fill="currentColor"></path></svg>';

/** Code-brackets icon inside the Show code toggle. */
export const showCodeSvg =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8.982 1.632a.5.5 0 00-.964-.263l-3 11a.5.5 0 10.964.263l3-11zM3.32 3.616a.5.5 0 01.064.704L1.151 7l2.233 2.68a.5.5 0 11-.768.64l-2.5-3a.5.5 0 010-.64l2.5-3a.5.5 0 01.704-.064zM10.68 3.616a.5.5 0 00-.064.704L12.849 7l-2.233 2.68a.5.5 0 00.768.64l2.5-3a.5.5 0 000-.64l-2.5-3a.5.5 0 00-.704-.064z" fill="currentColor"></path></svg>';

/** Clipboard icon inside the Copy code button. */
export const copyCodeSvg =
  '<svg width="14" height="14" viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M11.746.07A.5.5 0 0011.5.003h-6a.5.5 0 00-.5.5v2.5H.5a.5.5 0 00-.5.5v10a.5.5 0 00.5.5h8a.5.5 0 00.5-.5v-2.5h4.5a.5.5 0 00.5-.5v-8a.498.498 0 00-.15-.357L11.857.154a.506.506 0 00-.11-.085zM9 10.003h4v-7h-1.5a.5.5 0 01-.5-.5v-1.5H6v2h.5a.5.5 0 01.357.15L8.85 5.147c.093.09.15.217.15.357v4.5zm-8-6v9h7v-7H6.5a.5.5 0 01-.5-.5v-1.5H1z" fill="currentColor"></path></svg>';

/** Reload-story toolbar icon. */
const reloadSvg =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M5.5 1A.5.5 0 005 .5H2a.5.5 0 000 1h1.535a6.502 6.502 0 002.383 11.91.5.5 0 10.165-.986A5.502 5.502 0 014.5 2.1V4a.5.5 0 001 0V1.353a.5.5 0 000-.023V1zM7.507 1a.5.5 0 01.576-.41 6.502 6.502 0 012.383 11.91H12a.5.5 0 010 1H9a.5.5 0 01-.5-.5v-3a.5.5 0 011 0v1.9A5.5 5.5 0 007.917 1.576.5.5 0 017.507 1z" fill="currentColor"></path></svg>';

const zoomInSvg =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 3.5a.5.5 0 01.5.5v1.5H8a.5.5 0 010 1H6.5V8a.5.5 0 01-1 0V6.5H4a.5.5 0 010-1h1.5V4a.5.5 0 01.5-.5z" fill="currentColor"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M9.544 10.206a5.5 5.5 0 11.662-.662.5.5 0 01.148.102l3 3a.5.5 0 01-.708.708l-3-3a.5.5 0 01-.102-.148zM10.5 6a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" fill="currentColor"></path></svg>';

const zoomOutSvg =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 5.5a.5.5 0 000 1h4a.5.5 0 000-1H4z" fill="currentColor"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M6 11.5c1.35 0 2.587-.487 3.544-1.294a.5.5 0 00.102.148l3 3a.5.5 0 00.708-.708l-3-3a.5.5 0 00-.148-.102A5.5 5.5 0 106 11.5zm0-1a4.5 4.5 0 100-9 4.5 4.5 0 000 9z" fill="currentColor"></path></svg>';

const zoomResetSvg =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M1.5 2.837V1.5a.5.5 0 00-1 0V4a.5.5 0 00.5.5h2.5a.5.5 0 000-1H2.258a4.5 4.5 0 11-.496 4.016.5.5 0 10-.942.337 5.502 5.502 0 008.724 2.353.5.5 0 00.102.148l3 3a.5.5 0 00.708-.708l-3-3a.5.5 0 00-.148-.102A5.5 5.5 0 101.5 2.837z" fill="currentColor"></path></svg>';

const openInTabSvg =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M2 1.004a1 1 0 00-1 1v10a1 1 0 001 1h10a1 1 0 001-1v-4.5a.5.5 0 00-1 0v4.5H2v-10h4.5a.5.5 0 000-1H2z" fill="currentColor"></path><path d="M7.354 7.357L12 2.711v1.793a.5.5 0 001 0v-3a.5.5 0 00-.5-.5h-3a.5.5 0 100 1h1.793L6.646 6.65a.5.5 0 10.708.707z" fill="currentColor"></path></svg>';

/**
 * The preview toolbar upstream renders above every docs story. None of the
 * buttons contribute innerText (icons only); zoom/reload are inert in the
 * mirror. The "open canvas" link targets the local standalone canvas route —
 * the one intentional adaptation from upstream's iframe.html href.
 */
export function previewToolbarHtml(canvasHref: string): string {
  return '<div role="toolbar" aria-orientation="horizontal" class="css-17t9bvp"><div class="css-dnz8uz"><div class="css-171onha">' +
    `<button aria-label="Reload story" tabindex="0" class="css-12sbm0b" type="button">${reloadSvg}</button>` +
    `<button aria-label="Zoom in" tabindex="0" class="css-12sbm0b" type="button">${zoomInSvg}</button>` +
    `<button aria-label="Zoom out" tabindex="0" class="css-12sbm0b" type="button">${zoomOutSvg}</button>` +
    `<button aria-label="Reset zoom" tabindex="0" class="css-12sbm0b" type="button">${zoomResetSvg}</button>` +
    '</div><div class="css-171onha">' +
    `<a href="${canvasHref}" target="_blank" rel="noopener noreferrer" aria-label="Open canvas in new tab" tabindex="0" class="css-12sbm0b">${openInTabSvg}</a>` +
    '</div></div></div>';
}

/** Reset-controls icon button rendered above the args table. */
export const resetControlsHtml =
  '<div class="css-11une6c"><button aria-label="Reset controls" class="css-ovxfl8" tabindex="0" type="button">' +
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M1.146 3.854a.5.5 0 010-.708l2-2a.5.5 0 11.708.708L2.707 3h6.295A4 4 0 019 11H3a.5.5 0 010-1h6a3 3 0 100-6H2.707l1.147 1.146a.5.5 0 11-.708.708l-2-2z" fill="currentColor"></path></svg>' +
  '</button></div>';
