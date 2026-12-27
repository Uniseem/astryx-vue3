// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Link, Text} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const paddedLink = {paddingBlock: '6px', display: 'inline-block'} as const;

function frame(children: ReturnType<typeof h>) {
  return h('div', {style: {padding: '24px'}}, [
    h('div', {style: {width: '200px'}}, [children]),
  ]);
}

const stories: readonly Fixture[] = [
  {name: 'FitsWithPaddedLink', layout: 'fullscreen', view: () => frame(
    h(Text, {type: 'supporting', maxLines: 2, 'data-testid': 'text'}, {default: () => [
      h(Link, {href: '#phone', style: paddedLink, 'data-testid': 'link'}, {default: () => [
        'Phone',
        h('br'),
        'number',
      ]}),
    ]}))},
  {name: 'OverflowsWithPaddedLink', layout: 'fullscreen', view: () => frame(
    h(Text, {type: 'supporting', maxLines: 2, 'data-testid': 'text'}, {default: () => [
      h(Link, {href: '#phone', style: paddedLink, 'data-testid': 'link'}, {default: () => [
        'Phone',
        h('br'),
        'number',
      ]}),
      h('br'),
      'and a note',
      h('br'),
      'past the clamp',
    ]}))},
];

export default stories;
