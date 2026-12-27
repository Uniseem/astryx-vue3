// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自上游 TooltipToggleBehaviorA11y.stories.tsx —— press-to-pin 浏览器测试夹具。

import {defineComponent, h, ref} from 'vue';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {InfoTip} from '@syntrofic/core/InfoTip';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Tooltip} from '@syntrofic/core/Tooltip';
import type {Fixture} from './storyCatalog';

const HELP = 'Rows are ranked by how many places import the icon';

const InAClickableCardRender = defineComponent({
  name: 'TooltipToggleInAClickableCard',
  setup() {
    const opened = ref(0);
    return () => h('div', {style: {padding: '100px', maxWidth: '360px'}}, [
      h(VStack, {gap: 2}, {default: () => [
        h(ClickableCard, {label: 'Icon usage', onClick: () => { opened.value += 1; }}, {
          default: () => h(HStack, {gap: 1, vAlign: 'center'}, {default: () => [
            'Icon usage',
            h(InfoTip, {content: HELP, label: 'What is this?'}),
          ]}),
        }),
        h('span', `Card opened ${opened.value} times`),
      ]}),
    ]);
  },
});

export default [
  {
    name: 'ButtonToggle',
    view: defineComponent({
      name: 'TooltipToggleButtonToggle',
      setup() {
        return () => h('div', {style: {padding: '100px'}}, [
          h(InfoTip, {content: HELP, label: 'What is this?'}),
        ]);
      },
    }),
  },
  {name: 'InAClickableCard', view: InAClickableCardRender},
  {
    name: 'TriggerBehaviors',
    view: defineComponent({
      name: 'TooltipToggleTriggerBehaviors',
      setup() {
        return () => h('div', {style: {padding: '100px'}}, [
          h(VStack, {gap: 4}, {default: () => [
            h(Tooltip, {content: 'Adaptive: a tap opens it', delay: 0}, {
              default: () => h('span', {tabindex: 0}, 'Adaptive term'),
            }),
            h(InfoTip, {content: 'Toggle: a press pins it', label: 'Toggle term'}),
          ]}),
        ]);
      },
    }),
  },
] satisfies readonly Fixture[];
