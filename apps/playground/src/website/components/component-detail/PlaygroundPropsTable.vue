
<script setup lang="ts">
// Vue replication of apps/docsite/src/components/component-detail/PlaygroundPropsTable.tsx
// — props table rows with inline controls that write typed prop values.

import {computed} from 'vue';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useMediaQuery} from '@syntrofic/core/composables';
import type {PropDoc, TypeDefinition} from '../../data/componentLibrary';
import type {KnobProp} from './playground/interactiveState';
import MarkdownText from './MarkdownText.vue';
import PlaygroundInlineControl from './PlaygroundInlineControl.vue';
import PlaygroundTypeText from './PlaygroundTypeText.vue';

const props = defineProps<{
  props: PropDoc[];
  typeDefs: TypeDefinition[];
  knobs: KnobProp[];
  state: Record<string, unknown>;
}>();
const emit = defineEmits<{
  propChange: [name: string, value: unknown];
}>();
const onPropChange = (name: string, value: unknown) => emit('propChange', name, value);

const isMobile = useMediaQuery('(max-width: 768px)');

const required = computed(() =>
  props.props
    .filter(p => p.required)
    .toSorted((a, b) => a.name.localeCompare(b.name)),
);
const optional = computed(() =>
  props.props
    .filter(p => !p.required)
    .toSorted((a, b) => a.name.localeCompare(b.name)),
);

const knobMap = computed(
  () => new Map(props.knobs.map(k => [k.row.name, k])),
);
const knobFor = (name: string) => knobMap.value.get(name);
</script>

<template>
  <div class="cd-playground-props">
    <template v-if="required.length > 0">
      <Heading :level="4" color="secondary">Required</Heading>
      <div v-for="prop in required" :key="prop.name">
        <Divider />
        <!-- mobile: vertical rows -->
        <VStack v-if="isMobile" :gap="2" class="cd-prop-row-mobile">
          <Text type="body" weight="bold">{{ prop.name }}</Text>
          <Text type="code" display="block">
            <PlaygroundTypeText :prop="prop" :type-defs="typeDefs" />
          </Text>
          <MarkdownText
            v-if="prop.description != null && prop.description !== ''"
            type="body"
            color="secondary"
            :children="prop.description" />
          <PlaygroundInlineControl
            v-if="knobFor(prop.name)"
            :control="knobFor(prop.name)!.control"
            :value="state[prop.name]"
            :prop="prop"
            @change="(next: unknown) => onPropChange(prop.name, next)" />
        </VStack>
        <!-- desktop: three columns — 200px name / flexible type+description / 200px control -->
        <HStack v-else :gap="3" class="cd-prop-row">
          <div class="cd-prop-name">
            <Text type="body" weight="bold">{{ prop.name }}</Text>
          </div>
          <div class="cd-prop-type">
            <Text type="code" display="block">
              <PlaygroundTypeText :prop="prop" :type-defs="typeDefs" />
            </Text>
            <MarkdownText
              v-if="prop.description != null && prop.description !== ''"
              type="body"
              color="secondary"
              class="cd-prop-desc"
              :children="prop.description" />
          </div>
          <div v-if="knobFor(prop.name)" class="cd-prop-control">
            <PlaygroundInlineControl
              :control="knobFor(prop.name)!.control"
              :value="state[prop.name]"
              :prop="prop"
              @change="(next: unknown) => onPropChange(prop.name, next)" />
          </div>
        </HStack>
      </div>
    </template>

    <template v-if="optional.length > 0">
      <Heading :level="4" color="secondary" class="cd-optional-heading">Optional</Heading>
      <div v-for="prop in optional" :key="prop.name">
        <Divider />
        <VStack v-if="isMobile" :gap="2" class="cd-prop-row-mobile">
          <Text type="body" weight="bold">{{ prop.name }}</Text>
          <Text type="code" display="block">
            <PlaygroundTypeText :prop="prop" :type-defs="typeDefs" />
          </Text>
          <MarkdownText
            v-if="prop.description != null && prop.description !== ''"
            type="body"
            color="secondary"
            :children="prop.description" />
          <PlaygroundInlineControl
            v-if="knobFor(prop.name)"
            :control="knobFor(prop.name)!.control"
            :value="state[prop.name]"
            :prop="prop"
            @change="(next: unknown) => onPropChange(prop.name, next)" />
        </VStack>
        <HStack v-else :gap="3" class="cd-prop-row">
          <div class="cd-prop-name">
            <Text type="body" weight="bold">{{ prop.name }}</Text>
          </div>
          <div class="cd-prop-type">
            <Text type="code" display="block">
              <PlaygroundTypeText :prop="prop" :type-defs="typeDefs" />
            </Text>
            <MarkdownText
              v-if="prop.description != null && prop.description !== ''"
              type="body"
              color="secondary"
              class="cd-prop-desc"
              :children="prop.description" />
          </div>
          <div v-if="knobFor(prop.name)" class="cd-prop-control">
            <PlaygroundInlineControl
              :control="knobFor(prop.name)!.control"
              :value="state[prop.name]"
              :prop="prop"
              @change="(next: unknown) => onPropChange(prop.name, next)" />
          </div>
        </HStack>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cd-prop-row {
  padding-block: 6px;
}
.cd-prop-row-mobile {
  padding-block: 8px;
}
.cd-prop-name {
  flex-basis: 200px;
  flex-shrink: 0;
}
.cd-prop-type {
  flex: 1;
  min-width: 0;
}
.cd-prop-control {
  flex-basis: 200px;
  flex-shrink: 0;
}
.cd-prop-desc {
  margin-top: 6px;
  display: block;
}
.cd-type-default {
  opacity: 0.6;
}
.cd-optional-heading {
  margin-top: 8px;
}
/* dimmed non-default suffix after a plain type string */
.cd-prop-type :deep(span[data-type='code']) > span:not(b) {
  opacity: 1;
}
</style>
