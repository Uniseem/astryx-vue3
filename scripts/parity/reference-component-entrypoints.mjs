import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const core = '@astryxdesign/core';
const navMenuEntry = resolve(
  process.env.ASTRYX_REFERENCE_DIR || fileURLToPath(new URL('../../.reference', import.meta.url)),
  'node_modules/@astryxdesign/core/dist/NavMenu/index.js',
);

export function referenceComponentEntrypoints({dir, name}) {
  // NavMenu is shipped as an implementation detail of the navigation headings.
  if (dir === 'NavMenu') return [navMenuEntry];
  return [
    ...(dir !== name ? [core + '/' + dir] : []),
    core + '/' + name,
    core,
  ];
}
