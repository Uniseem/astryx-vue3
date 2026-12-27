// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {HStack, RadioIndicator, Text, VStack} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const cellStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: '40px',
  minHeight: '32px',
} as const;

function Row({label, cells}: {label: string; cells: ReturnType<typeof h>[]}) {
  return h(HStack, {gap: 4, vAlign: 'center'}, {default: () => [
    h('span', {style: {minWidth: '120px'}}, [
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () => label}),
    ]),
    ...cells,
  ]});
}

const stories: readonly Fixture[] = [
  {name: 'States', layout: 'padded', view: () => h(VStack, {gap: 4}, {default: () =>
    (['sm', 'md'] as const).map(size => h(Row, {
      key: size,
      label: `Size ${size}`,
      cells: [
        h('span', {style: cellStyle}, [h(RadioIndicator, {state: 'unchecked', size})]),
        h('span', {style: cellStyle}, [h(RadioIndicator, {state: 'checked', size})]),
        h('span', {style: cellStyle}, [h(RadioIndicator, {state: 'unchecked', size, isDisabled: true})]),
        h('span', {style: cellStyle}, [h(RadioIndicator, {state: 'checked', size, isDisabled: true})]),
      ],
    }))})},
];

export default stories;
