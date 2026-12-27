/**
 * Generator: extracts per-story rendering parameters (docs.story.inline,
 * docs.story.height/iframeHeight, layout) from the upstream storybook sources
 * in /tmp/astryx-main-c753/apps/storybook/stories/*.stories.tsx using the
 * TypeScript AST, and emits autodocsStoryParams.generated.json keyed by
 * storyId.
 *
 * Why: upstream stories with `docs.story.inline: false` render inside an
 * iframe, invisible to the docs page's innerText and boxed by the declared
 * height. The mirror must reproduce that structure or the byte/visual
 * comparison diverges (e.g. core-commandpaletteinput's Kbd hint).
 *
 * Validation cross-checks the extraction against the harvested snapshots
 * (output/batch-audit/autodocs/harvest-full): a story upstream renders inside
 * an iframe leaves no text in the docs DOM, so inline:false stories should
 * have empty harvest renderText, and (nearly) every empty-renderText story
 * should trace back to inline:false or a genuinely empty fixture.
 *
 * Run from the repository root:
 *   node apps/playground/src/website/pages/storybook/buildAutodocsStoryParams.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const STORIES_DIR = '/tmp/astryx-main-c753/apps/storybook/stories';
const PREVIEW_FILE = '/tmp/astryx-main-c753/apps/storybook/.storybook/preview.tsx';
const HARVEST_DIR = 'output/batch-audit/autodocs/harvest-full';
const OUT_FILE = 'apps/playground/src/website/pages/storybook/autodocsStoryParams.generated.json';

if (!fs.existsSync(STORIES_DIR)) {
  console.error(`missing upstream export at ${STORIES_DIR}`);
  process.exit(1);
}

/** Limited evaluator for the object literals storybook parameters use. */
function makeEvaluator(consts) {
  function evaluate(node, depth = 0) {
    if (!node || depth > 12) return undefined;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (ts.isArrayLiteralExpression(node)) {
      return node.elements.map(el => evaluate(el, depth + 1));
    }
    if (ts.isPropertyAccessExpression(node)) {
      // Resolves dotted const access used in spreads, e.g.
      // `...mobileStoryParameters.docs.story`.
      const base = evaluate(node.expression, depth + 1);
      if (base && typeof base === 'object') return base[node.name.text];
      return undefined;
    }
    if (ts.isIdentifier(node)) {
      const target = consts.get(node.text);
      return target ? evaluate(target, depth + 1) : undefined;
    }
    if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
      return evaluate(node.expression, depth + 1);
    }
    if (ts.isObjectLiteralExpression(node)) {
      const out = {};
      for (const prop of node.properties) {
        if (ts.isSpreadAssignment(prop)) {
          const spread = evaluate(prop.expression, depth + 1);
          if (spread && typeof spread === 'object') Object.assign(out, spread);
          continue;
        }
        if (!ts.isPropertyAssignment(prop)) continue;
        const name = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : undefined;
        if (!name) continue;
        out[name] = evaluate(prop.initializer, depth + 1);
      }
      return out;
    }
    return undefined;
  }
  return evaluate;
}

/** Strip the type wrapper to reach the object literal of a const initializer. */
function unwrapInitializer(init) {
  let node = init;
  while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node))) {
    node = node.expression;
  }
  return node;
}

