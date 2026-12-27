<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of the Astryx Motion Lab rubric page (MIT).
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Heading, Text} from '@syntrofic/core/Text';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Link} from '@syntrofic/core/Link';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabRunner from './MotionLabRunner.vue';
import MotionLabTokenSlider from './MotionLabTokenSlider.vue';
import MotionBudgetMeter from './MotionBudgetMeter.vue';
import MotionCheckTickRig from './MotionCheckTickRig.vue';
import MotionInterruptRig from './MotionInterruptRig.vue';
import MotionLayerRig from './MotionLayerRig.vue';
import MotionLoopRig from './MotionLoopRig.vue';
import MotionOriginRig from './MotionOriginRig.vue';
import MotionOutlineMarkerRig from './MotionOutlineMarkerRig.vue';
import MotionPressRig from './MotionPressRig.vue';
import {motionLabHref} from './motionLabNavigation';
import {AUDIT_COUNTS, HARDCODED_SITES, NO_REDUCED_MOTION, TRANSFORM_TRANSITIONS} from './__generated__/motionAudit';
import {
  AUTOMATABLE_LABEL,
  GRANDFATHERING,
  MISSING_PRINCIPLE,
  PASS_BAR,
  RUBRIC_CRITERIA,
  SEVERITY_LABEL,
  SEVERITY_RULES,
  type Criterion,
} from './rubric';
import {COST_EVIDENCE, COST_LABEL, COST_RULE, COST_SUMMARY, COST_VARIANT, LOOP_INVENTORY} from './motionCost';

const severityVariant = {blocker: 'error', 'should-fix': 'warning', polish: 'neutral'} as const;
const automatableVariant = {yes: 'success', partly: 'info', no: 'neutral'} as const;

/** Only the criteria that can be watched get a rig; the rest say why not. */
const RIG_PANES: Record<string, ReadonlyArray<readonly ['before' | 'after' | 'neutral', string]>> = {
  frequency: [
    ['before', 'Fails — a tick that draws itself, on a control used forty times in a form'],
    ['after', 'Passes — instant, because this is a 100+/day interaction'],
  ],
  semantic: [
    ['before', 'Fails — exit duration on the entry curve'],
    ['after', 'Passes — exit duration on the exit curve'],
  ],
  compositor: [
    ['before', 'Fails — animates top and height'],
    ['after', 'Passes — transform only'],
  ],
  presence: [
    ['before', 'Fails the criterion — and follows the published page'],
    ['after', 'Passes — exit retraces the entry, faster'],
  ],
  origin: [
    ['before', 'Fails — scale(0)'],
    ['neutral', 'Half right — 0.94, wrong origin'],
    ['after', 'Passes — anchored to the trigger'],
  ],
  interruptible: [
    ['before', 'Fails — a keyframe restarts from zero'],
    ['after', 'Passes — a transition retargets'],
  ],
  'reduced-motion': [
    ['before', 'Today — loops slow to 3s'],
    ['neutral', 'Delete — what the published page says'],
    ['after', 'Degrade — what the criterion says'],
  ],
  library: [
    ['before', 'Fails — transition on transform'],
    ['after', 'Passes — press on the scale property'],
  ],
};
const panesOf = (criterion: Criterion) =>
  (RIG_PANES[criterion.id] ?? []).map(([tone, label]) => ({tone, label}));

/** The reduced-motion worklist, collapsed to components so it fits on a card. */
const REDUCED_BY_COMPONENT = [
  ...NO_REDUCED_MOTION.reduce((acc, row) => {
    acc.set(row.component, (acc.get(row.component) ?? 0) + 1);
    return acc;
  }, new Map<string, number>()),
].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

const MULTI_PROPERTY_TRANSFORMS = TRANSFORM_TRANSITIONS.filter(
  site => site.decl?.includes(',') === true,
).length;

const INSTANT_ESCAPES = HARDCODED_SITES.filter(
  site => site.value === '0.01s',
).length;

const TABLE_TINTS = HARDCODED_SITES.filter(
  site => site.value === '150ms' && site.component === 'Table',
).length;

const literalRows = [
  'Table/plugins/columnResize/useTableColumnResize.tsx',
  'BottomSheet/BottomSheetPanel.tsx',
  'StatusDot/StatusDot.tsx',
  'Chat/ChatMessageMetadata.tsx',
  'hooks/useKeyboardHint.tsx',
  'Button/Button.tsx',
]
  .map(file => HARDCODED_SITES.find(site => site.file === file))
  .filter((site): site is (typeof HARDCODED_SITES)[number] => site != null);

