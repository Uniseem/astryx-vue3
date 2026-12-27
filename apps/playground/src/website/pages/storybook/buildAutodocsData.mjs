/**
 * Generator: merges the harvested upstream storybook autodocs snapshots
 * (output/batch-audit/autodocs/harvest-full/<componentKey>.json, produced by
 * harvest-autodocs-full.tmp.mjs against astryx.atmeta.com) into the single
 * runtime data file autodocsData.generated.json consumed by StoryAutodocs.vue.
 *
 * Run from the repository root:
 *   node apps/playground/src/website/pages/storybook/buildAutodocsData.mjs
 *
 * The harvest captures upstream's expanded-state DOM but only the pieces the
 * mirror needs: description HTML, args table cells (innerText + innerHTML),
 * per-story title/description/renderText/source. This script normalizes
 * whitespace artifacts and scopes the inline radix <style> selectors so they
 * cannot leak onto the Vue application's own primitives.
 */
import fs from 'node:fs';
import path from 'node:path';

const HARVEST_DIR = 'output/batch-audit/autodocs/harvest-full';
const OUT_FILE = 'apps/playground/src/website/pages/storybook/autodocsData.generated.json';

/** Scopes every selector in a radix scroll-area stylesheet to the mirror root. */
function scopeInlineStyles(input, scopeClass) {
  return input.replace(/<style>([\s\S]*?)<\/style>/g, (_all, css) => {
    const scoped = css.replace(/(^|\})\s*([^{}@]+?)\s*\{/g, (_m, brace, selector) => {
      const scopedSelector = selector.split(',').map(part => `${scopeClass} ${part.trim()}`).join(', ');
      return `${brace} ${scopedSelector} {`;
    });
    return `<style>${scoped}</style>`;
  });
}

function sanitize(html, scopeClass) {
  if (!html) return html;
  let out = html.replace(/<script[\s\S]*?<\/script>/g, '');
  // The upstream DOM is React-built, so raw component names like <dialog>
  // legally nest inside <p> there. Re-injected through innerHTML they hit
  // the HTML parser, which hoists them out of the paragraph and splits the
  // text run — renaming to an inline span keeps structure and innerText
  // byte-identical (the tag renders no text either way).
  out = out.replace(/<dialog>/g, '<span>').replace(/<\/dialog>/g, '</span>');
  out = scopeInlineStyles(out, scopeClass);
  return out;
}

function cleanText(text) {
  return text == null ? '' : text;
}


/**
 * Slims the harvested expanded-source region to the variable payload: the
 * prism-highlighted content of its <pre>. The surrounding radix scroll-area
 * chain is static chrome (plus a random react-aria id) and is re-templated by
 * AutodocsStoryBlock at render time. Keeps the payload ~30x smaller.
 */
function slimSourceHtml(html) {
  if (!html) return null;
  const preMatch = html.match(/<pre class="prismjs[^"]*">([\s\S]*?)<\/pre>/);
  if (!preMatch) return null;
  // Empty captures happen when the harvest read the region mid-animation;
  // null them so the renderer falls back to the plain source text. The text
  // check must ignore markup entirely (empty language divs carry no tokens).
  const text = preMatch[1].replace(/<[^>]+>/g, '').replace(/&\w+;/g, 'x').trim();
  // Prism always emits token spans; a payload without them is a capture taken
  // before highlighting finished — treat it as missing either way.
  if (!text || !preMatch[1].includes('class="token')) return null;
  return preMatch[1];
}

function h3Slug(storyId, componentKey) {
  return storyId.replace(new RegExp(`^${componentKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}--`), '');
}

// Per-story rendering parameters statically extracted from the upstream
// storybook sources (buildAutodocsStoryParams.mjs): docs.story.inline,
// docs.story.height and layout. Stories with inline:false render inside an
// iframe upstream — the mirror must reproduce that structure or both the
// byte-level innerText comparison and the visual geometry diverge.
const STORY_PARAMS_FILE = 'apps/playground/src/website/pages/storybook/autodocsStoryParams.generated.json';
let storyParams = {};
if (fs.existsSync(STORY_PARAMS_FILE)) {
  storyParams = JSON.parse(fs.readFileSync(STORY_PARAMS_FILE, 'utf8'));
}
function paramsFor(storyId) {
  if (!storyId) return {};
  const params = storyParams[storyId];
  if (!params) return {};
  return {
    inline: params.inline !== false,
    storyHeight: params.height ?? null,
    layout: params.layout ?? 'padded',
  };
}

