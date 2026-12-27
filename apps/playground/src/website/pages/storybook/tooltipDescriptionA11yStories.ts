// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Button, IconButton, Tooltip} from '@syntrofic/core';
import {XMarkIcon} from './iconStoryGlyphs';
import type {Fixture} from './storyCatalog';

const icon = h(XMarkIcon, {style: {width: '16px', height: '16px'}});

const stories: readonly Fixture[] = [
  {name: 'Paths', layout: 'padded', view: () => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '24px'},
  }, [
    h('div', {'data-case': 'wrapped'}, [
      h(Tooltip, {content: 'Saves your changes to this draft'}, {default: () => [
        h(Button, {label: 'Save'}),
      ]}),
    ]),
    h('div', {'data-case': 'adds'}, [
      h(IconButton, {label: 'Close', tooltip: 'Close the panel', icon}),
    ]),
    h('div', {'data-case': 'repeats'}, [
      h(IconButton, {label: 'Dismiss', tooltip: 'Dismiss', icon}),
    ]),
    h('div', {'data-case': 'cut', style: {width: '160px'}}, [
      h(Button, {label: 'A very long button label that overflows its box'}),
    ]),
  ])},
];

export default stories;
