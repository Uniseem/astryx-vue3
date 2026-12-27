// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, shallowRef, type VNodeChild} from 'vue';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Item} from '@syntrofic/core/Item';
import {Link} from '@syntrofic/core/Link';
import {TreeList} from '@syntrofic/core/TreeList';
import {Token} from '@syntrofic/core/Token';
import {createReorderable} from '@syntrofic/core';
import {List, ListItem} from '@syntrofic/core/List';
import {SideNav, SideNavItem} from '@syntrofic/core/SideNav';
import {Button} from '@syntrofic/core/Button';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Layout';
import type {Fixture} from './storyCatalog';

function Case(id: string, children: VNodeChild) {
  return h('div', {'data-testid': id, style: {width: '320px'}}, [children]);
}

function NestedButton() {
  return h(Button, {label: 'Nested', size: 'sm', onClick: () => {}});
}

const DelegatingRow = defineComponent({
  name: 'NestedControlDelegatingRow',
  setup() {
    const linkEl = shallowRef<HTMLElement | null>(null);
    return () => h(Item, {
      label: h(Link, {
        ref: (el: unknown) => { linkEl.value = (el as {el?: HTMLElement} | null)?.el ?? (el as HTMLElement | null); },
        href: '#change-1',
      }, {default: () => 'Change 1'}),
      description: 'Updated the press rule',
      interactiveRef: linkEl,
    });
  },
});

const ContainersView = defineComponent({
  name: 'NestedControlPressContainers',
  setup() {
    return () => h(VStack, {gap: 4}, {default: () => [
      Case('clickable-card', h(ClickableCard, {label: 'Open billing', onClick: () => {}}, {default: () =>
        h(VStack, {gap: 2}, {default: () => [
          h(Text, {type: 'body'}, {default: () => 'Billing summary'}),
          h(NestedButton),
        ]})})),
      Case('selectable-card', h(SelectableCard, {label: 'Plan', isSelected: false, onChange: () => {}}, {default: () =>
        h(VStack, {gap: 2}, {default: () => [
          h(Text, {type: 'body'}, {default: () => 'Team plan'}),
          h(NestedButton),
        ]})})),
      Case('item', h(Item, {label: 'Open row', onClick: () => {}, endContent: NestedButton()})),
      Case('tree-list', h(TreeList, {
        items: [{
          id: 'row',
          label: 'Open tree row',
          onClick: () => {},
          endContent: NestedButton(),
        }],
      })),
      Case('token', h(Token, {label: 'Filter token', onClick: () => {}, onRemove: () => {}})),
      Case('list-reorder', h(List, {reorderable: createReorderable({onReorder: () => {}})}, {default: () => [
        h(ListItem, {itemKey: 'row', label: 'Open list row', onClick: () => {}}),
      ]})),
      Case('side-nav-item', h(SideNav, null, {default: () => [
        h(SideNavItem, {label: 'Open nav row', href: '#nav-row', actions: NestedButton()}),
      ]})),
      Case('item-delegate', h(DelegatingRow)),
      Case('button', h(Button, {label: 'Standalone', onClick: () => {}})),
    ]});
  },
});

const KindRow = defineComponent({
  name: 'NestedControlKindRow',
  props: ['rowId'],
  setup(props: {rowId: string}, {slots}) {
    const runs = ref(0);
    return () => Case(props.rowId, [
      h(Item, {
        label: 'Open row',
        onClick: () => { runs.value += 1; },
        endContent: slots.default?.(),
      }),
      h(Text, {type: 'body', 'data-testid': `${props.rowId}-runs`}, {default: () => `Row ran ${runs.value}`}),
    ]);
  },
});

const ControlKindsView = defineComponent({
  name: 'NestedControlPressKinds',
  setup() {
    return () => h(VStack, {gap: 4}, {default: () => [
      h(KindRow, {rowId: 'summary'}, {default: () =>
        h('details', [h('summary', 'Nested'), 'Details'])}),
      h(KindRow, {rowId: 'menuitemcheckbox'}, {default: () =>
        h('span', {role: 'menu', 'aria-label': 'Nested options'}, [
          h('span', {role: 'menuitemcheckbox', 'aria-checked': 'false', tabindex: 0}, 'Nested'),
        ])}),
      h(KindRow, {rowId: 'menuitemradio'}, {default: () =>
        h('span', {role: 'menu', 'aria-label': 'Nested choices'}, [
          h('span', {role: 'menuitemradio', 'aria-checked': 'false', tabindex: 0}, 'Nested'),
        ])}),
      h(KindRow, {rowId: 'contenteditable'}, {default: () =>
        h('div', {role: 'textbox', 'aria-label': 'Nested text', contenteditable: 'true'}, 'Nested')}),
    ]});
  },
});

const stories: readonly Fixture[] = [
  {name: 'Containers', layout: 'padded', view: () => h(ContainersView)},
  {name: 'ControlKinds', layout: 'padded', view: () => h(ControlKindsView)},
];

export default stories;
