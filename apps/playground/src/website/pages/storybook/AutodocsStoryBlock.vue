<script setup lang="ts">
/**
 * One upstream autodocs story block: the .sb-anchor wrapper containing an
 * optional h3 heading (STORIES section only), optional story description, the
 * live-rendered preview inside the exact upstream wrapper chain, and the
 * preview actions row (Show code toggle + Copy code). The expanded source is
 * the upstream syntax-highlighted snippet captured at harvest time; when the
 * enhancement harvest has not filled sourceHtml yet the plain source text is
 * rendered through the same radix/pre chain.
 */
import {computed, ref, type Component, type PropType} from 'vue';
import type {Fixture} from './storyCatalog';
import {fixtureRouteName, storyCanvasPath} from './storyCatalog';
import StoryCanvas from './StoryCanvas.vue';
import {anchorLinkSvg, copyCodeSvg, previewToolbarHtml, showCodeSvg} from './autodocsChrome';
import type {AutodocsStory} from './autodocsTypes';

const props = defineProps({
  story: {type: Object as PropType<AutodocsStory>, required: true},
  fixture: {type: Object as PropType<Fixture | undefined>, default: undefined},
  component: {type: [Object, Function] as PropType<Component | undefined>, default: undefined},
  primary: {type: Boolean, default: false},
  componentName: {type: String, required: true},
  canvasSettings: {type: Object as PropType<URLSearchParams>, required: true},
});

// Oracle mode (?oracle=1) renders the harvested upstream innerText instead of
// the live fixture, isolating skeleton/mirror verification from per-fixture
// rendering fidelity. Used by the offline acceptance harness while upstream
// live re-verification is rate-limited.
const oracleMode = typeof window !== 'undefined' &&
  new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('oracle') === '1';

const expanded = ref(false);
const copied = ref(false);
const regionId = computed(() => `autodocs-src-${props.story.storyId ?? 'unknown'}${props.primary ? '--primary' : ''}`);

// Upstream naming quirk: the primary block embeds ids with a duplicated
// `--primary` suffix (story--core-button--primary--primary), while STORIES
// blocks use the plain story id.
const storyDomId = computed(() => `story--${props.story.storyId}${props.primary ? '--primary' : ''}`);
const storyInnerDomId = computed(() => `${storyDomId.value}-inner`);
const previewClass = computed(() => props.primary ? 'sbdocs sbdocs-preview sb-unstyled css-1esgs33'
  : 'sbdocs sbdocs-preview sb-unstyled css-1l25kea');

// Upstream picks the .docs-story chrome per story layout parameter:
// centered stories get the padded flex-centering variant (css-1erac46) and
// everything else the plain block variant (css-jspizm). The zoom wrapper
// upstream is a runtime-measured fixed-height emotion class; with scale
// pinned at 1 that height always equals the content height, so the mirror
// uses the auto-height class (css-8h6qw5, emitted verbatim by upstream for
// unmeasured wrappers) instead of a guessed pixel value.
// The layout parameter is story-level upstream (parameters.layout in the
// stories file); the statically extracted autodocsStoryParams carry it per
// story id, merged onto the autodocs entry by buildAutodocsData. The fixture
// layout is the fallback while regenerated data propagates. Upstream's
// storybook preview sets the global default layout to fullscreen
// (.storybook/preview.tsx), so the mirror falls back to fullscreen too.
// Upstream emits three .docs-story variants by layout: centered is
// flex-centered (css-1erac46), padded is the padded block variant
// (css-1cvjpgl), and fullscreen is the unpadded block (css-jspizm).
const layoutKind = computed(() => props.story.layout ?? props.fixture?.layout ?? 'fullscreen');
const isCentered = computed(() => layoutKind.value === 'centered');
const docsStoryClass = computed(() =>
  isCentered.value ? 'docs-story css-1erac46'
    : layoutKind.value === 'fullscreen' ? 'docs-story css-jspizm'
    : 'docs-story css-1cvjpgl');
const zoomWrapperClass = computed(() => isCentered.value ? 'css-8h6qw5 autodocs-zoom-center' : 'css-8h6qw5');

// Stories whose parameters set docs.story.inline === false never render into
// the docs page DOM upstream: the storybook IFrameStory block embeds a lazy
// iframe pointing at the standalone story view instead. Reproducing that
// structure matters for both verification axes — the live fixture's text
// (palette kbd hints, sheet surfaces, toast viewports) must stay out of the
// page innerText for byte parity, and the fixed-height iframe box is what
// upstream's layout actually looks like. Structure and attributes replicate
// @storybook/addon-docs 10.4's IFrameStory verbatim; the src adapts to the
// local canvas route the same way the canvas toolbar link does.
const isIframeStory = computed(() => props.story.inline === false);
const iframeHeight = computed(() => props.story.storyHeight ?? '500px');
const iframeSrc = computed(() => {
  if (!props.fixture || typeof window === 'undefined') return undefined;
  // The canvas route defaults to a full standalone page with its own actions
  // chrome ("Back to Storybook", "Replay interaction"). Upstream's iframe.html
  // viewMode=story is the bare story surface, so the frame borrows the
  // viewportFrame flag that suppresses the chrome.
  const settings = new URLSearchParams(props.canvasSettings);
  settings.set('viewportFrame', '1');
  return `${window.location.origin}${window.location.pathname}#${storyCanvasPath(props.componentName, fixtureRouteName(props.fixture), settings)}`;
});

