// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Popover, type PopoverTriggerRenderProps} from '@syntrofic/core/Popover';
import type {Fixture} from './storyCatalog';

function renderSecondTrigger(trigger: PopoverTriggerRenderProps) {
  return h('button', {
    type: 'button',
    ref: trigger.ref,
    onClick: trigger.onClick,
    'aria-haspopup': trigger['aria-haspopup'],
    'aria-expanded': trigger['aria-expanded'],
    'aria-controls': trigger['aria-controls'],
    style: {marginInlineStart: '300px'},
  }, 'Second trigger');
}

const SwitchElementToRenderView = defineComponent({
  name: 'PopoverTriggerSwitchView',
  setup() {
    const isRenderFunction = ref(false);
    return () => h('div', [
      h(Button, {
        label: 'Switch the trigger',
        variant: 'secondary',
        onClick: () => { isRenderFunction.value = true; },
      }),
      h(Popover, {
        label: 'Anchor check',
        content: h('span', null, 'Popover content'),
      }, isRenderFunction.value
        ? {trigger: (trigger: PopoverTriggerRenderProps) => renderSecondTrigger(trigger)}
        : {default: () => h(Button, {label: 'First trigger'})}),
    ]);
  },
});

const stories: readonly Fixture[] = [
  {name: 'SwitchElementToRender', layout: 'padded', view: () => h(SwitchElementToRenderView)},
];

export default stories;
