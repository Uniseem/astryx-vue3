<script setup lang="ts">
// Adapted from Astryx Sandbox main @ c753a1b4 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref, watch} from 'vue';
import {CodeDiff} from '@syntrofic/core/CodeDiff';
import type {DiffBenchmarkFile} from './benchmark';
import type {ViewMode, Mount} from './useCodeDiffPerf';

const props = defineProps<{
  file: DiffBenchmarkFile; viewMode: ViewMode; language?: string; isCollapsed: boolean; viewport: HTMLElement | null; mount: Mount;
}>();
const emit = defineEmits<{collapsedChange: [path: string, isCollapsed: boolean]}>();
const slot = ref<HTMLDivElement | null>(null);
const isNear = ref(false);
const measured = ref<{layout: string; height: number} | null>(null);
// The last rendered height, kept only for the layout it was measured in.
const layout = computed(() => `${props.isCollapsed}:${props.viewMode}:${props.language ?? ''}`);

const FILE_HEADER_PX = 48;
const DIFF_ROW_PX = 20;

function lineCount(text: string | null): number {
  return text == null || text === '' ? 0 : text.split('\n').length;
}

function openChanged(isOpen: boolean): void {
  emit('collapsedChange', props.file.path, !isOpen);
}

const source = computed(() => ({before: props.file.oldContents, after: props.file.newContents, path: props.file.path}));
const collapsible = computed(() => ({isOpen: !props.isCollapsed, onOpenChange: openChanged}));

/**
 * A file's height before it has rendered: its header, plus a row for each
 * line of its longer side. That is an upper bound on its diff rows.
 */
const placeholderHeight = computed(() => {
  if (measured.value?.layout === layout.value) return measured.value.height;
  if (props.isCollapsed) return FILE_HEADER_PX;
  const rows = Math.max(lineCount(props.file.oldContents), lineCount(props.file.newContents));
  return FILE_HEADER_PX + rows * DIFF_ROW_PX;
});

watch([slot, () => props.viewport], ([element, viewport], _, onCleanup) => {
  if (!element || !viewport) return;
  if (typeof IntersectionObserver === 'undefined') {
    isNear.value = true;
    return;
  }
  const intersection = new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    if (entry) isNear.value = entry.isIntersecting;
  }, {root: viewport, rootMargin: '800px 0px'});
  intersection.observe(element);
  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(entries => {
    const entry = entries.at(-1);
    if (entry && isNear.value && !element.firstElementChild?.hasAttribute('data-placeholder')) {
      const height = entry.contentRect.height;
      if (measured.value?.layout !== layout.value || measured.value.height !== height) measured.value = {layout: layout.value, height};
    }
  });
  resize?.observe(element);
  onCleanup(() => { intersection.disconnect(); resize?.disconnect(); });
}, {flush: 'post'});
</script>

<template>
  <CodeDiff v-if="mount === 'all'" :source="source" :view-mode="viewMode" :language="language" :collapsible="collapsible" />
  <div v-else ref="slot" class="code-diff-perf-file">
    <CodeDiff v-if="isNear" :source="source" :view-mode="viewMode" :language="language" :collapsible="collapsible" />
    <div v-else aria-hidden="true" data-placeholder :style="{height: `${placeholderHeight}px`}" />
  </div>
</template>

<style scoped>
.code-diff-perf-file { min-inline-size: 0; }
</style>
