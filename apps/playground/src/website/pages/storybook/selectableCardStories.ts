// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type VNode} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Link} from '@syntrofic/core/Link';
import {SelectableCard, type SelectableCardProps} from '@syntrofic/core/SelectableCard';
import {SelectableCardGroup} from '@syntrofic/core/SelectableCardGroup';
import {VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';
import {bold, details, horizontal, noop, story, variants} from './cardStoryHelpers';

function card(
  props: SelectableCardProps & Record<string, unknown>,
  content: () => VNode,
  change: (selected: boolean) => void = noop,
) {
  return h(SelectableCard, {...props, onChange: change}, {default: content});
}

const plans = [
  {id: 'basic', name: 'Basic', price: '$9/mo'},
  {id: 'pro', name: 'Pro', price: '$29/mo'},
  {id: 'enterprise', name: 'Enterprise', price: '$99/mo'},
];

function multi(name: string, title: string, initial: string[], isVariant = false): Fixture {
  return story(name, record => {
    const selected = ref(new Set(initial));
    const options = isVariant ? variants : ['React', 'Vue', 'Angular', 'Svelte'];
    function toggle(id: string, checked: boolean) {
      const next = new Set(selected.value);
      if (checked) next.add(id);
      else next.delete(id);
      selected.value = next;
      record([...next]);
    }
    return () => horizontal(() => options.map(label => {
      const id = label.toLowerCase();
      return card({
        key: id, label, isSelected: selected.value.has(id), width: isVariant ? 140 : 150,
        ...(isVariant && {variant: label as typeof variants[number]}),
      }, () => bold(label), checked => toggle(id, checked));
    }), isVariant);
  }, {title});
}

const fixtures: readonly Fixture[] = [
  story('SingleSelect', record => {
    const selected = ref(new Set(['basic']));
    function toggle(id: string, isNow: boolean) {
      const next = new Set(selected.value);
      if (isNow) next.add(id);
      else next.delete(id);
      selected.value = next;
      record([...next]);
    }
    return () => horizontal(() => plans.map(({id, name, price}) => card({
      key: id, label: name, isSelected: selected.value.has(id), width: 200,
    }, () => details(name, price), isNow => toggle(id, isNow))));
  }, {title: 'One Selected Card'}),
  multi('MultiSelect', 'Multi-Select (Checkbox)', ['react']),
  multi('ColorVariants', 'Color Variants', ['blue', 'purple'], true),
  story('Disabled', () => () => horizontal(() => [
    card({label: 'Enabled', isSelected: true, width: 200}, () => bold('Selected & Enabled')),
    card({label: 'Disabled', isSelected: true, isDisabled: true, width: 200}, () => bold('Selected & Disabled')),
    card({label: 'Disabled unselected', isSelected: false, isDisabled: true, width: 200}, () => bold('Unselected & Disabled')),
  ])),
  story('WithNestedButton', () => {
    const isSelected = ref(false);
    return () => card({label: 'Pro plan', isSelected: isSelected.value, width: 300},
      () => h(VStack, {gap: 2}, {default: () => [
        bold('Pro plan'),
        h(Button, {label: 'Details', variant: 'secondary', onClick: () => {}}),
      ]}),
      next => { isSelected.value = next; });
  }),
  story('NestedContent', () => {
    const isSelected = ref(false);
    const plan = ref<string | null>('basic');
    return () => h(VStack, {gap: 4}, {default: () => [
      card({label: 'Standalone', isSelected: isSelected.value, width: 280},
        () => nestedControls('Standalone'),
        next => { isSelected.value = next; }),
      h(SelectableCardGroup, {label: 'Plan', value: plan.value, onChange: (next: string | null) => { plan.value = next; }}, {default: () => [
        h(SelectableCard, {value: 'basic', label: 'Basic', width: 280} as never, {default: () => nestedControls('Basic')}),
        h(SelectableCard, {value: 'pro', label: 'Pro', width: 280} as never, {default: () => nestedControls('Pro')}),
      ]}),
    ]});
  }),
  story('LongText', () => {
    const selected = ref(new Set(['support']));
    const options = [
      {
        id: 'support',
        name: 'Priority support with a dedicated onboarding specialist',
        description:
          'Replies within one business hour, a named contact for your team, and a guided setup call for every new workspace you add this year.',
      },
      {
        id: 'export',
        name: 'Nightly export to workspacearchive7f3c9a1e2b4d6c8e0f',
        description:
          'Writes every project to the archive above. The name is one unbroken word, so it breaks across lines.',
      },
    ];
    function toggle(id: string, isNow: boolean) {
      const next = new Set(selected.value);
      if (isNow) next.add(id);
      else next.delete(id);
      selected.value = next;
    }
    return () => horizontal(() => options.map(option => card({
      key: option.id, label: option.name, isSelected: selected.value.has(option.id), width: 260,
    }, () => h(VStack, {gap: 1}, {default: () => [
      bold(option.name),
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () => option.description}),
    ]}), isNow => toggle(option.id, isNow))));
  }, {title: 'Long Text'}),
  story('NarrowWidth', () => {
    const selected = ref(new Set(['yearly']));
    const options = [
      {id: 'monthly', name: 'Monthly', description: 'Billed every month'},
      {id: 'yearly', name: 'Yearly', description: 'Billed once a year'},
    ];
    function toggle(id: string, isNow: boolean) {
      const next = new Set(selected.value);
      if (isNow) next.add(id);
      else next.delete(id);
      selected.value = next;
    }
    return () => h(VStack, {gap: 2}, {default: () => options.map(option => card({
      key: option.id, label: option.name, isSelected: selected.value.has(option.id), width: 120,
    }, () => h(VStack, {gap: 1}, {default: () => [
      bold(option.name),
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () => option.description}),
    ]}), isNow => toggle(option.id, isNow)))});
  }, {title: 'Narrow Width'}),
  story('ReadOnlyNestedControls', () => {
    const isSelected = ref(false);
    return () => card({label: 'Workspace', isSelected: isSelected.value, width: 320},
      () => h(VStack, {gap: 2}, {default: () => [
        bold('Workspace'),
        h(CheckboxInput, {label: 'Pinned', value: true, isReadOnly: true, onChange: () => {}}),
        h('input', {
          'aria-label': 'Plan code',
          'aria-readonly': 'true',
          readonly: true,
          value: 'PRO',
        }),
      ]}),
      next => { isSelected.value = next; });
  }, {title: 'Read-only controls inside'}),
];

const NestedControls = defineComponent({
  name: 'SelectableCardNestedControls',
  props: {name: {type: String, required: true}},
  setup(props) {
    const note = ref('');
    const isGift = ref(false);
    return () => h(VStack, {gap: 2}, {default: () => [
      bold(props.name),
      h(Button, {label: `${props.name} details`, variant: 'secondary', onClick: () => {}}),
      h(Link, {href: '#terms'}, {default: () => `${props.name} terms`}),
      h(TextInput, {label: `${props.name} note`, value: note.value, onChange: (next: string) => { note.value = next; }}),
      h(CheckboxInput, {label: `${props.name} gift`, value: isGift.value, onChange: (next: boolean) => { isGift.value = next; }}),
      h('div', {
        contenteditable: true,
        role: 'textbox',
        'aria-label': `${props.name} message`,
      }, 'Message'),
    ]});
  },
});

function nestedControls(name: string): VNode {
  return h(NestedControls, {name});
}

export default fixtures;
