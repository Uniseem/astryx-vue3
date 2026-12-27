<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
// These detached roots live inside the main Vue theme. Keep the document
// color scheme and data-astryx-theme under the Vue provider's control.
import { Theme, ThemeNestingContext } from './node_modules/@astryxdesign/core/dist/theme/Theme.js'
import { neutralTheme } from '@astryxdesign/theme-neutral/built'
import { useTheme } from '@syntrofic/core/theme'
import { recipes } from './registry.js'
import './examples.css'

const props = defineProps<{ path: string }>()
const host = ref<HTMLElement>()
const theme = useTheme()
let root: ReturnType<typeof createRoot> | null = null
function update() {
  root?.render(
    h(
      ThemeNestingContext.Provider,
      { value: true },
      h(Theme, { theme: neutralTheme, mode: theme.mode }, h(recipes[props.path]))
    )
  )
}
onMounted(() => {
  if (host.value) {
    root = createRoot(host.value)
    update()
  }
})
watch(() => theme.mode, update)
onBeforeUnmount(() => {
  root?.unmount()
  root = null
})
</script>
<template>
  <div ref="host" :data-official-example="path" style="display: contents" />
</template>

<style>
.cd-overview-prose .cd-showcase-stage:has([data-official-example]) {
  align-items: safe center;
}
.cd-overview-prose
  .cd-showcase-stage:has([data-official-example='showcases/comment-pin/avatar-first-annotations']) {
  aspect-ratio: auto;
  padding-block: var(--spacing-4);
}
</style>
