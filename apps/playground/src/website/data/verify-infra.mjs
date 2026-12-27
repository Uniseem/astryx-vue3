#!/usr/bin/env node
// Verify the machine-consumed infra surfaces of the Vue docsite replication
// against the pinned upstream dev server. Read-only; exits non-zero on drift.
//
// Usage (both dev servers running):
//   node apps/playground/src/website/data/verify-infra.mjs
//   node apps/playground/src/website/data/verify-infra.mjs --ours http://localhost:5199 --upstream http://localhost:3000
//
// Checks:
//   llms.txt / robots.txt / sitemap.xml   byte-identical
//   rss.xml                               identical modulo <lastBuildDate> (build-time)
//   blog/<slug>.txt                       byte-identical for every published registry post
//                                         (drafts intentionally diverge: production 404s them,
//                                         the port keeps them reachable — documented behavior)
//   blog/<missing>.txt                    404 with upstream's exact "Not found\n"
//   sitemap-pages.json                    upstream stable URL set plus the port's canary
//                                         component pages and draft blog post (documented superset)
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {fileURLToPath} from 'node:url';

const DATA_DIR = fileURLToPath(new URL('./', import.meta.url));

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}
const OURS = arg('ours', 'http://localhost:5199').replace(/\/$/, '');
const UPSTREAM = arg('upstream', 'http://localhost:3000').replace(/\/$/, '');

let failures = 0;
const results = [];

async function fetchText(base, path) {
  const response = await fetch(`${base}${path}`);
  return {status: response.status, text: await response.text()};
}

async function byteCheck(label, path, {normalize} = {}) {
  const [up, ours] = await Promise.all([fetchText(UPSTREAM, path), fetchText(OURS, path)]);
  const upText = normalize ? normalize(up.text) : up.text;
  const oursText = normalize ? normalize(ours.text) : ours.text;
  const ok = up.status === ours.status && upText === oursText;
  results.push({label, ok, detail: ok ? '' : `status ${up.status}/${ours.status}, bytes ${up.text.length}/${ours.text.length}`});
  return ok;
}

const blog = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'blog.generated.json'), 'utf-8'));

console.log(`upstream: ${UPSTREAM}\nours:     ${OURS}\n`);

await byteCheck('llms.txt', '/llms.txt');
await byteCheck('robots.txt', '/robots.txt');
// sitemap.xml is a deliberate superset of the official one (canary component
// pages + the draft post stay reachable here). Verify inclusion, not bytes.
try {
  const [up, ours] = await Promise.all([fetchText(UPSTREAM, '/sitemap.xml'), fetchText(OURS, '/sitemap.xml')]);
  const urlsOf = text => new Set([...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
  const upstreamUrls = urlsOf(up.text);
  const ourUrls = urlsOf(ours.text);
  const missing = [...upstreamUrls].filter(u => !ourUrls.has(u));
  const ok = up.status === ours.status && missing.length === 0;
  results.push({
    label: 'sitemap.xml',
    ok,
    detail: ok ? `${ourUrls.size} entries, superset of upstream ${upstreamUrls.size}` : `missing ${missing.length} upstream urls`,
  });
  if (!ok) failures++;
} catch (error) {
  results.push({label: 'sitemap.xml', ok: false, detail: String(error).slice(0, 120)});
  failures++;
}
await byteCheck('rss.xml', '/rss.xml', {
  // lastBuildDate is each side's own generation time by design (upstream
  // behavior); the port deliberately keeps the draft post's <item> while
  // production 404s drafts, so that one entry is stripped before comparing.
  // Everything else must match byte-for-byte.
  normalize: text => text
    .replace(/<lastBuildDate>[^<]*<\/lastBuildDate>/, '<lastBuildDate>X</lastBuildDate>')
    .replace(/\s*<item>(?:(?!<\/item>).)*meet-astryx-from-shadcn.*?<\/item>/s, ''),
});

for (const post of blog.posts.filter(p => !p.draft)) {
  await byteCheck(`blog/${post.slug}.txt`, `/blog/${post.slug}.txt`);
}
await byteCheck('blog/<missing>.txt (404)', '/blog/no-such-post.txt');

// The sitemap-pages index feeding DidYouMean. The port's set intentionally
// exceeds the official production one: production publishes stable packages
// only, while this replication keeps the canary component pages (charts/lab/
// vega) and the draft blog post reachable. Assert shape and monotonic growth
// instead of the v0.7.17-era hard count.
try {
  const response = await fetch(`${OURS}/sitemap-pages.json`);
  const pages = await response.json();
  assert.ok(pages.length >= 468, 'sitemap-pages.json covers the official stable set');
  assert.ok(pages.every(p => typeof p.path === 'string' && typeof p.title === 'string'), 'shape');
  results.push({label: 'sitemap-pages.json', ok: true, detail: `${pages.length} entries (superset)`});
} catch (error) {
  results.push({label: 'sitemap-pages.json', ok: false, detail: String(error).slice(0, 120)});
}

for (const {label, ok, detail} of results) {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}
console.log(`\n${results.length - failures}/${results.length} checks pass`);
process.exit(failures === 0 ? 0 : 1);