const entries = {};
const stats = {count: 0, stories: 0, missingSource: 0, rows: 0};
for (const file of fs.readdirSync(HARVEST_DIR).sort()) {
  if (!file.endsWith('.json')) continue;
  const raw = JSON.parse(fs.readFileSync(path.join(HARVEST_DIR, file), 'utf8'));
  if (raw.error) {
    // Upstream is currently checkpoint-blocked; errored re-harvests overwrote
    // good snapshots. Fall back to the entry merged in the previous run so
    // those components keep their last-known-good data.
    if (fs.existsSync(OUT_FILE)) {
      try {
        const previous = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
        const key = file.replace(/\.json$/, '');
        if (previous.entries?.[key]) {
          entries[key] = previous.entries[key];
          stats.count += 1;
          stats.stories += previous.entries[key].stories?.length ?? 0;
          stats.rows += previous.entries[key].argsRows?.length ?? 0;
          console.log('carry-forward previous entry for', key);
          continue;
        }
      } catch {}
    }
    console.error('skip errored harvest', file, raw.error);
    continue;
  }
  const componentKey = raw.componentKey;
  const scopeClass = '.sbdocs-mirror';
  const stories = (raw.stories ?? []).map(story => ({
    anchorDomId: story.anchorDomId,
    storyId: story.storyId,
    h3Id: story.storyId ? h3Slug(story.storyId, componentKey) : null,
    title: story.title,
    descriptionHtml: sanitize(story.descriptionHtml, scopeClass),
    renderText: story.renderText ?? '',
    source: story.source ?? null,
    sourceHtml: slimSourceHtml(story.sourceHtml),
    ...paramsFor(story.storyId),
  }));
  entries[componentKey] = {
    componentKey,
    title: raw.title,
    descriptionHtml: sanitize(raw.descriptionHtml, scopeClass),
    argsRows: (raw.argsRows ?? [])
      // Legacy harvests captured rows of nested deprecation tables (inside a
      // real row's description cell) as top-level rows. Those phantom rows
      // carry their notice in the name cell and nothing else — the content
      // already renders inside the owning row's description cell, so the
      // phantoms are dropped here. Fixed harvests use :scope row selection
      // and never produce them.
      .filter(row => !(row.defText === '' && row.controlText === '' && row.descText === '' && row.nameText.length > 40))
      .map(row => ({
      nameText: cleanText(row.nameText),
      descText: cleanText(row.descText),
      defText: cleanText(row.defText),
      controlText: cleanText(row.controlText),
      nameHtml: sanitize(row.nameHtml, scopeClass),
      descriptionHtml: sanitize(row.descriptionHtml, scopeClass),
      defaultHtml: sanitize(row.defaultHtml, scopeClass),
      controlHtml: sanitize(row.controlHtml, scopeClass),
    })),
    primary: raw.primary ? {
      anchorDomId: raw.primary.anchorDomId,
      storyId: raw.primary.storyId,
      // The harvest never captures the primary story's display name (it has
      // no h3), but upstream's iframe/data-name attributes carry story.name —
      // backfill it from the same story inside the STORIES list.
      title: raw.primary.title ?? (raw.stories ?? []).find(s => s.storyId === raw.primary.storyId)?.title ?? null,
      descriptionHtml: sanitize(raw.primaryDescriptionHtml, scopeClass) ?? null,
      renderText: raw.primary.renderText ?? '',
      source: raw.primary.source ?? null,
      sourceHtml: slimSourceHtml(raw.primary.sourceHtml),
      ...paramsFor(raw.primary.storyId),
    } : null,
    stories,
  };
  stats.count += 1;
  stats.stories += stories.length;
  stats.rows += raw.argsRows?.length ?? 0;
  for (const story of stories) if (!story.source) stats.missingSource += 1;
}

// Final validation pass — also covers carry-forwarded entries, which bypass
// the per-story transforms: any sourceHtml shell without prism token spans is
// a mid-animation capture and must fall back to the plain source text.
for (const entry of Object.values(entries)) {
  for (const story of [...(entry.stories ?? []), ...(entry.primary ? [entry.primary] : [])]) {
    if (story?.sourceHtml && !story.sourceHtml.includes('class="token')) {
      story.sourceHtml = null;
    }
  }
}

const payload = {
  commit: 'c753a1b4',
  generated: 'harvest-autodocs-full + buildAutodocsData',
  entries,
};
fs.writeFileSync(OUT_FILE, JSON.stringify(payload));
console.log('entries:', stats.count, 'stories:', stats.stories, 'args rows:', stats.rows,
  'stories missing source:', stats.missingSource,
  'size:', (fs.statSync(OUT_FILE).size / 1024 / 1024).toFixed(1), 'MB');
