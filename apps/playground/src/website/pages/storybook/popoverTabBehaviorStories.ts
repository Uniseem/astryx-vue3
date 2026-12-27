// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, shallowRef} from 'vue';
import {Popover, usePopover} from '@syntrofic/core/Popover';
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Toolbar} from '@syntrofic/core/Toolbar';
import type {Fixture} from './storyCatalog';

interface TipProps {
  tabBehavior?: 'contain' | 'pageOrder';
  isModal?: boolean;
  isTriggerWrapped?: boolean;
  hasSeparateAnchor?: boolean;
  triggerTooltip?: string;
  isRowNarrow?: boolean;
}

const styles = {wideRow: {minWidth: '640px'}, narrowRow: {width: '240px'}} as const;

const Tip = defineComponent({
  name: 'PopoverTabBehaviorTip',
  props: ['tabBehavior', 'isModal', 'isTriggerWrapped', 'hasSeparateAnchor', 'triggerTooltip', 'isRowNarrow'],
  setup(props: TipProps) {
    const anchorRef = shallowRef<Element | null>(null);
    const popover = usePopover({
      dialogLabel: 'Tip',
      tabBehavior: props.tabBehavior,
      isModal: props.isModal,
      padding: 3,
      anchorRef: props.hasSeparateAnchor ? anchorRef : undefined,
    });
    const triggerRefFn = (element: Element | null) => popover.triggerRef(element as HTMLElement | null);
    const anchorRefFn = (element: Element | null) => { anchorRef.value = element; };
    return () => {
      const triggerProps = popover.triggerProps;
      const trigger = h(Button, {
        label: 'Show tip',
        tooltip: props.triggerTooltip,
        ref: props.isTriggerWrapped ? undefined : triggerRefFn,
        ...triggerProps,
        onClick: () => popover.toggle(),
      });
      return h(HStack, {
        gap: 3,
        style: props.hasSeparateAnchor ? styles.wideRow : props.isRowNarrow ? styles.narrowRow : undefined,
      }, {default: () => [
        h(Button, {label: 'Before'}),
        props.hasSeparateAnchor ? h(Button, {label: 'Target', ref: anchorRefFn}) : null,
        props.isTriggerWrapped ? h('span', {ref: triggerRefFn}, [trigger]) : trigger,
        h(Button, {label: 'After'}),
        h(Popover, {label: 'More', content: h(Text, {type: 'body'}, {default: () => 'More filters.'})}, {
          default: () => h(Button, {label: 'More'}),
        }),
        popover.render(() => [
          h(VStack, {gap: 2}, {default: () => [
            h(Text, {type: 'body'}, {default: () => 'Filters narrow the list.'}),
            h(HStack, {gap: 2}, {default: () => [
              h(Button, {label: 'Got it'}),
              h(Button, {label: 'Learn more', variant: 'ghost'}),
            ]}),
          ]}),
        ], {placement: 'below', style: {width: '240px'}}),
      ]});
    };
  },
});

const ToolbarTip = defineComponent({
  name: 'PopoverTabBehaviorToolbarTip',
  setup() {
    const popover = usePopover({dialogLabel: 'Tip', tabBehavior: 'pageOrder', padding: 3});
    const triggerRefFn = (element: Element | null) => popover.triggerRef(element as HTMLElement | null);
    return () => h(VStack, {gap: 3}, {default: () => [
      h(Button, {label: 'Before'}),
      h(Toolbar, {
        label: 'Tools',
        startContent: [
          h(Button, {
            label: 'Show tip',
            ref: triggerRefFn,
            ...popover.triggerProps,
            onClick: () => popover.toggle(),
          }),
          h(Button, {label: 'Bold'}),
        ],
      }),
      h(Button, {label: 'After'}),
      popover.render(() => [
        h(HStack, {gap: 2}, {default: () => [
          h(Button, {label: 'Got it'}),
          h(Button, {label: 'Learn more', variant: 'ghost'}),
        ]}),
      ], {placement: 'below', style: {width: '240px'}}),
    ]});
  },
});

const stories: readonly Fixture[] = [
  {name: 'PageOrder', layout: 'padded', view: () => h(Tip, {tabBehavior: 'pageOrder'})},
  {name: 'WrappedTrigger', layout: 'padded', view: () => h(Tip, {tabBehavior: 'pageOrder', isTriggerWrapped: true})},
  {name: 'SeparateAnchor', layout: 'padded', view: () => h(Tip, {tabBehavior: 'pageOrder', hasSeparateAnchor: true})},
  {name: 'TooltipTrigger', layout: 'padded', view: () => h(Tip, {tabBehavior: 'pageOrder', triggerTooltip: 'Opens the tip'})},
  {name: 'CutLabelTrigger', layout: 'padded', view: () => h(Tip, {tabBehavior: 'pageOrder', isRowNarrow: true})},
  {name: 'ToolbarTrigger', layout: 'padded', view: () => h(ToolbarTip)},
  {name: 'NotModal', layout: 'padded', view: () => h(Tip, {isModal: false})},
];

export default stories;
