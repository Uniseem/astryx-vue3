<script setup lang="ts">
/**
 * Mirror of the upstream storybook autodocs page (addon-docs output), rebuilt
 * on top of the harvested snapshot in autodocsData.generated.json:
 *
 *   h1 title → docgen description (verbatim HTML incl. the @example code
 *   block) → primary story live preview + actions → args table → STORIES
 *   section with one live preview per story.
 *
 * The DOM skeleton, class names and the vendored autodocsMirror.css reproduce
 * upstream's docs chrome so that layout-driven innerText serialization matches
 * upstream byte-for-byte. Live story surfaces are rendered by the ported Vue
 * fixtures through StoryCanvas in docs mode (interactions never replay in
 * docs upstream, so plays are skipped).
 */
import {computed, type Component, type PropType} from 'vue';
import type {Fixture} from './storyCatalog';
import {storyId as upstreamStoryId} from './storyIdentity.mjs';
import upstream from './officialStories.generated.json';
import AutodocsStoryBlock from './AutodocsStoryBlock.vue';
import {anchorLinkSvg, resetControlsHtml} from './autodocsChrome';
import type {AutodocsEntry} from './autodocsTypes';
import './autodocsMirror.css';

const props = defineProps({
  entry: {type: Object as PropType<AutodocsEntry>, required: true},
  fixtures: {type: Array as PropType<readonly Fixture[]>, required: true},
  component: {type: [Object, Function] as PropType<Component | undefined>, default: undefined},
  componentName: {type: String, required: true},
  canvasSettings: {type: Object as PropType<URLSearchParams>, required: true},
});

// Resolve an upstream story id (core-button--primary) back to its stories
// file + export name, then to the ported fixture.
function resolveFixture(storyId: string | null): Fixture | undefined {
  if (!storyId) return undefined;
  const prefix = storyId.slice(0, storyId.lastIndexOf('--'));
  for (const entry of upstream.entries) {
    if (`${prefix}` !== storyGroupIdOf(entry)) continue;
    for (const exportName of entry.stories) {
      if (upstreamStoryId(entry.path, entry.title, exportName) === storyId) {
        const fixture = props.fixtures.find(item => item.officialSource === entry.path && item.name === exportName);
        if (fixture) return fixture;
      }
    }
  }
  return undefined;
}

function storyGroupIdOf(entry: {path: string; title?: string}): string {
  // Mirror of storyIdentity.mjs's storyGroupId for the group prefix part of a
  // docs/story id. Duplicated here to avoid recomputing per story in the loop.
  const file = entry.path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
  const explicit: Record<string, string> = {
    BottomSheetSwitcher: 'core-bottomsheetswitcher',
    IconSizeTheming: 'core-icon-size-theming',
  };
  if (Object.hasOwn(explicit, file)) return explicit[file];
  return (entry.title ?? file).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const primaryFixture = computed(() => resolveFixture(props.entry.primary?.storyId ?? null));
const storyFixtures = computed(() => props.entry.stories.map(story => resolveFixture(story.storyId)));

const coverage = computed(() => {
  const total = props.entry.stories.length + (props.entry.primary ? 1 : 0);
  const ported = storyFixtures.value.filter(Boolean).length + (primaryFixture.value ? 1 : 0);
  return {total, ported};
});
defineExpose({coverage});

/**
 * The static Copy buttons inside harvested markup (the @example block in the
 * component description) arrive inert through v-html. Upstream wires them to
 * the clipboard with no visible state change; delegated handling here keeps
 * the same contract. The button text stays "Copy" — innerText parity is the
 * point.
 */
function onMirrorClick(event: MouseEvent): void {
  const button = (event.target as HTMLElement).closest?.('button.css-1nhe1y4');
  if (!button || button.textContent?.trim() !== 'Copy') return;
  const pre = button.closest('pre');
  const code = pre?.querySelector('.language-text, .language-jsx, [class*=language-]');
  const text = code?.textContent ?? pre?.textContent ?? '';
  void navigator.clipboard?.writeText(text).catch(() => {});
}
</script>

<template>
  <div class="sbdocs sbdocs-content css-1xxktr1 sbdocs-mirror" :data-autodocs-component="entry.componentKey" @click="onMirrorClick"><h1 class="sbdocs-title sb-unstyled css-tx3svb">{{ entry.title }}</h1><div v-if="entry.descriptionHtml" v-html="entry.descriptionHtml"></div><div v-if="entry.primary?.descriptionHtml" style="display: contents" v-html="entry.primary.descriptionHtml"></div><AutodocsStoryBlock v-if="entry.primary" :story="entry.primary" :fixture="primaryFixture" :component="component" primary :component-name="componentName" :canvas-settings="canvasSettings" /><div v-if="entry.argsRows.length" class="css-14m39zm"><div class="css-79elbk"><div v-html="resetControlsHtml"></div><table class="docblock-argstable sb-unstyled css-ssfv87"><thead class="docblock-argstable-head"><tr><th><span>Name</span></th><th><span>Description</span></th><th><span>Default</span></th><th><span>Control</span></th></tr></thead><tbody class="docblock-argstable-body"><tr v-for="(row, index) in entry.argsRows" :key="index"><td class="css-4lbn0a" v-html="row.nameHtml"></td><td v-html="row.descriptionHtml"></td><td v-html="row.defaultHtml"></td><td v-html="row.controlHtml"></td></tr></tbody></table></div></div><template v-if="entry.stories.length"><h2 id="stories" class="css-85vnv"><a aria-hidden="true" href="#stories" tabindex="-1" target="_self" class="css-1ofkq6d" v-html="anchorLinkSvg"></a>Stories</h2><AutodocsStoryBlock v-for="(story, index) in entry.stories" :key="story.anchorDomId ?? index" :story="story" :fixture="storyFixtures[index]" :component="component" :component-name="componentName" :canvas-settings="canvasSettings" /></template></div>
</template>

<style>
/* Fallback surface for stories whose fixture is not ported yet: reproduce the
   harvested text so the page still carries upstream's content. */
.autodocs-unported {
  white-space: pre-wrap;
}
</style>
