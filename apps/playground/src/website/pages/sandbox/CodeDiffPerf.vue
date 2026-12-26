<script setup lang="ts">
// Adapted from Astryx Sandbox main @ c753a1b4 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, shallowRef, ref} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import CodeDiffPerfFile from './codeDiff/CodeDiffPerfFile.vue';
import {
  createMultiFileWorkload, createSingleFileWorkload, formatMegabytes, MULTI_FILE_WORKLOADS, SINGLE_FILE_LINES,
  type MultiFileWorkloadId, type SingleFileChange,
} from './codeDiff/benchmark';
import {describeView, useCodeDiffPerf, type Mount, type RunSubject, type Syntax, type ViewMode} from './codeDiff/useCodeDiffPerf';
import {formatCount, formatDuration} from './perfReadings';

const scenario = ref<'multi' | 'single'>('multi');
const preset = ref<MultiFileWorkloadId>('large');
const lineCount = ref('5000');
const change = ref<SingleFileChange>('sparse');
const viewMode = ref<ViewMode>('unified');
const syntax = ref<Syntax>('on');
const mount = ref<Mount>('visible');
const surface = shallowRef<InstanceType<typeof ScrollableArea> | null>(null);
const viewport = computed(() => surface.value?.el ?? null);
const {
  files, collapsed, run, scroll, interaction, busy, scrolling, runKey, error,
  runBenchmark, timeInteraction, toggleFile, scrollBenchmark,
} = useCodeDiffPerf(() => viewport.value);

const workload = computed(() => {
  if (scenario.value === 'single') return createSingleFileWorkload(Number(lineCount.value), change.value);
  const entry = MULTI_FILE_WORKLOADS.find(w => w.id === preset.value) ?? MULTI_FILE_WORKLOADS[0];
  const generated = createMultiFileWorkload(entry.files, entry.changedLines);
  return {...generated, label: `${entry.label}, ${generated.label}`};
});
const currentView = computed(() => ({viewMode: viewMode.value, syntax: syntax.value}));
const subject = computed<RunSubject>(() => ({
  label: workload.value.label, totalLines: workload.value.totalLines, changedLines: workload.value.changedLines,
  largestFileChangedLines: workload.value.largestFileChangedLines, ...currentView.value, mount: mount.value,
}));
const shown = computed(() => run.value?.subject ?? subject.value);
const controlsDisabled = computed(() => busy.value || scrolling.value);
const language = computed(() => syntax.value === 'on' ? undefined : 'plaintext');
// Lines across both sides of every file, as the reader's input.
function countLines(text: string | null): number {
  return text == null || text === '' ? 0 : text.split('\n').length;
}
const inputLines = computed(() => files.value.reduce((total, file) =>
  total + countLines(file.oldContents) + countLines(file.newContents), 0));
const badges = computed(() => [
  shown.value.label, `${shown.value.changedLines.toLocaleString()} changed lines`,
  `largest file ${shown.value.largestFileChangedLines.toLocaleString()} changed`,
  `${shown.value.totalLines.toLocaleString()} file lines`, `${inputLines.value.toLocaleString()} input lines`,
  shown.value.viewMode, shown.value.syntax === 'on' ? 'highlighted' : 'plain',
  shown.value.mount === 'visible' ? 'mounted on screen' : 'all mounted',
]);
const readings = computed(() => [
  {label: 'First file on screen', value: formatDuration(run.value?.firstFileMs ?? null)},
  {label: 'Full render', value: formatDuration(run.value?.renderMs ?? null)},
  {label: 'Long tasks (count / total)', value: run.value?.longTasks == null
    ? '—' : `${run.value.longTasks} / ${formatDuration(run.value.longTaskMs)}`},
  {label: 'DOM nodes', value: formatCount(run.value?.domNodes ?? null)},
  {label: 'Heap growth', value: formatMegabytes(run.value?.heapBytes ?? null)},
  {label: `Scroll (fps / dropped / long tasks)${scroll.value ? `, ${describeView(scroll.value)}` : ''}`,
    value: scroll.value ? `${scroll.value.fps} / ${scroll.value.droppedFrames} / ${scroll.value.longTasks ?? '—'}` : '—'},
  {label: interaction.value ? `${interaction.value.label}, ${describeView(interaction.value)}` : 'Last interaction',
    value: formatDuration(interaction.value?.ms ?? null)},
]);

function changeViewMode(next: string): void {
  if (next !== 'unified' && next !== 'split') return;
  timeInteraction(`Switch to ${next}`, {viewMode: next, syntax: syntax.value}, () => { viewMode.value = next; });
}
function changeSyntax(next: string): void {
  if (next !== 'on' && next !== 'off') return;
  timeInteraction(`Syntax ${next === 'on' ? 'highlighted' : 'plain'}`, {viewMode: viewMode.value, syntax: next},
    () => { syntax.value = next; });
}
function collapseAll(): void {
  timeInteraction('Collapse all', currentView.value, () => { collapsed.value = new Set(files.value.map(file => file.path)); });
}
function expandAll(): void {
  timeInteraction('Expand all', currentView.value, () => { collapsed.value = new Set(); });
}
function changeCollapsed(path: string, next: boolean): void {
  toggleFile(path, next, currentView.value);
}
</script>

