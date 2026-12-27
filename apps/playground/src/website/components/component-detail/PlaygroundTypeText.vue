<script setup lang="ts">
// PropTypeText from upstream PlaygroundPropsTable.tsx: rows whose type
// references resolvable named types render inline definition triggers with
// the dimmed default suffix; other rows use the formatType rendering
// (one enum option per line, default in bold with a trailing " (default)").

import type {PropDoc, TypeDefinition} from '../../data/componentLibrary';
import {formatTypeSegments, hasTypeRefs} from './playground/formatType';
import TypeRefText from './TypeRefText.vue';

const props = defineProps<{
  prop: PropDoc;
  typeDefs: TypeDefinition[];
}>();
</script>

<template>
  <template v-if="hasTypeRefs(prop, typeDefs)">
    <TypeRefText
      :text="prop.type"
      :type-refs="prop.typeRefs"
      :type-defs="typeDefs" />
    <span v-if="prop.default != null" class="cd-ptt-dim"> (default: {{ prop.default }})</span>
  </template>
  <template v-else>
    <template v-for="(segment, si) in formatTypeSegments(prop.type, prop.default)" :key="si">
      <span v-if="segment.dimmed" class="cd-ptt-dim">{{ segment.text }}</span><template v-else><b v-if="segment.isDefault">{{ segment.text }}</b><template v-else>{{ segment.text }}</template>{{ segment.suffix ?? '' }}</template>
      <br v-if="segment.breakAfter" />
    </template>
  </template>
</template>

<style scoped>
.cd-ptt-dim {
  opacity: 0.6;
}
</style>
