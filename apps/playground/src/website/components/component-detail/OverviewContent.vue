<script setup lang="ts">
import {computed, ref} from 'vue';
import {useMediaQuery} from '@syntrofic/core/composables';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Heading, Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Stack';
import {
  exampleAnchorId,
  hasInteractivePlayground,
  type ComponentEntry,
  type ComponentExamplePayload,
} from '../../data/componentLibrary';
import Anatomy from './Anatomy.vue';
import BestPractices from './BestPractices.vue';
import CodeExampleBlock from './CodeExampleBlock.vue';
import ComponentPreviewTheme from './ComponentPreviewTheme.vue';
import ExampleAnchor from './ExampleAnchor.vue';
import ExampleBlock from './ExampleBlock.vue';
import LiveExamplePreview from './LiveExamplePreview.vue';
import HookSignature from './HookSignature.vue';
import MarkdownText from './MarkdownText.vue';
import PropsTable from './PropsTable.vue';
import {useZeroSizeRecovery} from './zeroSizeRecovery';

/**
 * The Overview tab (or the whole body when a component has no tabs) —
 * mirrors `OverviewContent` in upstream ComponentDetailClient.tsx: showcase,
 * Usage section with the import statement, anatomy, best practices, hook
 * signature or props table, authored examples.
 */
const props = defineProps<{
  comp: ComponentEntry;
  pkg: string | undefined;
  pkgVersion: string | undefined;
  payload: ComponentExamplePayload | null;
}>();

const isHook = computed(() => props.comp.params != null);
const importCode = computed(() => {
  const importFrom = props.comp.importPath ?? `${props.pkg}/${props.comp.directory}`;
  return `import {${props.comp.moduleName}} from '${importFrom}'`;
});
const hasPlayground = computed(() => hasInteractivePlayground(props.comp));
const examples = computed(() => props.payload?.examples ?? []);
const showcase = computed(() => props.payload?.showcase ?? null);
const hasShowcase = computed(() => showcase.value != null);
const showcaseAnchor = computed(() => {
  const basename = showcase.value?.basename;
  return basename ? exampleAnchorId(basename) : undefined;
});
const hasExamplesSection = computed(() => examples.value.length > 0);

// Showcase stage mirrors upstream ShowcasePreview: wide viewports mount the
// preview directly between the gutters; small ones wrap it in a shrink-1000
// min-content box so the gutters give up their space first. SideNav showcases
// take a content-height wrapper so the stage can center them.
const isSmall = useMediaQuery('(max-width: 768px)');
const showcaseFrame = ref<HTMLElement | null>(null);
const showcaseLoaded = computed(() => (showcase.value != null ? showcase.value : null));
const {recovered: showcaseRecovered} = useZeroSizeRecovery(showcaseFrame, showcaseLoaded, isSmall);
const isSideNavShowcase = computed(() => {
  const base = showcase.value?.basename ?? '';
  return base.startsWith('SideNav');
});
</script>

<template>
  <VStack :gap="8" class="cd-overview-prose">
    <ExampleAnchor v-if="hasShowcase" :id="showcaseAnchor">
      <ComponentPreviewTheme>
        <Card variant="muted" :padding="0">
          <div ref="showcaseFrame" class="cd-showcase-stage">
            <div v-if="isSmall" class="cd-showcase-stage__item" :style="showcaseRecovered ? {width: '100%'} : undefined">
              <LiveExamplePreview :registry-item-path="showcase?.registryItemPath" :html="showcase?.html ?? ''" />
            </div>
            <div v-else-if="isSideNavShowcase" :style="showcaseRecovered ? {width: '100%'} : undefined">
              <LiveExamplePreview :registry-item-path="showcase?.registryItemPath" :html="showcase?.html ?? ''" />
            </div>
            <div v-else-if="showcaseRecovered" style="width: 100%">
              <LiveExamplePreview :registry-item-path="showcase?.registryItemPath" :html="showcase?.html ?? ''" />
            </div>
            <LiveExamplePreview v-else :registry-item-path="showcase?.registryItemPath" :html="showcase?.html ?? ''" />
          </div>
        </Card>
      </ComponentPreviewTheme>
    </ExampleAnchor>

    <VStack v-if="comp.usage" :gap="4">
      <Heading :level="2" type="display-3">Usage</Heading>
      <MarkdownText type="large" weight="normal" :children="comp.usage.description" />
      <CodeExampleBlock :code="importCode" language="ts" width="100%" has-copy-button />
      <!-- Anatomy before best practices, matching the CLI's section order. -->
      <Anatomy v-if="comp.usage.anatomy?.length" :elements="comp.usage.anatomy" />
      <BestPractices v-if="comp.usage.bestPractices?.length" :items="comp.usage.bestPractices" />
    </VStack>

    <HookSignature
      v-if="isHook && comp.params && comp.returns"
      :params="comp.params"
      :returns="comp.returns"
      :type-defs="comp.typeDefs" />

    <PropsTable
      v-if="!isHook && !hasPlayground && comp.props.length > 0"
      :props="comp.props"
      heading="Props" />

    <template v-if="hasExamplesSection">
      <VStack :gap="4">
        <Heading :level="2" type="display-3">Examples</Heading>
        <Text type="large" weight="normal">Common configurations, variations, and states.</Text>
      </VStack>
      <VStack :gap="10">
        <ExampleBlock
          v-for="example in examples"
          :key="example.anchorId"
          :entry="example"
          :component-name="comp.name" />
      </VStack>
    </template>

  </VStack>
</template>

<style scoped>
/* Match the docs article body treatment (16px / 1.75) scoped to the Overview
   prose, mirroring upstream's overviewProse type-scale override. */
.cd-overview-prose {
  font-size: 1rem;
  line-height: 1.75;
  --text-body-size: 1rem;
  --text-body-leading: 1.75;
}
/* Upstream showcase stage: 16:9 flex stage with inline gutters. */
.cd-showcase-stage {
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: safe center;
}
.cd-showcase-stage::before,
.cd-showcase-stage::after {
  content: '';
  flex-grow: 0;
  flex-shrink: 0.5;
  flex-basis: var(--spacing-4);
  min-width: 0;
}
.cd-showcase-stage__item {
  /* Small viewport wrapper: the high shrink factor makes the wrapper shrink
     before the gutters do (upstream small-stage branch). */
  flex: 0 1000 auto;
  min-width: min-content;
}
@media (max-width: 768px) {
  .cd-showcase-stage {
    aspect-ratio: auto;
    min-height: 160px;
  }
}
</style>
