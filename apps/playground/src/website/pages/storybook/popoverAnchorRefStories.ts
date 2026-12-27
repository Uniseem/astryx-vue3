// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, reactive, ref, shallowRef} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ComplexSelector} from '@syntrofic/core/ComplexSelector';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {usePopover} from '@syntrofic/core/Popover';
import {Selector} from '@syntrofic/core/Selector';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';
import {nativeStoryElement, overlayStory} from './overlayStoryHelpers';

const rows = ['A', 'B', 'C'];

const stories: readonly Fixture[] = [
  overlayStory('Rows', action => {
    const root = shallowRef<HTMLElement | null>(null);
    const anchorRef = shallowRef<Element | null>(null);
    const isRowBShown = ref(true);
    const value = ref('');
    const counts = reactive({shows: 0, hides: 0});
    const popover = usePopover({
      anchorRef, dialogLabel: 'Edit value', hasLightDismiss: false,
      onShow: () => { counts.shows += 1; action('Show', counts.shows); },
      onHide: () => { counts.hides += 1; action('Hide', counts.hides); },
    });

    return () => h('div', {ref: root}, [
      h('div', {style: {display: 'flex', flexWrap: 'wrap', gap: '8px'}}, rows.map(row => h(Button, {
        key: row, label: `Edit row ${row}`,
        onClick: () => {
          anchorRef.value = root.value?.querySelector(`[data-cell="${row}"]`) ?? null;
          popover.show();
        },
      }))),
      h('table', [h('tbody', rows.map(row => h('tr', {key: row}, [
        row === 'B' && !isRowBShown.value ? h('td', {key: 'removed'}) : h('td', {
          key: 'value', 'data-cell': row, style: {padding: '8px', minWidth: '160px'},
        }, `Value ${row}`),
      ])))]),
      h('div', {style: {marginBlockStart: '240px'}}, [
        h(Button, {label: isRowBShown.value ? 'Remove row B value' : 'Restore row B value',
          onClick: () => { isRowBShown.value = !isRowBShown.value; }}),
        h('output', {'data-testid': 'counts'}, `shows ${counts.shows}, hides ${counts.hides}`),
      ]),
      popover.render(() => [
        h(TextInput, {label: 'Value', value: value.value, onChange: (next: string) => { value.value = next; }}),
        h(Button, {label: 'Delete value B', onClick: () => { isRowBShown.value = false; }}),
      ], {placement: 'below'}),
    ]);
  }),
];

type AnchorKind = 'button' | 'selector' | 'multi-selector' | 'complex-selector';

const Pointer = defineComponent({
  name: 'PopoverAnchorRefPointer',
  props: {kind: {type: String as () => AnchorKind, required: true}},
  setup(props) {
    const anchorRef = shallowRef<HTMLElement | null>(null);
    const setAnchor = (element: unknown) => {
      anchorRef.value = nativeStoryElement(element as Element | null);
    };
    const status = ref<string | undefined>('open');
    const columns = ref<string[]>(['Name']);
    const popover = usePopover({
      anchorRef,
      dialogLabel: 'Tip',
      hasLightDismiss: false,
      padding: 3,
    });
    return () => h('div', {style: {display: 'flex', alignItems: 'center', gap: '8px'}}, [
      h(Button, {
        label: 'Show tip',
        ref: (element: unknown) => popover.triggerRef(nativeStoryElement(element as Element | null)),
        ...popover.triggerProps,
        onClick: () => popover.toggle(),
      }),
      props.kind === 'button' ? h(Button, {label: 'Target', ref: setAnchor}) : null,
      props.kind === 'selector' ? h(Selector, {
        ref: setAnchor,
        label: 'Status',
        isLabelHidden: true,
        variant: 'secondary',
        options: [
          {value: 'open', label: 'Open'},
          {value: 'closed', label: 'Closed'},
        ],
        value: status.value,
        onChange: (next: string | null | undefined) => { status.value = next ?? undefined; },
      }) : null,
      props.kind === 'multi-selector' ? h(MultiSelector, {
        ref: setAnchor,
        label: 'Columns',
        isLabelHidden: true,
        variant: 'secondary',
        width: 180,
        options: ['Name', 'Email', 'Role'],
        value: columns.value,
        onChange: (next: string[]) => { columns.value = next; },
      }) : null,
      props.kind === 'complex-selector' ? h(ComplexSelector, {
        ref: setAnchor,
        label: 'Density',
        isLabelHidden: true,
        variant: 'secondary',
        value: 'Comfortable',
        'onUpdate:value': () => {},
        triggerLabel: 'Density: Comfortable',
        children: () => h(Text, {type: 'body'}, {default: () => 'Choose how densely rows show.'}),
      }) : null,
      popover.render(() => [h(Text, {type: 'body'}, {default: () => 'This control is new.'})], {placement: 'below'}),
    ]);
  },
});

const pointerStories: readonly Fixture[] = [
  overlayStory('ButtonAnchor', () => () => h(Pointer, {kind: 'button'})),
  overlayStory('SelectorAnchor', () => () => h(Pointer, {kind: 'selector'})),
  overlayStory('MultiSelectorAnchor', () => () => h(Pointer, {kind: 'multi-selector'})),
  overlayStory('ComplexSelectorAnchor', () => () => h(Pointer, {kind: 'complex-selector'})),
];

export default [...stories, ...pointerStories];
