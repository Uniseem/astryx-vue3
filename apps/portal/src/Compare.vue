<script setup>
import { computed, ref, watch } from 'vue'
import { useTheme } from '@syntrofic/core/theme'
import { Button } from '@syntrofic/core/Button'
import { Tab, TabList } from '@syntrofic/core/TabList'
import { CodeBlock } from '@syntrofic/core/CodeBlock'
import { navigate } from '../router'
import { items } from './catalog.js'
import { makeCode } from './sample.js'
import Preview from './Preview.vue'
import './demo.css'
const props = defineProps({ name: String })
const theme = useTheme()
const selected = computed(() => items.find((i) => i.id === props.name))
const values = ref({})
const version = ref(0)
const format = ref('vue')
function reset() {
  values.value = { ...selected.value.initial }
  version.value++
}
watch(selected, reset, { immediate: true })
function change(value) {
  if (selected.value.model) values.value[selected.value.model] = value
}
</script>
<template>
  <div class="ax-compare">
    <div class="between">
      <select
        aria-label="Compare component"
        :value="selected.id"
        @change="navigate('/components/' + $event.target.value + '?tab=compare')"
      >
        <option v-for="it in items" :value="it.id" :key="it.id">{{ it.id }}</option>
      </select>
      <Button label="Reset" variant="ghost" @click="reset" />
    </div>
    <Preview
      :key="selected.id"
      :item="selected"
      :values="values"
      :mode="theme.mode"
      :revision="version"
      compare
      @change="change"
    />
    <div v-if="selected.model" class="state-bar" aria-live="polite">
      Current value <code>{{ values[selected.model] ?? '—' }}</code>
    </div>
    <div class="bindings">
      <label v-for="(control, key) in selected.controls" :key="key">
        <code>{{ key }}</code>
        <select v-if="Array.isArray(control)" v-model="values[key]" translate="no">
          <option v-for="opt in control" :key="opt" :value="opt">{{ opt }}</option>
        </select>
        <input v-else-if="typeof control === 'boolean'" v-model="values[key]" type="checkbox" />
        <input v-else v-model="values[key]" maxlength="80" />
      </label>
    </div>
    <TabList v-model:value="format" has-divider
      ><Tab label="Vue" value="vue" /><Tab label="React" value="react"
    /></TabList>
    <CodeBlock
      :code="makeCode(selected, values, format === 'vue')"
      :language="format === 'vue' ? 'vue' : 'tsx'"
      has-copy-button
      width="100%"
    />
  </div>
</template>
<style>
.ax-compare {
  display: grid;
  gap: var(--spacing-4);
  grid-template-columns: minmax(0, 1fr);
  font-size: var(--text-body-size);
  color: var(--color-text-primary);
}
.ax-compare .between,
.ax-compare .bindings label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  flex-wrap: wrap;
}
.ax-compare .previews {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-3);
}
.ax-compare .previews.tall {
  --demo-height: 24rem;
}
.ax-compare .previews.roomy {
  --demo-height: 26rem;
}
.ax-compare .preview {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-container);
  overflow: hidden;
}
.ax-compare .caption {
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--color-background-muted);
}
.ax-compare iframe {
  width: 100%;
  height: var(--demo-height, 15rem);
  border: 0;
  display: block;
}
.ax-compare .bindings {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  gap: var(--spacing-4);
  padding-block: var(--spacing-4);
}
.ax-compare select,
.ax-compare input {
  background: var(--color-background-surface);
  color: inherit;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-element);
  padding: var(--spacing-2);
  max-width: 100%;
  font: inherit;
}
.ax-compare input[type='checkbox'] {
  width: 20px;
  height: 20px;
  accent-color: var(--color-accent);
}
@media (max-width: 740px) {
  .ax-compare .previews {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
