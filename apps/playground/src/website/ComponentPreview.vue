<script setup lang="ts">
/**
 * Component-gallery thumbnail.
 *
 * Upstream (docsite ShowcaseThumbnail.tsx) crops each component's showcase
 * into a 16:10 tile: a 200%-wide scaler at 0.5 zoom inside a neutral-theme,
 * inert container. The first twelve tiles are the server-rendered eager set
 * (their exact upstream HTML is embedded from example-blocks payloads);
 * every other component with an upstream showcase renders its ported
 * composition live through FixturePreview's resolver registry, and components
 * without a showcase stay blank, exactly like upstream's cardImage placeholder.
 */
import {defineAsyncComponent} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import {galleryShowcaseResolvers} from './components/gallery/galleryShowcases';
import {eagerShowcaseHtml} from './components/gallery/eagerTiles';
import './upstream-static.css';

const props = defineProps<{name: string}>();

const FixturePreview = defineAsyncComponent(() => import('./FixturePreview.vue'));

const html = eagerShowcaseHtml[props.name] ?? null;
const hasLiveShowcase = html == null && props.name in galleryShowcaseResolvers;
</script>

<template>
  <div class="component-preview-stage" aria-hidden="true">
    <!-- Upstream wraps every tile — eager SSR markup included — in the
         neutral theme: variant colors resolve against neutral tokens rather
         than the site theme. -->
    <Theme v-if="html != null || hasLiveShowcase" :theme="(neutralTheme as never)">
      <div v-if="html" class="component-preview-upstream" v-html="html" />
      <FixturePreview v-else :name="name" />
    </Theme>
  </div>
</template>

<style scoped>
.component-preview-stage {
  position: absolute;
  inset: 0 auto auto 0;
  width: 200%;
  height: 200%;
  transform: scale(0.5);
  transform-origin: top left;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.component-preview-upstream {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

/* The embedded markup is an upstream static render. Its StyleX atomic class
   names are intentionally inert here, so provide only the minimum geometry
   needed to keep text in the thumbnail rather than spilling across a tile. */
.component-preview-upstream :deep(*) {
  box-sizing: border-box;
}
.component-preview-upstream :deep(svg) {
  flex-shrink: 0;
}
</style>
