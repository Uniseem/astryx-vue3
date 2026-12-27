// Regenerate the component sidebar tree from componentRegistry.generated.json.
// Mirrors upstream apps/docsite/scripts/generate-data.mjs (groupedComponents)
// plus components/componentSidebarData.ts (merge across packages, ready-only).
// Output shape is the docsite tree shape the local ComponentSideNav renders:
//   [{label, href}] for entries, [{label, children:[{label, href}]}] for groups.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const registryPath = fileURLToPath(new URL('./componentRegistry.generated.json', import.meta.url));
const outPath = fileURLToPath(new URL('./componentSidebar.generated.json', import.meta.url));
const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
const allComponents = registry.components;

function humanizeGroupLabel(label) {
  if (/^\d+[A-Z]+$/.test(label)) {
    return label;
  }
  return label
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim();
}

// ── groupedComponents per package (upstream generate-data.mjs) ──────────
function groupPackage(entries) {
  const utilities = [];
  const groups = new Map();
  const ungrouped = [];

  const parentDocsWithComponents = new Set();
  for (const e of entries) {
    if (e.parentDoc && !e.name.startsWith('use') && !e.hidden) {
      parentDocsWithComponents.add(e.parentDoc);
    }
  }

  for (const entry of entries) {
    if (entry.hidden) continue;
    const isHook = entry.name.startsWith('use');
    const {displayName} = entry;
    const href = `/components/${entry.name}`;

    if (entry.group === 'Utilities' || (isHook && !entry.parentDoc && entry.directory === 'hooks')) {
      utilities.push({name: entry.name, displayName, href});
      continue;
    }
    if (entry.group) {
      if (!groups.has(entry.group)) groups.set(entry.group, []);
      groups.get(entry.group).push({name: entry.name, displayName, href});
      continue;
    }
    if (isHook && !entry.parentDoc && entry.directory !== 'hooks') {
      const dir = entry.directory;
      if (!groups.has(dir)) groups.set(dir, []);
      groups.get(dir).push({name: entry.name, displayName, href});
      continue;
    }
    if (isHook && entry.parentDoc && parentDocsWithComponents.has(entry.parentDoc)) {
      const parent = entry.parentDoc;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push({name: entry.name, displayName, href});
      continue;
    }
    if (isHook) {
      utilities.push({name: entry.name, displayName, href});
      continue;
    }
    ungrouped.push({name: entry.name, displayName, href});
  }

  const items = [];
  for (const [label, members] of groups) {
    members.sort((a, b) => a.name.localeCompare(b.name));
    if (members.length === 1) {
      items.push({
        sortKey: members[0].name,
        item: {type: 'entry', ...members[0]},
      });
    } else {
      const canonical = members.find(m => m.name === label);
      items.push({
        sortKey: label,
        item: {
          type: 'group',
          label,
          displayName: canonical ? canonical.displayName : humanizeGroupLabel(label),
          entries: members,
        },
      });
    }
  }
  for (const entry of ungrouped) {
    items.push({sortKey: entry.name, item: {type: 'entry', ...entry}});
  }
  items.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  return {
    items: items.map(i => i.item),
    utilities: utilities.sort((a, b) => a.name.localeCompare(b.name)),
  };
}

// ── merge ready items across packages (upstream getComponentSidebarData) ──
// Production astryx.atmeta.com lists ready components only.
const groupedPackages = Object.keys(allComponents).sort(
  (a, b) => Number(b === '@astryxdesign/core') - Number(a === '@astryxdesign/core'),
);

const mergedItems = [];
const mergedGroups = new Map();
const mergedUtilities = [];

for (const packageName of groupedPackages) {
  const grouped = groupPackage(allComponents[packageName].filter(e => e.isReady !== false));
  for (const rawItem of grouped.items) {
    if (rawItem.type === 'entry') {
      mergedItems.push({sortKey: rawItem.name, item: rawItem});
      continue;
    }
    const existing = mergedGroups.get(rawItem.label);
    if (!existing) {
      mergedGroups.set(rawItem.label, rawItem);
    } else {
      existing.entries.push(...rawItem.entries);
      existing.entries.sort((a, b) => a.name.localeCompare(b.name));
    }
  }
  mergedUtilities.push(...grouped.utilities);
}

const items = [
  ...mergedItems.map(i => i.item),
  ...mergedGroups.values(),
];
items.sort((a, b) => {
  const aKey = a.type === 'entry' ? a.name : a.label;
  const bKey = b.type === 'entry' ? b.name : b.label;
  return aKey.localeCompare(bKey);
});
mergedUtilities.sort((a, b) => a.name.localeCompare(b.name));

// ── project into the local tree shape ────────────────────────────────────
const tree = [{label: 'Overview', href: '/components'}];
for (const item of items) {
  if (item.type === 'entry') {
    tree.push({label: item.displayName, href: item.href});
  } else {
    tree.push({
      label: item.displayName,
      children: item.entries.map(entry => ({label: entry.displayName, href: entry.href})),
    });
  }
}
if (mergedUtilities.length > 0) {
  tree.push({
    label: 'Utilities',
    children: mergedUtilities.map(entry => ({label: entry.displayName, href: entry.href})),
  });
}

writeFileSync(outPath, `${JSON.stringify(tree, null, 1)}\n`);
const count = tree.reduce((sum, node) => sum + (node.children ? node.children.length : 1), 0);
console.log(`component sidebar: ${tree.length} top-level rows, ${count} links`);