const canvasHref = computed(() => {
  if (!props.fixture) return '#';
  return `#${storyCanvasPath(props.componentName, fixtureRouteName(props.fixture), props.canvasSettings)}`;
});
const toolbarHtml = computed(() => previewToolbarHtml(canvasHref.value));

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const expandedHtml = computed(() => {
  // The prism-highlighted payload is harvested per story; the radix scroll
  // chain around it is static upstream chrome re-templated here (upstream
  // ships it inline in the expanded region, including its scoped <style>).
  const radixStyle = '<style>\n.sbdocs-mirror [data-radix-scroll-area-viewport] {\n  scrollbar-width: none;\n  -ms-overflow-style: none;\n  -webkit-overflow-scrolling: touch;\n}\n.sbdocs-mirror [data-radix-scroll-area-viewport]::-webkit-scrollbar {\n  display: none;\n}\n:where(.sbdocs-mirror [data-radix-scroll-area-viewport]) {\n  display: flex;\n  flex-direction: column;\n  align-items: stretch;\n}\n:where(.sbdocs-mirror [data-radix-scroll-area-content]) {\n  flex-grow: 1;\n}\n</style>';
  const payload = props.story.sourceHtml ??
    `<div class="language-jsx css-zye6j" style="white-space: pre;">${escapeHtml(props.story.source ?? '')}</div>`;
  return `<div id="${regionId.value}"><div class="css-emlbyk"><div dir="ltr" scrollbarsize="6" offset="2" class="css-15ghih" style="position: relative; --radix-scroll-area-corner-width: 0px; --radix-scroll-area-corner-height: 0px;">${radixStyle}<div data-radix-scroll-area-viewport="" tabindex="0" focusable="true" class="css-1kmfjs4" style="overflow: scroll; scroll-padding: 0px;"><div data-radix-scroll-area-content="" style="min-width: fit-content;"><pre class="prismjs css-4zr3vl">${payload}</pre></div></div></div></div></div>`;
});

function toggle() {
  expanded.value = !expanded.value;
}

async function copy() {
  const text = props.story.source ?? '';
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
  copied.value = true;
  setTimeout(() => { copied.value = false; }, 1500);
}
</script>

<template>
  <div :id="story.anchorDomId ?? undefined" class="sb-anchor"><h3 v-if="!primary && story.title" :id="story.h3Id ?? undefined" class="css-wzniqs"><a aria-hidden="true" :href="story.h3Id ? `#${story.h3Id}` : undefined" tabindex="-1" target="_self" class="css-1ofkq6d" v-html="anchorLinkSvg"></a>{{ story.title }}</h3><div v-if="!primary && story.descriptionHtml" v-html="story.descriptionHtml"></div><div :class="previewClass"><div v-if="primary" v-html="toolbarHtml"></div><div :class="docsStoryClass"><div scale="1" :class="zoomWrapperClass"><div class="innerZoomElementWrapper"><div><div :id="storyDomId" class="sb-story sb-unstyled" data-story-block="true"><div v-if="isIframeStory" :style="{width: '100%', height: iframeHeight}"><iframe v-if="iframeSrc" :id="`iframe--${story.storyId}`" :title="story.title ?? ''" :src="iframeSrc" allow="fullscreen" loading="lazy" style="width: 100%; height: 100%; border: 0 none;"></iframe></div><template v-else><div :id="storyInnerDomId" :data-name="story.title ?? undefined"><div v-if="oracleMode" class="autodocs-oracle" style="white-space: pre-wrap">{{ story.renderText }}</div><div v-else-if="fixture && !fixture.metadata?.docsDisabled" dir="ltr" :style="{backgroundColor: 'var(--color-background-surface)', padding: (fixture.pageFrame ? 0 : 16) + 'px'}"><StoryCanvas :component="component" :fixture="fixture" :overrides="{}" docs-mode /></div><template v-else-if="fixture?.metadata?.docsDisabled" /><div v-else class="autodocs-unported" :data-story-id="story.storyId ?? undefined">{{ story.renderText }}</div></div></template></div></div></div></div></div><div v-if="expanded" class="autodocs-expanded" v-html="expandedHtml"></div></div><div class="sbdocs sbdocs-preview-actions css-ct7rbi"><div class="css-vhjnte"><button role="switch" :aria-checked="expanded ? 'true' : 'false'" :aria-expanded="expanded ? 'true' : 'false'" :aria-controls="regionId" class="docblock-code-toggle css-o7if34" type="button" @click="toggle"><span v-html="showCodeSvg"></span>{{ ' ' }}{{ expanded ? 'Hide code' : 'Show code' }}</button><button class="css-1kt20nj" type="button" @click="copy"><span v-html="copyCodeSvg"></span>{{ ' ' }}Copy code</button></div></div></div>
</template>

