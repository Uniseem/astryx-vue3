<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import MotionLoopRig from './MotionLoopRig.vue';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLayerRig from './MotionLayerRig.vue';
import {motionLabHref} from './motionLabNavigation';
import {CORRECTED_EXIT_RULE, GUIDANCE_CONFLICTS, PUBLISHED_PAGE_URL, PUBLISHED_SECTIONS, SOURCES, type GuidanceConflict} from './publishedGuidance';

const severity: Record<GuidanceConflict['severity'], {variant: 'error' | 'warning' | 'success'; question: string}> = {
  reversal: {variant: 'error', question: 'Two documents give opposite instructions. One of them has to move first.'},
  overreach: {variant: 'warning', question: 'The proposal claims more than its own cited sources support, and the published text sits closer to them. Narrow the proposal rather than rewriting the page.'},
  extension: {variant: 'warning', question: 'The page is not wrong, it is incomplete. Does the proposal extend it or replace it?'},
  aligned: {variant: 'success', question: 'No conflict. Can the rubric cite this paragraph instead of re-arguing it?'},
};
const reversals = GUIDANCE_CONFLICTS.filter(item => item.severity === 'reversal');
const extensions = GUIDANCE_CONFLICTS.filter(item => item.severity === 'extension');
const aligned = GUIDANCE_CONFLICTS.filter(item => item.severity === 'aligned');
const rewrite = new Set(reversals.map(item => item.section));
const noted = PUBLISHED_SECTIONS.filter(item => item.stale != null);
function titleOf(id: string): string {
  const words = id.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
</script>

<template>
  <MotionLabPageFrame title="Against the published page"
    intro="Every proposal in the brief, beside the paragraph of astryx.atmeta.com/docs/motion it lands on. Quotes are verbatim, so this page can be diffed against the live one."
    decides="Which proposals are bug fixes, which are reversals of published guidance, and which overreach their own sources.">
    <template #badges><Badge variant="error" :label="`${reversals.length} reversals`" /></template>
    <Banner status="error" :title="`${reversals.length} of the ${GUIDANCE_CONFLICTS.length} conflicts reverse published guidance`">
      <template #description>
        The brief reads the exit gap as historical accident. It is not: the published Movement Principles tell authors that tooltips, hover
        cards and dropdown menus may disappear instantly, and Respecting User Preferences tells them to replace animation with instant state
        changes. Those two proposals are <strong>policy changes, not bug fixes</strong> — they need a decision and an owner rather than a diff.
        The doc rewrite has to ship in the same stack as the code, or the rubric starts failing components for doing what the docs still tell the next author to do.
      </template>
      <template #end-content><Link :href="PUBLISHED_PAGE_URL" target="_blank" rel="noopener noreferrer">Read the live page</Link></template>
    </Banner>
    <HStack :gap="2" wrap="wrap">
      <Badge variant="error" :label="`${reversals.length} reversals`" />
      <Badge variant="warning" :label="`${extensions.length} extensions`" />
      <Badge variant="success" :label="`${aligned.length} aligned`" />
      <Text type="supporting" color="secondary">Severity is about the document, not the code: a reversal means the published page has to change before the proposal is legitimate.</Text>
    </HStack>
    <MotionLabDemoCard v-for="conflict in GUIDANCE_CONFLICTS" :key="conflict.id" :title="titleOf(conflict.id)"
      :question="severity[conflict.severity].question">
      <template #badges><Badge :variant="severity[conflict.severity].variant" :label="conflict.severity" /><Badge :label="conflict.section" /></template>
      <template #actions><Button variant="ghost" size="sm" label="See it in the lab" :href="motionLabHref(conflict.href)" /></template>
      <template #controls>
        <VStack :gap="3">
          <VStack :gap="1"><Text type="label" weight="semibold">Reading</Text><Text color="secondary">{{ conflict.reading }}</Text></VStack>
          <VStack :gap="1"><Text type="label" weight="semibold">Resolution</Text><Text color="secondary">{{ conflict.resolution }}</Text></VStack>
        </VStack>
      </template>
      <MotionLabComparePanes :panes="[{tone: 'before', label: `Published today — ${conflict.section}`}, {tone: 'after', label: 'Proposed in the brief'}]">
        <template #before>
          <VStack :gap="3">
            <Card :padding="3"><Text>“{{ conflict.published }}”</Text></Card>
            <MotionLayerRig v-if="conflict.id === 'exit-optional'" mode="before" label="Tooltip content" trigger-label="Hover me" />
            <MotionLoopRig v-else-if="conflict.id === 'reduced-motion-delete'" policy="delete" />
          </VStack>
        </template>
        <template #after>
          <VStack :gap="3">
            <Card :padding="3"><Text>“{{ conflict.proposed }}”</Text></Card>
            <MotionLayerRig v-if="conflict.id === 'exit-optional'" mode="after" label="Tooltip content" trigger-label="Hover me" />
            <MotionLoopRig v-else-if="conflict.id === 'reduced-motion-delete'" policy="degrade" />
          </VStack>
        </template>
      </MotionLabComparePanes>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">Where the exit rules come from</Heading>
      <Text color="secondary">Two of the conflicts above are marked <em>overreach</em> rather than <em>reversal</em>, which is a claim about evidence and so it should show its working. The brief cites Emil Kowalski’s animation guidance and beUI as references, so those are the standard it can be held to. Read against them the word “exit” comes apart into two rules with very different support.</Text>
      <VStack :gap="4">
        <Card v-for="entry in SOURCES" :key="entry.claim" variant="muted">
          <VStack :gap="2">
            <Text weight="semibold">{{ entry.claim }}</Text>
            <VStack v-for="source in entry.support" :key="source.source" :gap="0.5">
              <Text type="supporting" color="secondary">{{ source.source }}</Text>
              <Text class="motion-published__quote"><em>“{{ source.says }}”</em></Text>
            </VStack>
            <Text type="supporting">{{ entry.verdict }}</Text>
          </VStack>
        </Card>
      </VStack>
      <Banner status="success" title="The rule the sources actually support" :description="CORRECTED_EXIT_RULE">
        <template #end-content><Link :href="motionLabHref('/pages/motion-lab/exit-gap/')">Which surfaces that covers</Link></template>
      </Banner>
      <Heading :level="2">Scope of the doc rewrite</Heading>
      <Text color="secondary">
        {{ `${noted.length} of the ${PUBLISHED_SECTIONS.length} sections of the live page need something. Two of them are the reversals above and cannot be deferred: the rubric has no authority while the page contradicts it. The rest are additions — the page is accurate about what exists, and silent about how to choose.` }}
      </Text>
      <Card :padding="0" class="motion-published__table">
        <Table density="balanced">
          <TableHeader><TableRow><TableHeaderCell>Section</TableHeaderCell><TableHeaderCell>What it says today</TableHeaderCell>
            <TableHeaderCell>Scope</TableHeaderCell><TableHeaderCell>Note</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            <TableRow v-for="section in PUBLISHED_SECTIONS" :key="section.title">
              <TableCell><Text weight="semibold">{{ section.title }}</Text></TableCell>
              <TableCell><Text type="supporting" color="secondary">{{ section.summary }}</Text></TableCell>
              <TableCell><Badge v-if="rewrite.has(section.title)" variant="error" label="Rewrite" />
                <Badge v-else-if="section.stale" variant="warning" label="Add to" /><Badge v-else label="No change" /></TableCell>
              <TableCell><Text type="supporting" color="secondary">{{ section.stale ?? '—' }}</Text></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
    </VStack>
    <Text type="supporting" color="secondary">The rewrite is a deliverable in the brief already, listed last. On this reading it is a gate on the rubric rather than a write-up of work already done, which moves it earlier in the sequence than the timeline has it.</Text>
  </MotionLabPageFrame>
</template>

<style scoped>
.motion-published__quote { border-inline-start: 2px solid var(--color-border); padding-inline-start: 12px; max-inline-size: 62ch; }
.motion-published__table { overflow: auto; }
</style>
