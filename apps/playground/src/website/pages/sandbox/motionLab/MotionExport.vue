<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Link} from '@syntrofic/core/Link';
import {VStack} from '@syntrofic/core/Stack';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {AUDIT_COUNTS, LITERAL_VALUES} from './__generated__/motionAudit';
import {BRIEF_HARDCODED_BUDGET, LINT_CODE, LINT_RULES, STRUCTURAL_CODE, emitMirror, formatCodeLines, tokenBlockLines} from './motionExport';
import {motionLabHref} from './motionLabNavigation';
import {useMotionLab} from './motionLabStore';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import {DEFAULT_TOKEN_VALUES, SPRINGS} from './motionTokens';

const {rawToken, springs, dirtyTokens} = useMotionLab();
const changes = computed(() => {
  const editedTokens = dirtyTokens.value.map(name => ({name, proposed: DEFAULT_TOKEN_VALUES[name], tuned: rawToken(name)}));
  const editedSprings = SPRINGS.flatMap(spec => {
    const tuned = springs.value[spec.name] ?? spec;
    const rows: {name: string; proposed: string; tuned: string}[] = [];
    if (tuned.duration !== spec.duration) rows.push({name: `spring.${spec.name}.duration`, proposed: `${spec.duration}s`, tuned: `${tuned.duration}s`});
    if (tuned.bounce !== spec.bounce) rows.push({name: `spring.${spec.name}.bounce`, proposed: String(spec.bounce), tuned: String(tuned.bounce)});
    return rows;
  });
  return [...editedTokens, ...editedSprings];
});
const tokens = computed(() => formatCodeLines(tokenBlockLines(rawToken)));
const mirror = computed(() => emitMirror(rawToken, springs.value));
const instantCount = LITERAL_VALUES.find(([value]) => value === '0.01s')?.[1] ?? 0;
const instantPercent = Math.round(instantCount / AUDIT_COUNTS.hardcodedTotal * 100);
</script>

