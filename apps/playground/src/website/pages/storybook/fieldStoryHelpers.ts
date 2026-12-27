// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNodeChild} from 'vue';
import type {Fixture} from './storyCatalog';

export function fieldStory(name: string, setup: (args: Record<string, unknown>) => () => VNodeChild, props?: Record<string, unknown>): Fixture {
  return {
    name, props,
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        return setup(attrs);
      },
    }),
  };
}

export function fieldRadioGroup(id: string, labelId: string, name = id, firstLabelSpace = false) {
  // Upstream JSX whitespace differs per story file: a label starting on its
  // own line strips the leading space (Field), while same-line text keeps it
  // (FieldLabel).
  return h('div', {id, role: 'radiogroup', 'aria-labelledby': labelId}, [
    h('label', [h('input', {type: 'radio', name, checked: true}), firstLabelSpace ? ' Private' : 'Private']),
    ' ',
    h('label', [h('input', {type: 'radio', name}), ' Public']),
  ]);
}
