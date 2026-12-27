<script setup lang="ts">
import {ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Slider} from '@syntrofic/core/Slider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {ArrowRightIcon, CheckIcon, PlayIcon} from '../shared/templateIcons';
import {COHORTS, COURSE, INCLUDES, PACE_MAX, PACE_MIN, finishFrom, fmt} from './data';

const mode = ref('self-paced');
const pace = ref(7);
const cohort = ref(COHORTS[0].id);
const showToast = useToast();
const paceMarks = [{value: PACE_MIN}, {value: PACE_MAX}];
const formatPace = (value: number) => `${value} h/week`;

function enroll() {
  showToast({body: 'Demo: enrollment would start here', uniqueID: 'enroll'});
}
function playLesson() {
  showToast({body: 'Demo: lesson one would play here', uniqueID: 'lesson-one'});
}
</script>

<template>
  <Card :padding="5">
    <VStack :gap="4">
      <VStack :gap="1">
        <HStack :gap="2" vAlign="center">
          <Text type="display-3">{{ fmt(COURSE.price) }}</Text>
          <Text type="body" color="secondary" has-strikethrough>{{ fmt(COURSE.compareAt) }}</Text>
          <Badge variant="error" label="Sale" />
        </HStack>
        <Text type="supporting" color="secondary">One-time purchase · yours to keep</Text>
      </VStack>
      <VStack :gap="2">
        <Button label="Enroll now" variant="primary" size="lg" @click="enroll">
          <template #icon><Icon :icon="ArrowRightIcon" size="sm" class="tpl-course-rtl-mirror" /></template>
        </Button>
        <Button label="Start lesson one free" size="lg" @click="playLesson">
          <template #icon><Icon :icon="PlayIcon" size="sm" /></template>
        </Button>
      </VStack>
      <Text type="supporting" color="secondary">30-day money-back guarantee</Text>
      <Divider />
      <VStack :gap="3">
        <Text type="label">Start</Text>
        <SegmentedControl v-model:value="mode" label="Start mode">
          <SegmentedControlItem value="self-paced" label="Self-paced" />
          <SegmentedControlItem value="cohort" label="Cohort" />
        </SegmentedControl>
        <VStack v-if="mode === 'self-paced'" :gap="2">
          <Slider label="Weekly pace" :value="pace" :min="PACE_MIN" :max="PACE_MAX"
            :marks="paceMarks" :format-value="formatPace" @update:value="pace = typeof $event === 'number' ? $event : $event[0]" />
          <Text type="supporting" color="secondary">At {{ pace }} h/week — {{ finishFrom(pace) }}</Text>
        </VStack>
        <RadioList v-else v-model:value="cohort" label="Cohort start">
          <RadioListItem v-for="option in COHORTS" :key="option.id" :value="option.id"
            :label="option.date" :description="option.detail" />
        </RadioList>
      </VStack>
      <Divider />
      <VStack :gap="2">
        <Text type="label">This course includes</Text>
        <HStack v-for="item in INCLUDES" :key="item" :gap="2" vAlign="start">
          <Icon :icon="CheckIcon" size="sm" />
          <Text type="body" color="secondary">{{ item }}</Text>
        </HStack>
      </VStack>
    </VStack>
  </Card>
</template>

<style scoped>
:dir(rtl) .tpl-course-rtl-mirror {transform: scaleX(-1);}
</style>
