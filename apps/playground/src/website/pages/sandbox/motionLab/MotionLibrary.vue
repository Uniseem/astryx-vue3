<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {AUDIT_COUNTS, TRANSFORM_TRANSITIONS} from './__generated__/motionAudit';
import {ALREADY_RIGHT, BLOCKERS, CHEAP_WINS, MOTION_BUNDLE_KB, buttonFindings} from './libraryCompat';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionPressRig from './MotionPressRig.vue';
import {motionLabHref} from './motionLabNavigation';

const pressPanes = [
  {tone: 'before', label: 'transition: transform — today'},
  {tone: 'neutral', label: 'transition: scale — the middle path'},
  {tone: 'after', label: 'no transition — what the brief proposes'},
] as const;
const transformComponents = [...new Set(TRANSFORM_TRANSITIONS.map(site => site.component))];
const buttonSites = buttonFindings().transformSites.map(site => `${site.file}:${site.line}`);
</script>

<template>
  <MotionLabPageFrame title="Motion library compatibility"
    intro="What a team that installs motion.dev runs into today, and the smallest set of changes that makes Astryx compose with it. Three blockers, in the order they bite."
    decides="The three blockers, and whether Button keeps its press transition.">
    <template #badges><Badge variant="info" label="CSS-first" /></template>
    <Banner status="info" title="Stay CSS-first and become explicitly compatible"
      :description="`Astryx should not ship Motion: ~${MOTION_BUNDLE_KB}KB and a runtime on every consumer, to fix nothing the CSS path is failing at. But a consumer who installs it themselves should find that Astryx composes cleanly, and today three things stop that. Two of the three are already on the roadmap under other names.`" />
    <MotionLabDemoCard v-for="(blocker, index) in BLOCKERS" :key="blocker.id" :title="`${index + 1}. ${blocker.title}`" :question="blocker.symptom">
      <template #badges><Badge variant="error" :label="blocker.severity" /></template>
      <MotionLabComparePanes v-if="blocker.id === 'transform-transitions'" :panes="pressPanes">
        <template #before><MotionPressRig technique="transform" /></template>
        <template #neutral><MotionPressRig technique="scale" /></template>
        <template #after><MotionPressRig technique="none" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <VStack :gap="1"><Text type="label" weight="semibold">Cause</Text><Text color="secondary">{{ blocker.cause }}</Text></VStack>
        <VStack :gap="1"><Text type="label" weight="semibold">Fix</Text><Text color="secondary">{{ blocker.fix }}</Text></VStack>
        <template v-if="blocker.id === 'transform-transitions'">
          <Banner status="warning" :title="`Measured: ${AUDIT_COUNTS.transformTransitions} sites across ${AUDIT_COUNTS.transformTransitionComponents} components — the brief's &quot;20+&quot; was right`">
            <template #description>
              <template v-if="buttonSites.length">{{ `Button is in the list, at ${buttonSites.join(', ')}: it declares transform in its transition property list and takes scale(0.98) on :active. The brief calls it the worst case because it is the most-wrapped component, and the measurement agrees. Two earlier versions of the audit script reported far fewer sites and no Button at all — a wrapped value and a nested StyleX rule each hid matches. The brief was closer than the tool twice.` }}</template>
              <template v-else>Button is absent from the measured data, which contradicts the brief. Re-check the scanner before acting on this.</template>
            </template>
          </Banner>
          <Card :padding="0" class="motion-library__table">
            <Table density="compact">
              <TableHeader><TableRow><TableHeaderCell>Component</TableHeaderCell><TableHeaderCell>Site</TableHeaderCell><TableHeaderCell>Declaration</TableHeaderCell></TableRow></TableHeader>
              <TableBody>
                <TableRow v-for="site in TRANSFORM_TRANSITIONS" :key="`${site.file}:${site.line}`">
                  <TableCell><Text weight="semibold">{{ site.component }}</Text></TableCell>
                  <TableCell><Text type="code">{{ site.file }}:{{ site.line }}</Text></TableCell>
                  <TableCell><Text type="code" color="secondary">{{ site.decl ?? '—' }}</Text></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
          <Text type="supporting" color="secondary">{{ `${transformComponents.length} components, and the shape of the list is chevrons and menus rather than roots: ${transformComponents.join(', ')}. A consumer animating a chevron is rare; a consumer animating a Button is not, which is why the brief's framing mattered and why the correction changes the priority.` }}</Text>
        </template>
        <VStack :gap="1"><Text type="label" weight="semibold">Cost</Text><Text color="secondary">{{ blocker.cost }}</Text></VStack>
        <Text v-if="blocker.id === 'overlay-exit'" type="supporting" color="secondary">
          Same mechanism as the CSS exit gap: <Link :href="motionLabHref('/pages/motion-lab/exit-gap/')">see it fail natively</Link>. One fix closes both, and doing them apart means solving top-layer retention twice.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">Cheap wins</Heading>
      <Text color="secondary">What moves Astryx from “wrappable with caveats” to Motion-friendly for everything except overlay exits. None of these needs the composition decision.</Text>
      <Grid :columns="{minWidth: 280}" :gap="3">
        <Card v-for="win in CHEAP_WINS" :key="win.id" :padding="4">
          <VStack :gap="1.5"><Text weight="semibold">{{ win.title }}</Text><Text type="supporting" color="secondary">{{ win.detail }}</Text>
            <Badge v-if="win.evidence" :label="win.evidence" /></VStack>
        </Card>
      </Grid>
      <Text type="supporting" color="secondary">The ref gap is the one number on this page the lab cannot check: the audit reads the built package’s styles, not its prop types, so the brief’s “eight overlay components” is unverified here.</Text>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">What already works</Heading>
      <Text color="secondary">Astryx is structurally better placed for this than most CSS-first systems, and the part that usually needs a rewrite is the part that is already right.</Text>
      <Grid :columns="{minWidth: 260}" :gap="3">
        <Card v-for="item in ALREADY_RIGHT" :key="item.title" :padding="4">
          <VStack :gap="1.5"><HStack :gap="1.5" vAlign="center"><Badge variant="success" label="ok" /><Text weight="semibold">{{ item.title }}</Text></HStack>
            <Text type="supporting" color="secondary">{{ item.detail }}</Text></VStack>
        </Card>
      </Grid>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.motion-library__table { overflow: auto; }
</style>