function parseStoryFile(filePath) {
  const source = ts.createSourceFile(filePath, fs.readFileSync(filePath, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const consts = new Map();
  const exportedObjects = [];
  let metaNode = null;

  for (const stmt of source.statements) {
    if (ts.isVariableStatement(stmt)) {
      const isExported = stmt.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
      for (const decl of stmt.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;
        const unwrapped = unwrapInitializer(decl.initializer);
        if (unwrapped && ts.isObjectLiteralExpression(unwrapped)) {
          consts.set(decl.name.text, unwrapped);
          if (isExported) exportedObjects.push({name: decl.name.text, node: unwrapped});
        }
      }
    }
    if (ts.isExportAssignment(stmt) && ts.isIdentifier(stmt.expression)) {
      const target = consts.get(stmt.expression.text);
      if (target) metaNode = target;
    }
  }
  return {consts, exportedObjects, metaNode};
}

function mergeParams(base, override) {
  if (!base || typeof base !== 'object') return override;
  if (!override || typeof override !== 'object') return override ?? base;
  const out = {...base};
  for (const [key, value] of Object.entries(override)) {
    if (value && typeof value === 'object' && !Array.isArray(value) && typeof out[key] === 'object' && out[key] !== null) {
      out[key] = mergeParams(out[key], value);
    } else if (value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

/** Storybook's export-name to storyId-slug sanitization (camelCase → kebab). */
function exportNameSlug(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function alphaKey(text) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Storybook title → componentKey prefix of the storyId. Replicates the
// @storybook/csf sanitize pipeline: punctuation (parentheses, apostrophes,
// quotes) is stripped outright, other non-alphanumerics collapse to dashes —
// 'Core/BottomSheetSwitcher (deprecated)' → core-bottomsheetswitcher-deprecated.
function titleToKeyPrefix(title) {
  return title
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/["()[\]]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Global preview-level parameters can also set docs.story defaults.
let previewParams = {};
if (fs.existsSync(PREVIEW_FILE)) {
  const preview = ts.createSourceFile(PREVIEW_FILE, fs.readFileSync(PREVIEW_FILE, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const consts = new Map();
  for (const stmt of preview.statements) {
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (ts.isIdentifier(decl.name) && decl.initializer) {
          const unwrapped = unwrapInitializer(decl.initializer);
          if (unwrapped && ts.isObjectLiteralExpression(unwrapped)) consts.set(decl.name.text, unwrapped);
        }
      }
    }
  }
  const evaluate = makeEvaluator(consts);
  for (const stmt of preview.statements) {
    if (ts.isExportAssignment(stmt)) {
      const target = ts.isIdentifier(stmt.expression) ? consts.get(stmt.expression.text) : unwrapInitializer(stmt.expression);
      const value = target ? evaluate(target) : undefined;
      if (value?.parameters) previewParams = value.parameters;
    }
  }
}
const previewInline = previewParams?.docs?.story?.inline;
if (previewInline !== undefined) console.log(`preview-level docs.story.inline: ${previewInline}`);

const harvestKeys = fs.readdirSync(HARVEST_DIR).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, ''));
const harvest = new Map();
for (const key of harvestKeys) {
  harvest.set(key, JSON.parse(fs.readFileSync(path.join(HARVEST_DIR, `${key}.json`), 'utf8')));
}

function walkStories(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkStories(full));
    else if (entry.name.endsWith('.stories.tsx')) out.push(full);
  }
  return out;
}
const storyFiles = walkStories(STORIES_DIR);
const output = {};
const report = [];
let unmappedStories = 0;
let mappedStories = 0;

for (const filePath of storyFiles) {
  const file = path.basename(filePath);
  const {consts, exportedObjects, metaNode} = parseStoryFile(filePath);
  if (!metaNode) continue;
  const evaluate = makeEvaluator(consts);
  const meta = evaluate(metaNode);
  const title = meta?.title;
  if (!title || typeof title !== 'string') continue;
  const keyPrefix = titleToKeyPrefix(title);

  // Legacy docs keys that predate the current sanitize pipeline: the live
  // storyIds for these two components do not derive from the title at all
  // (Core/Themes/Icon Size → core-icon-size-theming). Pinned empirically
  // against the harvest.
  const legacyKeyOverrides = {
    'Core/Themes/Icon Size': 'core-icon-size-theming',
  };

  // Satellite files title themselves with a component key that differs from
  // the docs harvest key; match by forward prefix. Titles carrying suffixes
  // the csf pipeline drops differently ('Core/BottomSheetSwitcher (deprecated)')
  // need a reverse-prefix match, accepted only when the file's own exports
  // demonstrably land inside the candidate key's harvested story ids — this
  // keeps satellite files ('Core/Layer Dismissal' ≠ core-layer) from false
  // merging.
  let key = legacyKeyOverrides[title] ?? harvestKeys.find(k => k === keyPrefix) ?? harvestKeys.find(k => k.startsWith(keyPrefix));
  if (!key) {
    const candidates = harvestKeys
      .filter(k => keyPrefix === k || keyPrefix.startsWith(`${k}-`))
      .sort((a, b) => b.length - a.length);
    for (const candidate of candidates) {
      const entryCandidate = harvest.get(candidate);
      const ids = new Set((entryCandidate?.stories ?? []).map(s => s.storyId).filter(Boolean));
      const exportSlugs = exportedObjects.map(({name}) => `${candidate}--${exportNameSlug(name)}`);
      const hits = exportSlugs.filter(id => ids.has(id)).length;
      if (exportSlugs.length > 0 && hits / exportSlugs.length >= 0.6) {
        key = candidate;
        break;
      }
    }
  }
  if (!key) continue;
  const entry = harvest.get(key);
  if (!entry) continue;

  const harvestedIds = new Set((entry.stories ?? []).map(s => s.storyId).filter(Boolean));
  const metaParams = meta?.parameters;

  for (const {name, node} of exportedObjects) {
    const storyObj = evaluate(node);
    if (!storyObj || typeof storyObj !== 'object') continue;
    const candidateIds = [...harvestedIds].filter(id => id.startsWith(`${key}--`));
    const slug = exportNameSlug(name);
    const storyId = candidateIds.find(id => id === `${key}--${slug}`) ??
      candidateIds.find(id => alphaKey(id.slice(key.length + 2)) === alphaKey(name)) ??
      candidateIds.find(id => alphaKey(id.slice(key.length + 2)).startsWith(alphaKey(name)) || alphaKey(name).startsWith(alphaKey(id.slice(key.length + 2))));
    if (!storyId) {
      unmappedStories += 1;
      continue;
    }
    mappedStories += 1;
    const params = mergeParams(mergeParams(previewParams, metaParams), storyObj.parameters);
    const inline = params?.docs?.story?.inline ?? true;
    const height = params?.docs?.story?.height ?? params?.docs?.story?.iframeHeight;
    const layout = params?.layout ?? 'fullscreen';
    output[storyId] = {layout, inline: inline !== false, ...(height != null ? {height: String(height)} : {})};
    harvestedIds.delete(storyId);
  }
  if (harvestedIds.size) {
    report.push(`${key}: harvested stories without parsed export: ${[...harvestedIds].join(', ')}`);
  }
}

// Cross-validation: inline:false stories should have empty harvest renderText;
// empty-renderText stories should be explained by inline:false.
const violations = [];
const unexplainedEmpty = [];
for (const key of harvestKeys) {
  const entry = harvest.get(key);
  for (const story of entry.stories ?? []) {
    if (!story.storyId) continue;
    const params = output[story.storyId];
    const renderText = story.renderText ?? '';
    if (params?.inline === false && renderText.length > 0) {
      violations.push(`${story.storyId}: inline:false but harvest renderText len=${renderText.length}`);
    }
    if (params?.inline !== false && renderText.length === 0) {
      unexplainedEmpty.push(`${story.storyId} (${key})`);
    }
  }
}

const inlineFalseCount = Object.values(output).filter(p => p.inline === false).length;
fs.writeFileSync(OUT_FILE, JSON.stringify(output));
console.log(`stories extracted: ${mappedStories} mapped, ${unmappedStories} non-story exports ignored`);
console.log(`inline:false stories: ${inlineFalseCount} / ${Object.keys(output).length}`);
console.log(`written: ${OUT_FILE} (${(fs.statSync(OUT_FILE).size / 1024).toFixed(1)}KB)`);
if (violations.length) {
  console.log(`\nVALIDATION VIOLATIONS (inline:false with non-empty renderText):`);
  for (const v of violations) console.log(`  ${v}`);
} else {
  console.log('validation: all inline:false stories have empty harvest renderText ✓');
}
if (unexplainedEmpty.length) {
  console.log(`\nempty-renderText stories NOT explained by inline:false (${unexplainedEmpty.length}):`);
  for (const v of unexplainedEmpty.slice(0, 40)) console.log(`  ${v}`);
  if (unexplainedEmpty.length > 40) console.log(`  … and ${unexplainedEmpty.length - 40} more`);
}
if (report.length) {
  console.log('\nunmapped harvest stories:');
  for (const line of report) console.log(`  ${line}`);
}