<template>
  <MotionLabPageFrame title="Export tuning"
    intro="Everything tuned in this session, as the two artefacts the foundation milestone ships: the token block and the JS mirror. Plus the lint entries that stop the next one from arriving."
    decides="Nothing — it emits whatever the rest of the lab has been tuned to.">
    <template #badges>
      <Badge :variant="changes.length ? 'warning' : 'neutral'" :label="changes.length ? `${changes.length} changed` : 'proposal defaults'" />
    </template>
    <VStack :gap="3">
      <Heading :level="2">What moved</Heading>
      <Card v-if="!changes.length" :padding="4">
        <EmptyState title="Nothing has been tuned this session"
          description="Every value below is the proposal exactly as authored. Change a curve on the tokens page or a spring on the springs page and the differences appear here." />
      </Card>
      <Card v-else :padding="0" class="motion-export__table">
        <Table density="compact">
          <TableHeader><TableRow><TableHeaderCell>Token</TableHeaderCell><TableHeaderCell>Proposal</TableHeaderCell><TableHeaderCell>Tuned</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            <TableRow v-for="row in changes" :key="row.name">
              <TableCell><Text class="motion-export__mono">{{ row.name }}</Text></TableCell>
              <TableCell><Text class="motion-export__mono" color="secondary">{{ row.proposed }}</Text></TableCell>
              <TableCell><Text class="motion-export__mono" weight="semibold">{{ row.tuned }}</Text></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
      <Text v-if="dirtyTokens.length" type="supporting" color="secondary">
        The rail counts {{ dirtyTokens.length }} tuned token(s); springs are counted separately because they are not custom properties.
      </Text>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">The token block</Heading>
      <Text color="secondary" class="motion-export__prose">
        Highlighted lines are the addition. Core defines tokens through <code>stylex.defineVars</code>, so this is a diff against two existing
        objects rather than a <code>:root</code> block — <code>:root</code> would bypass the theme system entirely and could not be retuned by a
        theme. Semantic durations emit as <code>var(--primitive)</code>, which is the shape <code>typeScaleDefaults</code> already uses for type, so
        a theme that moves the motion scale moves these with it.
      </Text>
      <CodeBlock language="ts" title="@astryxdesign/core/src/theme/tokens.stylex.ts" has-copy-button has-line-numbers
        :highlight-lines="tokens.highlightLines" :code="tokens.code" />
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">The JS mirror</Heading>
      <Text color="secondary" class="motion-export__prose">
        Same values, in the shape a JS animation takes. Generated from the theme in the same build step that emits the CSS — see
        <Link :href="motionLabHref('/pages/motion-lab/js-mirror/')">JS token mirror</Link> for why it cannot be a handwritten constants file.
      </Text>
      <CodeBlock language="ts" title="@astryxdesign/core/motion — generated" has-copy-button :code="mirror" />
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">The lint rule</Heading>
      <Text color="secondary" class="motion-export__prose">
        The token linter already polices type, spacing, radius and colour, and simply has no entry for duration or easing. That is the whole reason
        {{ AUDIT_COUNTS.hardcodedTotal }} values are hardcoded: nothing ever told anyone not to. Six property entries drop straight into the existing
        pattern map — three rules once the duration, delay and timing-function pairs are grouped. The other three are structural: they are properties
        of the whole style object, and the current rule only ever looks at one literal at a time.
      </Text>
      <Card :padding="0" class="motion-export__table">
        <Table density="compact">
          <TableHeader><TableRow><TableHeaderCell>Rule</TableHeaderCell><TableHeaderCell>Allows</TableHeaderCell>
            <TableHeaderCell>Measured catch</TableHeaderCell><TableHeaderCell>Kind</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            <TableRow v-for="rule in LINT_RULES" :key="rule.rule">
              <TableCell><Text class="motion-export__mono">{{ rule.rule }}</Text></TableCell>
              <TableCell><Text class="motion-export__mono" color="secondary">{{ rule.allows }}</Text></TableCell>
              <TableCell><Text>{{ rule.catches }}</Text></TableCell>
              <TableCell><Badge :variant="rule.kind === 'structural' ? 'info' : 'neutral'" :label="rule.kind" /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
      <CodeBlock language="js" title="internal/eslint-plugin-xds/index.js — value entries" has-copy-button is-wrapped :code="LINT_CODE" />
      <CodeBlock language="js" title="The structural companions" has-copy-button :code="STRUCTURAL_CODE" />
    </VStack>
    <Banner status="warning" :title="`The sweep is ${AUDIT_COUNTS.hardcodedTotal} sites, not ${BRIEF_HARDCODED_BUDGET}`">
      <template #description>
        The brief budgets {{ BRIEF_HARDCODED_BUDGET }} hardcoded values; the audit measures {{ AUDIT_COUNTS.hardcodedTotal }} ({{ AUDIT_COUNTS.hardcodedDuration }} durations, {{ AUDIT_COUNTS.hardcodedEasing }} curves). Roughly a quarter of them — {{ instantCount }} of {{ AUDIT_COUNTS.hardcodedTotal }}, {{ instantPercent }}% — are the <code>0.01s</code> reduced-motion idiom in BottomSheet, DateInput and MobileNav, and those cannot be swept until <code>--duration-instant</code> is settled at 0 or 0.01ms: a zero duration fires no <code>transitionend</code>, and code sequences off that event. Turning the rule on before that decision lands means {{ instantCount }} suppressions in the first diff. See <Link :href="motionLabHref('/pages/motion-lab/reduced-motion/')">Reduced motion</Link> and <Link :href="motionLabHref('/pages/motion-lab/violations/')">Hardcoded values</Link>.
      </template>
    </Banner>
  </MotionLabPageFrame>
</template>

<style scoped>
.motion-export__mono { font-family: var(--font-family-code); }
.motion-export__prose { max-inline-size: 72ch; }
.motion-export__table { overflow: auto; }
</style>
