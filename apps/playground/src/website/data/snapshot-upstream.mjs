// Shared pinned-upstream access for the website content snapshots.
// Astryx source excerpts © Meta Platforms, Inc. and affiliates (MIT).
import {writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// The generated data snapshots in this directory now track upstream main
// (commit f869ba66ecf6324c9df3a761fbdffcbab4fb7f23, 2026-12-18), reproduced
// from a main checkout via ASTRYX_UPSTREAM_ROOT=/tmp/astryx-latest-v2 —
// the live official site tracks main ahead of the v0.7.29 tag. The
// historical default revision below (v0.7.17) is only the fallback when no
// checkout is supplied.
export const UPSTREAM_REVISION = 'f869ba66ecf6324c9df3a761fbdffcbab4fb7f23';
export const UPSTREAM_ROOT = process.env.ASTRYX_UPSTREAM_ROOT
  ? resolve(process.env.ASTRYX_UPSTREAM_ROOT)
  : '/tmp/astryx-pinned-0b48882';

// Changelog bodies on the live official docs site (astryx.atmeta.com) track the
// v0.7.29 release. Snapshot them from the v0.7.29 tag itself, since main's
// in-tree CHANGELOGs lag the release. UPSTREAM_REVISION now names the same
// tag, so the two pins move together.
export const CHANGELOG_REVISION = '707b012171ae7ea31a78cc96abcd4a61eec8b6ef';
export const CHANGELOG_ROOT = process.env.ASTRYX_CHANGELOG_ROOT
  ? resolve(process.env.ASTRYX_CHANGELOG_ROOT)
  : '/tmp/astryx-changelog-f3859a4';

export function upstreamPath(...parts) {
  return join(UPSTREAM_ROOT, ...parts);
}

export function importFile(path) {
  return import(pathToFileURL(path).href);
}

/** Sanitize a doc object for JSON serialization (strip functions, symbols, etc.). */
export function sanitizeForJson(value) {
  return JSON.parse(JSON.stringify(value, (_key, item) => {
    if (typeof item === 'function' || typeof item === 'symbol') return undefined;
    return item;
  }));
}

export async function writeGeneratedJson(filename, value) {
  await writeFile(new URL(`./${filename}`, import.meta.url), `${JSON.stringify(value, null, 2)}\n`);
}

/** Themes' icon registries hold React elements; the serializable registry keeps their names separately. */
export function withoutIcons(theme) {
  const {icons: _icons, ...serializable} = theme ?? {};
  return sanitizeForJson(serializable);
}
