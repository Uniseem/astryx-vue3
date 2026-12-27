// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自上游 TooltipFocusReturnA11y.stories.tsx —— focus-return 回归 spec 的驱动夹具。

import {defineComponent, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Dialog} from '@syntrofic/core/Dialog';
import {Popover} from '@syntrofic/core/Popover';
import {TextInput} from '@syntrofic/core/TextInput';
import {Tooltip} from '@syntrofic/core/Tooltip';
import type {Fixture} from './storyCatalog';

const DialogTriggerWithTooltipExample = defineComponent({
  name: 'DialogTriggerWithTooltipExample',
  setup() {
    const isOpen = ref(false);
    const name = ref('report.pdf');
    return () => [
      h(Tooltip, {content: 'Rename this file'}, {
        default: () => h(Button, {label: 'Rename', onClick: () => { isOpen.value = true; }}),
      }),
      h(Dialog, {
        isOpen: isOpen.value,
        onOpenChange: (next: boolean) => { isOpen.value = next; },
        'aria-label': 'Rename',
      }, {default: () => h('form', {
        onSubmit: (event: Event) => {
          event.preventDefault();
          isOpen.value = false;
        },
      }, [
        h(TextInput, {label: 'File name', value: name.value, onChange: (next: string) => { name.value = next; }}),
      ])}),
    ];
  },
});

export default [
  {
    name: 'PopoverTriggerWithTooltip',
    title: 'popover trigger that carries a tooltip',
    view: defineComponent({
      name: 'PopoverTriggerWithTooltipStory',
      setup() {
        return () => h(Popover, {
          label: 'Options',
          content: h(Button, {label: 'Inside action', onClick: () => {}}),
        }, {default: () => h(Tooltip, {content: 'More options'}, {
          default: () => h(Button, {label: 'Options'}),
        })});
      },
    }),
  },
  {
    name: 'DialogTriggerWithTooltip',
    title: 'dialog trigger that carries a tooltip, with a text field',
    view: DialogTriggerWithTooltipExample,
  },
] satisfies readonly Fixture[];