<template>
  <div class="code-diff-perf">
    <AppShell :content-padding="4" height="fill">
      <VStack :gap="4">
        <VStack :gap="1">
          <Heading :level="2">CodeDiff Performance</Heading>
          <Text type="body" color="secondary">
            Render a whole change set, one CodeDiff per file, while observing the first file on screen, the full render,
            long tasks, DOM size, heap, scroll frames, and collapse, expand and view switches.
          </Text>
        </VStack>
        <Section variant="muted" :padding="3" :dividers="['bottom']">
          <HStack :gap="4" vAlign="center" wrap="wrap">
            <SegmentedControl label="Workload" :value="scenario" :is-disabled="controlsDisabled" size="sm"
              :onChange="value => { if (value === 'multi' || value === 'single') scenario = value; }">
              <SegmentedControlItem value="multi" label="Many files" />
              <SegmentedControlItem value="single" label="One file" />
            </SegmentedControl>
            <SegmentedControl v-if="scenario === 'multi'" label="Size" :value="preset" :is-disabled="controlsDisabled" size="sm"
              :onChange="value => { preset = value as MultiFileWorkloadId; }">
              <SegmentedControlItem v-for="entry in MULTI_FILE_WORKLOADS" :key="entry.id" :value="entry.id" :label="entry.label" />
            </SegmentedControl>
            <template v-else>
              <SegmentedControl label="Lines" :value="lineCount" :is-disabled="controlsDisabled" size="sm"
                :onChange="value => { lineCount = value; }">
                <SegmentedControlItem v-for="lines in SINGLE_FILE_LINES" :key="lines" :value="String(lines)" :label="lines.toLocaleString()" />
              </SegmentedControl>
              <SegmentedControl label="Change" :value="change" :is-disabled="controlsDisabled" size="sm"
                :onChange="value => { if (value === 'sparse' || value === 'rewrite') change = value; }">
                <SegmentedControlItem value="sparse" label="Sparse edits" />
                <SegmentedControlItem value="rewrite" label="Full rewrite" />
              </SegmentedControl>
            </template>
            <SegmentedControl label="View" :value="viewMode" :is-disabled="controlsDisabled" size="sm" :onChange="changeViewMode">
              <SegmentedControlItem value="unified" label="Unified" />
              <SegmentedControlItem value="split" label="Split" />
            </SegmentedControl>
            <SegmentedControl label="Syntax" :value="syntax" :is-disabled="controlsDisabled" size="sm" :onChange="changeSyntax">
              <SegmentedControlItem value="on" label="Highlighted" />
              <SegmentedControlItem value="off" label="Plain" />
            </SegmentedControl>
            <SegmentedControl label="Mount" :value="mount" :is-disabled="controlsDisabled" size="sm"
              :onChange="value => { if (value === 'visible' || value === 'all') mount = value; }">
              <SegmentedControlItem value="visible" label="On screen" />
              <SegmentedControlItem value="all" label="All" />
            </SegmentedControl>
            <Button label="Run benchmark" :is-disabled="controlsDisabled" :onClick="() => runBenchmark(workload, subject)" />
            <Button label="Scroll test" variant="secondary" :is-disabled="!files.length || controlsDisabled"
              :onClick="() => scrollBenchmark(currentView)" />
            <Button label="Collapse all" variant="secondary" :is-disabled="!files.length || controlsDisabled" :onClick="collapseAll" />
            <Button label="Expand all" variant="secondary" :is-disabled="!files.length || controlsDisabled" :onClick="expandAll" />
          </HStack>
        </Section>
        <Text v-if="error" role="alert" class="code-diff-perf__error">{{ error }}</Text>
        <Grid :columns="{minWidth: 360, max: 2}" :gap="4">
          <Card :padding="3">
            <VStack :gap="3">
              <Heading :level="3">Run metrics</Heading>
              <HStack :gap="2" wrap="wrap">
                <Badge v-for="(badge, index) in badges" :key="index" :label="badge" />
              </HStack>
              <Grid :columns="2" :gap="3">
                <VStack v-for="reading in readings" :key="reading.label" :gap="0.5">
                  <Text type="label">{{ reading.label }}</Text>
                  <Text type="code">{{ reading.value }}</Text>
                </VStack>
              </Grid>
              <Text type="body" color="secondary">
                Full render runs from the commit to the next painted frame; first file on screen runs from the commit to the
                paint after a rendered diff first appears. A long task is a main-thread task over 50 ms; a dropped frame is a
                gap over 20 ms. A reading the browser cannot give (long tasks without the Long Tasks API, a heap reading that
                does not move) shows as a dash. Badges name the workload the run was measured on; the scroll and interaction
                readings name the view they were taken in. The scroll test moves the list from top to bottom over four seconds.
                With Mount on screen, a file renders only near the viewport: DOM size and heap cover what is on screen, full
                render is the paint the first files appear in, and scrolling includes mounting files. Mount all renders the
                whole change set at once, which can exhaust a phone's memory.
              </Text>
            </VStack>
          </Card>
          <Card :padding="3">
            <!-- A named scroll area keeps a keyboard stop for the list, even
                 when the files on screen unmount (AST-025 FR12). -->
            <ScrollableArea :key="runKey" ref="surface" label="Rendered change set" :height="616">
              <VStack :gap="3">
                <CodeDiffPerfFile v-for="file in files" :key="file.path" :mount="shown.mount" :viewport="viewport"
                  :file="file" :view-mode="viewMode" :language="language" :is-collapsed="collapsed.has(file.path)"
                  @collapsed-change="changeCollapsed" />
              </VStack>
            </ScrollableArea>
          </Card>
        </Grid>
      </VStack>
    </AppShell>
  </div>
</template>

<style scoped>
.code-diff-perf { block-size: 100dvh; }
.code-diff-perf__error { color: var(--color-text-red); }
</style>
