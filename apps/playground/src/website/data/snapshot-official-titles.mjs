// Sync per-route document titles for /components/<name> with the registry.
// Upstream pageMetadata() titles component pages "<DisplayName> · Astryx"
// (apps/docsite/src/app/(docs)/components/[name]/page.tsx). Non-component
// routes keep their scraped titles.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const titlesPath = fileURLToPath(new URL('./officialTitles.generated.json', import.meta.url));
const registryPath = fileURLToPath(new URL('./componentRegistry.generated.json', import.meta.url));

const titles = JSON.parse(readFileSync(titlesPath, 'utf8'));
const registry = JSON.parse(readFileSync(registryPath, 'utf8'));

let added = 0;
let updated = 0;
for (const entries of Object.values(registry.components)) {
  for (const entry of entries) {
    if (entry.hidden) continue;
    const route = `/components/${entry.name}`;
    const title = `${entry.displayName} · Astryx`;
    if (!(route in titles)) {
      titles[route] = title;
      added++;
    } else if (titles[route] !== title) {
      titles[route] = title;
      updated++;
    }
  }
}

const sorted = Object.fromEntries(
  Object.entries(titles).sort(([a], [b]) => a.localeCompare(b)),
);
writeFileSync(titlesPath, `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`official titles: +${added} added, ${updated} updated (${sorted ? Object.keys(sorted).length : 0} routes)`);