const mechanical = RUBRIC_CRITERIA.filter(criterion => criterion.automatable === 'yes');
const blockers = RUBRIC_CRITERIA.filter(criterion => criterion.severity === 'blocker');
const reversals = RUBRIC_CRITERIA.filter(criterion => criterion.guidance === 'reversal');

const guidancePrefix = (criterion: Criterion) =>
  criterion.guidance === 'reversal'
    ? 'Contradicts the published Motion page: '
    : criterion.guidance === 'overreach'
      ? 'Claimed more than its sources support: '
      : 'Cites the published Motion page: ';
</script>

<template>
  <MotionLabPageFrame title="Rubric bench"
    intro="Twelve criteria, each with a pass and a fail you can watch. Astryx already gates lab-to-core promotion on an accessibility checklist; motion works the same way or it does not work at all — published, graded per component, tracked."
    decides="Whether each criterion is checkable, and what a pass and a fail look like.">
    <template #badges><Badge variant="info" :label="`${RUBRIC_CRITERIA.length} criteria`" /></template>
    <Banner status="warning" title="The brief says ten graded criteria. Its own table has twelve.">
      <template #description>
        <Text>Twelve is what the table describes and twelve is what is graded here. Fix the number in Deliverables before publication — a count in a deliverable is the thing that gets quoted back in a review, and nobody recounts the table. Criteria {{ reversals.map(c => c.n).join(' and ') }} reverse guidance the published Motion page gives today, so the rubric cannot gate on either until that page is rewritten.</Text>
      </template>
      <template #end-content><Link :href="motionLabHref('/pages/motion-lab/published/')">The conflicts</Link></template>
    </Banner>

    <VStack :gap="3">
      <Heading :level="2">How it grades</Heading>
      <Text color="secondary">{{ PASS_BAR }}</Text>
      <Card :padding="0">
        <Table density="balanced">
          <TableHeader>
            <TableRow><TableHeaderCell>Severity</TableHeaderCell><TableHeaderCell>What it means</TableHeaderCell>
              <TableHeaderCell>Effect on the gate</TableHeaderCell></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="row in SEVERITY_RULES" :key="row.severity">
              <TableCell><Badge :variant="severityVariant[row.severity]" :label="SEVERITY_LABEL[row.severity]" /></TableCell>
              <TableCell><Text type="supporting">{{ row.meaning }}</Text></TableCell>
              <TableCell><Text type="supporting" color="secondary">{{ row.gate }}</Text></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
      <Text type="supporting" color="secondary">Blockers: {{ blockers.length }} of {{ RUBRIC_CRITERIA.length }}. Mechanical today: {{ mechanical.length }}. A component with two open should-fix items still passes; a third stops it, which is what keeps the second one from becoming permanent.</Text>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">The thirteen</Heading>
      <MotionLabDemoCard v-for="criterion in RUBRIC_CRITERIA" :key="criterion.id"
        :title="`${criterion.n}. ${criterion.title}`" :question="criterion.rule">
        <template #badges>
          <Badge :variant="severityVariant[criterion.severity]" :label="SEVERITY_LABEL[criterion.severity]" />
          <Badge :variant="automatableVariant[criterion.automatable]" :label="AUTOMATABLE_LABEL[criterion.automatable]" />
          <Badge v-if="criterion.guidance === 'reversal'" variant="error" label="Reverses published guidance" />
          <Badge v-if="criterion.guidance === 'overreach'" variant="warning" label="Narrowed to fit its sources" />
          <Badge v-if="criterion.guidance === 'aligned'" variant="success" label="Already published" />
        </template>
        <MotionLabDemoBody>
          <Grid :columns="{minWidth: 260}" :gap="3">
            <VStack :gap="0.5" class="rubric-verdict rubric-verdict--pass">
              <Text type="supporting" weight="semibold">Passes</Text>
              <Text type="supporting" color="secondary">{{ criterion.pass }}</Text>
            </VStack>
            <VStack :gap="0.5" class="rubric-verdict rubric-verdict--fail">
              <Text type="supporting" weight="semibold">Fails</Text>
              <Text type="supporting" color="secondary">{{ criterion.fail }}</Text>
            </VStack>
          </Grid>
          <Text type="supporting" color="secondary"><strong>Checked by: </strong>{{ criterion.check }}{{ criterion.severityNote != null ? ` ${criterion.severityNote}` : '' }}</Text>
          <Text v-if="criterion.evidence != null" type="supporting" color="secondary"><strong>Measured: </strong>{{ criterion.evidence }}</Text>
          <Text v-if="criterion.contradictionNote != null" type="supporting" color="secondary"><strong>Pulls against criterion {{ criterion.contradicts }}: </strong>{{ criterion.contradictionNote }}</Text>
          <Text v-if="criterion.guidanceNote != null" type="supporting" color="secondary"><strong>{{ guidancePrefix(criterion) }}</strong>{{ criterion.guidanceNote }} <Link :href="motionLabHref('/pages/motion-lab/published/')">See the conflicts</Link></Text>
        </MotionLabDemoBody>
        <MotionLabComparePanes v-if="panesOf(criterion).length" :panes="panesOf(criterion)">
          <template v-if="criterion.id === 'frequency'" #before>
            <MotionCheckTickRig technique="draw" />
          </template>
          <template v-if="criterion.id === 'frequency'" #after>
            <MotionCheckTickRig technique="hard" />
          </template>
          <template v-if="criterion.id === 'semantic'" #before>
            <MotionLabRunner duration-token="--duration-exit" ease-token="--ease-entry" />
          </template>
          <template v-if="criterion.id === 'semantic'" #after>
            <MotionLabRunner duration-token="--duration-exit" ease-token="--ease-exit" />
          </template>
          <template v-if="criterion.id === 'compositor'" #before>
            <MotionOutlineMarkerRig mode="before" />
          </template>
          <template v-if="criterion.id === 'compositor'" #after>
            <MotionOutlineMarkerRig mode="after" />
          </template>
          <template v-if="criterion.id === 'presence'" #before>
            <MotionLayerRig mode="before" label="No exit at all" trigger-label="Hover me" />
          </template>
          <template v-if="criterion.id === 'presence'" #after>
            <MotionLayerRig mode="after" label="Exits on --duration-exit" trigger-label="Hover me" />
          </template>
          <template v-if="criterion.id === 'origin'" #before>
            <MotionOriginRig kind="zero" />
          </template>
          <template v-if="criterion.id === 'origin'" #neutral>
            <MotionOriginRig kind="centre" />
          </template>
          <template v-if="criterion.id === 'origin'" #after>
            <MotionOriginRig kind="anchored" />
          </template>
          <template v-if="criterion.id === 'interruptible'" #before>
            <MotionInterruptRig mode="before" />
          </template>
          <template v-if="criterion.id === 'interruptible'" #after>
            <MotionInterruptRig mode="after" />
          </template>
          <template v-if="criterion.id === 'reduced-motion'" #before>
            <MotionLoopRig policy="today" />
          </template>
          <template v-if="criterion.id === 'reduced-motion'" #neutral>
            <MotionLoopRig policy="delete" />
          </template>
          <template v-if="criterion.id === 'reduced-motion'" #after>
            <MotionLoopRig policy="degrade" />
          </template>
          <template v-if="criterion.id === 'library'" #before>
            <MotionPressRig technique="transform" />
          </template>
          <template v-if="criterion.id === 'library'" #after>
            <MotionPressRig technique="scale" />
          </template>
        </MotionLabComparePanes>
        <MotionLabDemoBody v-if="criterion.id === 'budget'">
          <MotionLabRunner duration-token="--duration-enter" ease-token="--ease-entry" />
          <MotionLabTokenSlider token="--duration-enter" label="--duration-enter" :min="0" :max="900" />
          <MotionBudgetMeter token="--duration-enter" />
        </MotionLabDemoBody>
      </MotionLabDemoCard>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">What the rubric would have caught</Heading>
      <Text color="secondary">Measured against <code>@astryxdesign/core</code> by the audit script, not read out of the brief. These are the rows a reviewer would have been handed on the day the component landed.</Text>

      <MotionLabDemoCard title="Criterion 6 — compositor-only"
        :question="`${AUDIT_COUNTS.transformTransitions} transform transitions across ${AUDIT_COUNTS.transformTransitionComponents} components. Every one of them is also a criterion-12 finding.`">
        <MotionLabDemoBody>
          <Card :padding="0">
            <Table density="compact">
              <TableHeader>
                <TableRow><TableHeaderCell>Site</TableHeaderCell><TableHeaderCell>Declaration</TableHeaderCell></TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="site in TRANSFORM_TRANSITIONS.slice(0, 6)" :key="`${site.file}:${site.line}`">
                  <TableCell><Text class="rubric-mono">{{ `${site.file}:${site.line}` }}</Text></TableCell>
                  <TableCell><Text class="rubric-mono" color="secondary">{{ site.decl }}</Text></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
          <Text type="supporting" color="secondary">{{ MULTI_PROPERTY_TRANSFORMS }} of these declare <code>transform</code> inside a longer property list rather than on its own, so a grep for <code>transitionProperty: ‘transform’</code> finds barely half of them. That is worth knowing before anyone scopes criterion 12 from a search — <Link :href="motionLabHref('/pages/motion-lab/bugs/')">the bugs page has the whole list</Link>, and the count has already moved twice as the scanner improved.</Text>
        </MotionLabDemoBody>
      </MotionLabDemoCard>

      <MotionLabDemoCard title="Criterion 10 — reduced motion"
        :question="`${AUDIT_COUNTS.filesWithoutReducedMotion} of ${AUDIT_COUNTS.animatedFiles} animated files have no reduced-motion branch. This is the sweep.`">
        <MotionLabDemoBody>
          <Card :padding="0">
            <Table density="compact">
              <TableHeader>
                <TableRow><TableHeaderCell>Component</TableHeaderCell><TableHeaderCell>Files with no branch</TableHeaderCell></TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="[component, count] in REDUCED_BY_COMPONENT.slice(0, 6)" :key="component">
                  <TableCell><Text>{{ component }}</Text></TableCell>
                  <TableCell><Text class="rubric-mono" color="secondary">{{ count }}</Text></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
          <Text type="supporting" color="secondary">Table alone accounts for {{ REDUCED_BY_COMPONENT[0]?.[1] }} of the {{ AUDIT_COUNTS.filesWithoutReducedMotion }}. <Link :href="motionLabHref('/pages/motion-lab/reduced-motion/')">The full worklist is on the reduced-motion page</Link>, where it also has to wait on degrade-or-delete: the sweep writes whichever answer wins {{ AUDIT_COUNTS.filesWithoutReducedMotion }} times.</Text>
        </MotionLabDemoBody>
      </MotionLabDemoCard>

      <MotionLabDemoCard title="Criterion 3 — token fidelity"
        :question="`${AUDIT_COUNTS.hardcodedTotal} hardcoded values: ${AUDIT_COUNTS.hardcodedDuration} durations, ${AUDIT_COUNTS.hardcodedEasing} curves. The brief budgeted for 28.`">
        <MotionLabDemoBody>
          <Card :padding="0">
            <Table density="compact">
              <TableHeader>
                <TableRow><TableHeaderCell>Site</TableHeaderCell><TableHeaderCell>Property</TableHeaderCell>
                  <TableHeaderCell>Value</TableHeaderCell></TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="site in literalRows" :key="`${site.file}:${site.line}:${site.prop}`">
                  <TableCell><Text class="rubric-mono">{{ `${site.file}:${site.line}` }}</Text></TableCell>
                  <TableCell><Text class="rubric-mono" color="secondary">{{ site.prop }}</Text></TableCell>
                  <TableCell><Text class="rubric-mono">{{ site.value }}</Text></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
          <Text type="supporting" color="secondary">Not all of them are carelessness: {{ INSTANT_ESCAPES }} are the <code>0.01s</code> reduced-motion escape and {{ TABLE_TINTS }} are the same 150ms tint in Table. The rubric would have caught every one at review time, which is the argument for the lint rule rather than the sweep.</Text>
        </MotionLabDemoBody>
      </MotionLabDemoCard>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Automatable?</Heading>
      <Text color="secondary">{{ mechanical.length }} of {{ RUBRIC_CRITERIA.length }} are mechanical today — {{ mechanical.map(c => c.n).join(', ') }}. Five more can be narrowed by lint to a question a reviewer answers in one line. Three are judgement and always will be.</Text>
      <Card :padding="0">
        <Table density="compact">
          <TableHeader>
            <TableRow><TableHeaderCell>#</TableHeaderCell><TableHeaderCell>Criterion</TableHeaderCell>
              <TableHeaderCell>Automatable</TableHeaderCell><TableHeaderCell>What checks it</TableHeaderCell></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="criterion in RUBRIC_CRITERIA" :key="criterion.id">
              <TableCell><Text class="rubric-mono" color="secondary">{{ criterion.n }}</Text></TableCell>
              <TableCell><Text weight="semibold">{{ criterion.title }}</Text></TableCell>
              <TableCell><Badge :variant="automatableVariant[criterion.automatable]" :label="AUTOMATABLE_LABEL[criterion.automatable]" /></TableCell>
              <TableCell><Text type="supporting" color="secondary">{{ criterion.check }}</Text></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Grandfathering</Heading>
      <Text color="secondary">The rubric is worth nothing if it fails 48 animating components on the day it lands, and worth nothing if it never fails anything. This is the split.</Text>
      <Card :padding="0">
        <Table density="balanced">
          <TableHeader>
            <TableRow><TableHeaderCell>Situation</TableHeaderCell><TableHeaderCell>Rule</TableHeaderCell>
              <TableHeaderCell>Why</TableHeaderCell></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="row in GRANDFATHERING" :key="row.situation">
              <TableCell><Text weight="semibold">{{ row.situation }}</Text></TableCell>
              <TableCell><Text type="supporting">{{ row.rule }}</Text></TableCell>
              <TableCell><Text type="supporting" color="secondary">{{ row.why }}</Text></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Every loop in the system, and what it costs</Heading>
      <Text color="secondary">{{ COST_SUMMARY }}</Text>
      <Banner status="info" title="Why a loop gets its own criterion">
        <template #description>
          <VStack :gap="2">
            <Text>{{ COST_RULE }}</Text>
            <Text type="supporting" color="secondary">{{ COST_EVIDENCE }}</Text>
          </VStack>
        </template>
      </Banner>
      <Table density="balanced">
        <TableHeader>
          <TableRow><TableHeaderCell>Loop</TableHeaderCell><TableHeaderCell>Animates</TableHeaderCell>
            <TableHeaderCell>Contained</TableHeaderCell><TableHeaderCell>Reduced-motion arm</TableHeaderCell>
            <TableHeaderCell>Idle cost</TableHeaderCell></TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="loop in LOOP_INVENTORY" :key="`${loop.where}-${loop.component}`">
            <TableCell>
              <VStack :gap="0.5">
                <Text weight="semibold">{{ loop.component }}</Text>
                <Text type="supporting" color="secondary">{{ loop.file }}</Text>
                <Text type="supporting" color="secondary">{{ loop.note }}</Text>
              </VStack>
            </TableCell>
            <TableCell><Badge :variant="loop.compositorSafe ? 'success' : 'error'" :label="loop.animates" /></TableCell>
            <TableCell>{{ loop.contained ? 'yes' : 'no' }}</TableCell>
            <TableCell>{{ loop.hasReducedMotionArm ? 'yes' : 'no' }}</TableCell>
            <TableCell><Badge :variant="COST_VARIANT[loop.cost]" :label="COST_LABEL[loop.cost]" /></TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <Heading :level="2">A principle the rubric drops</Heading>
      <Card :padding="4">
        <VStack :gap="2">
          <HStack :gap="2" vAlign="center" wrap="wrap">
            <Text weight="semibold">{{ MISSING_PRINCIPLE.title }}</Text>
            <Badge variant="warning" label="Published, ungraded" />
          </HStack>
          <VStack :gap="1" class="rubric-quote">
            <Text type="supporting" color="secondary">&ldquo;{{ MISSING_PRINCIPLE.published }}&rdquo;</Text>
          </VStack>
          <Text type="supporting">{{ MISSING_PRINCIPLE.gap }}</Text>
          <Text type="supporting" color="secondary">{{ MISSING_PRINCIPLE.measuredAgainst }}</Text>
          <Text type="supporting"><strong>Recommendation: </strong>{{ MISSING_PRINCIPLE.recommendation }}</Text>
          <Text type="supporting" color="secondary">
            <Link :href="motionLabHref('/pages/motion-lab/published/')">The published page against the proposal, conflict by conflict</Link>
          </Text>
        </VStack>
      </Card>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.rubric-verdict {
  border-inline-start: 2px solid var(--color-border);
  padding-inline-start: 10px;
}
.rubric-verdict--pass {
  border-inline-start-color: var(--color-background-success, #3f9a6b);
}
.rubric-verdict--fail {
  border-inline-start-color: var(--color-background-error, #d3543f);
}
.rubric-quote {
  border-inline-start: 2px solid var(--color-border);
  padding-inline-start: 12px;
  max-width: 64ch;
}
.rubric-mono {
  font-family: var(--font-family-code);
  font-size: 12px;
}
</style>
