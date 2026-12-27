<script setup>
import { h, computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import * as kit from '@syntrofic/core'
import { Theme } from '@syntrofic/core/theme'
import { neutralTheme } from '@syntrofic/theme-neutral/built'
import { lang } from '../locale'
import { sample } from './sample.js'
const props = defineProps({
  item: Object,
  values: Object,
  theme: String,
  mode: String,
  compare: Boolean,
  revision: Number,
})
const emit = defineEmits(['change'])
const frame = ref(null),
  ack = ref(0)
const renderDemo = () => sample(h, kit, props.item, props.values, (v) => emit('change', v), true)
const payload = computed(() =>
  JSON.stringify({
    type: 'render',
    ack: ack.value,
    slug: props.item.slug,
    values: props.values,
    theme: 'neutral',
    locale: lang.value,
    mode: props.mode,
    revision: props.revision,
  })
)
function send() {
  frame.value?.contentWindow.postMessage(JSON.parse(payload.value), location.origin)
}
function receive(e) {
  if (
    e.origin === location.origin &&
    e.source === frame.value?.contentWindow &&
    e.data?.type === 'change' &&
    e.data.slug === props.item.slug &&
    e.data.revision === props.revision
  ) {
    ack.value = e.data.sequence
    emit('change', e.data.value)
  }
}
watch(payload, send)
onMounted(() => {
  window.addEventListener('message', receive)
  send()
})
onBeforeUnmount(() => window.removeEventListener('message', receive))
</script>
<template>
  <div
    class="previews"
    :class="{
      paired: compare,
      tall: item.id === 'Calendar',
      roomy: compare && ['Selector', 'DateInput', 'TimeInput', 'Tooltip'].includes(item.id),
    }"
  >
    <section class="panel preview">
      <div v-if="compare" class="between caption"><strong>Astryx Vue 3</strong> v0.7.21</div>
      <Theme :theme="neutralTheme" :mode="mode"
        ><div class="demo-area"><renderDemo :key="item.id + revision" /></div
      ></Theme>
    </section>
    <section v-if="compare" class="panel preview">
      <div class="between caption"><strong>Astryx React</strong> v0.7.36</div>
      <iframe ref="frame" src="/reference.html" title="Astryx React" loading="lazy" @load="send" />
    </section>
  </div>
</template>
