// Copyright (c) Meta Platforms, Inc. and affiliates.
//
// Vue ports of upstream docsite gallery showcases, batch 2: form controls
// and inputs. Compositions mirror the upstream TSX verbatim.

import {defineComponent, h, ref, type Component} from 'vue';
import {Center} from '@syntrofic/core/Center';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {DateInput} from '@syntrofic/core/DateInput';
import {DateRangeInput} from '@syntrofic/core/DateRangeInput';
import {DateTimeInput} from '@syntrofic/core/DateTimeInput';
import {FileInput} from '@syntrofic/core/FileInput';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {PowerSearch} from '@syntrofic/core/PowerSearch';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';
import {Switch} from '@syntrofic/core/Switch';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {TimeInput} from '@syntrofic/core/TimeInput';
import {Tokenizer} from '@syntrofic/core/Tokenizer';
import {Typeahead, TypeaheadItem} from '@syntrofic/core/Typeahead';
import {Avatar} from '@syntrofic/core/Avatar';
import {HStack, Stack} from '@syntrofic/core/Layout';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {SelectableCardGroup} from '@syntrofic/core/SelectableCardGroup';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Icon} from '@syntrofic/core/Icon';
import {Heading, Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Layout';
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';

function showcase(name: string, setup: () => () => unknown) {
  return defineComponent({name: `Gallery${name}`, setup}) as Component;
}

// ---- CheckboxInputShowcase.tsx ----
export const CheckboxInputShowcase = showcase('CheckboxInputShowcase', () => {
  const notifications = ref(true);
  const marketing = ref(false);
  return () =>
    h(Stack, {direction: 'vertical', gap: 2}, () => [
      h(CheckboxInput, {
        label: 'Checked', value: notifications.value,
        onChange: (next: boolean) => { notifications.value = next; },
      }),
      h(CheckboxInput, {
        label: 'Unchecked', value: marketing.value,
        onChange: (next: boolean) => { marketing.value = next; },
      }),
    ]);
});

// ---- CheckboxListShowcase.tsx (upstream file read below) ----

// ---- DateInputShowcase.tsx ----
export const DateInputShowcase = showcase('DateInputShowcase', () => {
  const date = ref<string | undefined>(undefined);
  return () =>
    h(Stack, {direction: 'vertical', width: '100%', style: {minWidth: '240px', maxWidth: '400px'}}, () =>
      h(DateInput, {
        label: 'Start date', placeholder: 'Select a date', value: date.value,
        onChange: (next: string | undefined) => { date.value = next; }, hasClear: true,
      }),
    );
});

// ---- DateRangeInputShowcase.tsx ----
function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function lastDays(n: number) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (n - 1));
  return {start: toISODate(start), end: toISODate(end)};
}
const dateRangePresets = [
  {label: 'Last 7 days', getRange: () => lastDays(7)},
  {label: 'Last 30 days', getRange: () => lastDays(30)},
];
export const DateRangeInputShowcase = showcase('DateRangeInputShowcase', () => {
  const range = ref<unknown>(null);
  return () =>
    h(Stack, {direction: 'vertical', width: '100%', style: {maxWidth: '400px'}}, () =>
      h(DateRangeInput, {
        label: 'Date range', value: range.value,
        onChange: (next: unknown) => { range.value = next; },
        presets: dateRangePresets,
      }),
    );
});

// ---- DateTimeInputShowcase.tsx ----
export const DateTimeInputShowcase = showcase('DateTimeInputShowcase', () => {
  const dateTime = ref<string | undefined>(undefined);
  return () =>
    h(Stack, {direction: 'vertical', width: '100%', style: {minWidth: '240px', maxWidth: '400px'}}, () =>
      h(DateTimeInput, {
        label: 'Meeting time', placeholder: 'Select a date', value: dateTime.value,
        onChange: (next: string | undefined) => { dateTime.value = next; }, hasClear: true,
      }),
    );
});

// ---- FileInputShowcase.tsx ----
export const FileInputShowcase = showcase('FileInputShowcase', () => {
  const value = ref<unknown>(null);
  return () =>
    h('div', {style: {width: '350px'}}, [
      h(FileInput, {
        label: 'Upload file', value: value.value,
        onChange: (next: unknown) => { value.value = next; },
        placeholder: 'Click to browse',
      }),
    ]);
});

// ---- FormLayoutShowcase.tsx ----
export const FormLayoutShowcase = showcase('FormLayoutShowcase', () => {
  const first = ref('Priya');
  const last = ref('Sharma');
  const email = ref('priya.sharma@example.com');
  const city = ref('San Francisco');
  const state = ref('CA');
  const zip = ref('94105');
  const input = (label: string, model: typeof first) =>
    h(TextInput, {
      label, value: model.value,
      onChange: (next: string) => { model.value = next; },
    });
  return () =>
    h(FormLayout, null, () => [
      h(FormLayout, {direction: 'horizontal'}, () => [
        input('First Name', first),
        input('Last Name', last),
      ]),
      input('Email', email),
      h(FormLayout, {direction: 'horizontal'}, () => [
        input('City', city),
        input('State', state),
        input('ZIP', zip),
      ]),
    ]);
});

// ---- InputGroupShowcase.tsx ----
export const InputGroupShowcase = showcase('InputGroupShowcase', () => {
  const price = ref('');
  const url = ref('');
  return () =>
    h(Stack, {direction: 'vertical', gap: 4, width: '100%', style: {maxWidth: '400px'}}, () => [
      h(InputGroup, {label: 'Price'}, () => [
        h(InputGroupText, null, () => '$'),
        h(TextInput, {
          label: 'Amount', isLabelHidden: true, value: price.value,
          onChange: (next: string) => { price.value = next; }, placeholder: '0.00',
        }),
      ]),
      h(InputGroup, {label: 'Website'}, () => [
        h(InputGroupText, null, () => 'https://'),
        h(TextInput, {
          label: 'URL', isLabelHidden: true, value: url.value,
          onChange: (next: string) => { url.value = next; }, placeholder: 'example',
        }),
        h(InputGroupText, null, () => '.com'),
      ]),
    ]);
});

// ---- MultiSelectorShowcase.tsx ----
export const MultiSelectorShowcase = showcase('MultiSelectorShowcase', () => {
  const value = ref<string[]>([]);
  return () =>
    h('div', {style: {width: '300px'}}, [
      h(MultiSelector, {
        label: 'Columns',
        options: ['Name', 'Email', 'Role', 'Status', 'Created'],
        value: value.value,
        onChange: (next: string[]) => { value.value = next; },
        placeholder: 'Select columns...',
      }),
    ]);
});

// ---- NumberInputShowcase.tsx ----
export const NumberInputShowcase = showcase('NumberInputShowcase', () => {
  const value = ref<number | null>(0);
  return () =>
    h('div', {style: {width: '300px'}}, [
      h(NumberInput, {
        label: 'Quantity', placeholder: 'Enter quantity', value: value.value,
        onChange: (next: number | null) => { value.value = next; },
        formatValue: (num: number | null) => `${num ?? 0} items`,
        hasNumberSteppers: true,
      }),
    ]);
});

// ---- PowerSearchShowcase.tsx ----
const powerSearchConfig = {
  name: 'BasicSearch',
  fields: [
    {
      key: 'status',
      label: 'Status',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {
            type: 'enum',
            values: [
              {value: 'open', label: 'Open'},
              {value: 'in_progress', label: 'In Progress'},
              {value: 'closed', label: 'Closed'},
            ],
          },
        },
      ],
    },
    {
      key: 'title',
      label: 'Title',
      defaultOperator: 'contains',
      operators: [
        {key: 'contains', label: 'contains', value: {type: 'string'}},
      ],
    },
  ],
};
const powerSearchInitial = [
  {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  {field: 'title', operator: 'contains', value: {type: 'string', value: 'dashboard'}},
];
export const PowerSearchShowcase = showcase('PowerSearchShowcase', () => {
  const filters = ref<unknown[]>(powerSearchInitial);
  return () =>
    h('div', {style: {display: 'grid', gridTemplateColumns: 'minmax(0, 400px)'}}, [
      h(PowerSearch, {
        config: powerSearchConfig,
        filters: filters.value,
        onChange: (next: unknown[]) => { filters.value = [...next]; },
        placeholder: 'Search by status, title...',
      }),
    ]);
});

// ---- RadioListShowcase.tsx ----
export const RadioListShowcase = showcase('RadioListShowcase', () => {
  const value = ref('');
  return () =>
    h(RadioList, {
      label: 'Notification preference', value: value.value,
      onChange: (next: string) => { value.value = next; },
    }, () => [
      h(RadioListItem, {label: 'Email', value: 'email'}),
      h(RadioListItem, {label: 'SMS', value: 'sms'}),
      h(RadioListItem, {label: 'Push notification', value: 'push'}),
    ]);
});

// ---- RadioListItemShowcase.tsx ----
export const RadioListItemShowcase = showcase('RadioListItemShowcase', () => {
  const value = ref('standard');
  return () =>
    h(RadioList, {
      label: 'Shipping method', value: value.value,
      onChange: (next: string) => { value.value = next; },
    }, () => [
      h(RadioListItem, {label: 'Standard', value: 'standard', description: '5–7 business days'}),
      h(RadioListItem, {label: 'Express', value: 'express', description: '2–3 business days'}),
      h(RadioListItem, {label: 'Overnight', value: 'overnight', description: 'Next business day'}),
      h(RadioListItem, {label: 'Same day', value: 'sameday', description: 'Not available in your area', isDisabled: true}),
    ]);
});

// ---- SegmentedControlShowcase.tsx ----
export const SegmentedControlShowcase = showcase('SegmentedControlShowcase', () => {
  const value = ref('grid');
  return () =>
    h(SegmentedControl, {
      value: value.value, label: 'View mode',
      onChange: (next: string) => { value.value = next; },
    }, () => [
      h(SegmentedControlItem, {value: 'grid', label: 'Grid'}),
      h(SegmentedControlItem, {value: 'list', label: 'List'}),
      h(SegmentedControlItem, {value: 'table', label: 'Table'}),
    ]);
});

// ---- SegmentedControlItemShowcase.tsx ----
export const SegmentedControlItemShowcase = showcase('SegmentedControlItemShowcase', () => {
  const view = ref('board');
  return () =>
    h(Center, null, () =>
      h(SegmentedControl, {
        value: view.value, label: 'View mode',
        onChange: (next: string) => { view.value = next; },
      }, () => [
        h(SegmentedControlItem, {value: 'board', label: 'Board'}, {icon: () => h(Icon, {icon: 'viewColumns'})}),
        h(SegmentedControlItem, {value: 'list', label: 'List'}, {icon: () => h(Icon, {icon: 'menu'})}),
        h(SegmentedControlItem, {value: 'timeline', label: 'Timeline'}, {icon: () => h(Icon, {icon: 'calendar'})}),
        h(SegmentedControlItem, {value: 'chart', label: 'Chart', isDisabled: true}, {icon: () => h(Icon, {icon: 'arrowsUpDown'})}),
      ]),
    );
});

// ---- SelectableCardShowcase.tsx ----
const addOns = [
  {id: 'storage', name: 'Extra storage', price: '+$5/mo', desc: '100 GB more space'},
  {id: 'support', name: 'Priority support', price: '+$15/mo', desc: 'Replies within an hour'},
  {id: 'backups', name: 'Daily backups', price: '+$10/mo', desc: 'Kept for 30 days'},
];
export const SelectableCardShowcase = showcase('SelectableCardShowcase', () => {
  const selected = ref(new Set(['backups']));
  return () =>
    h(Stack, {direction: 'horizontal', gap: 3}, () =>
      addOns.map(addOn =>
        h(SelectableCard, {
          key: addOn.id,
          label: addOn.name,
          isSelected: selected.value.has(addOn.id),
          onChange: (isNow: boolean) => {
            const next = new Set(selected.value);
            if (isNow) next.add(addOn.id); else next.delete(addOn.id);
            selected.value = next;
          },
          width: 180,
        }, () =>
          h(Stack, {direction: 'vertical', gap: 1}, () => [
            h(Heading, {level: 4}, () => addOn.name),
            h(Text, {type: 'large', weight: 'bold'}, () => addOn.price),
            h(Text, {type: 'supporting', color: 'secondary'}, () => addOn.desc),
          ]),
        ),
      ),
    );
});

// ---- SelectableCardGroupShowcase.tsx ----
const plans = [
  {value: 'basic', name: 'Basic', price: '$9 a month', detail: 'One project'},
  {value: 'pro', name: 'Pro', price: '$29 a month', detail: 'Unlimited projects'},
  {value: 'team', name: 'Team', price: '$99 a month', detail: 'Shared workspaces'},
];
export const SelectableCardGroupShowcase = showcase('SelectableCardGroupShowcase', () => {
  const plan = ref<string | null>('pro');
  return () =>
    h(SelectableCardGroup, {
      label: 'Plan',
      description: 'Billed monthly. You can change it at any time.',
      value: plan.value,
      onChange: (next: string | null) => { plan.value = next; },
    }, () =>
      plans.map(item =>
        h(SelectableCard, {
          key: item.value, value: item.value, label: item.name, width: 180,
        }, () =>
          h(VStack, {gap: 1}, () => [
            h(Text, {type: 'body', weight: 'bold'}, () => item.name),
            h(Text, {type: 'body'}, () => item.price),
            h(Text, {type: 'supporting', color: 'secondary'}, () => item.detail),
          ]),
        ),
      ),
    );
});

// ---- SelectorShowcase.tsx ----
export const SelectorShowcase = showcase('SelectorShowcase', () => {
  const value = ref<string | undefined>(undefined);
  return () =>
    h(Selector, {
      controlStyle: {width: '300px'},
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Orange', 'Mango', 'Pineapple'],
      placeholder: 'Select a fruit...',
      value: value.value,
      onChange: (next: string | undefined) => { value.value = next; },
    });
});

// ---- SliderShowcase.tsx ----
export const SliderShowcase = showcase('SliderShowcase', () => {
  const value = ref(50);
  return () =>
    h(Slider, {
      label: 'Volume', value: value.value,
      onChange: (next: number) => { value.value = next; },
      containerStyle: {width: '300px'},
    });
});

// ---- SwitchShowcase.tsx ----
export const SwitchShowcase = showcase('SwitchShowcase', () => {
  const enabled = ref(true);
  return () =>
    h(Switch, {
      label: 'Enable notifications', value: enabled.value,
      onChange: (next: boolean) => { enabled.value = next; },
    });
});

// ---- TextAreaShowcase.tsx ----
export const TextAreaShowcase = showcase('TextAreaShowcase', () => {
  const value = ref('');
  return () =>
    h('div', {style: {width: '400px', maxWidth: '100%'}}, [
      h(TextArea, {
        label: 'Description', value: value.value,
        onChange: (next: string) => { value.value = next; },
        placeholder: 'Enter a description...',
      }),
    ]);
});

// ---- TextInputShowcase.tsx ----
export const TextInputShowcase = showcase('TextInputShowcase', () => {
  const value = ref('');
  return () =>
    h('div', {style: {width: '300px'}}, [
      h(TextInput, {
        label: 'Name', value: value.value,
        onChange: (next: string) => { value.value = next; },
        placeholder: 'Enter your name',
      }),
    ]);
});

// ---- TimeInputShowcase.tsx ----
export const TimeInputShowcase = showcase('TimeInputShowcase', () => {
  const time = ref<string | undefined>(undefined);
  return () =>
    h(Stack, {direction: 'vertical', width: '100%', style: {minWidth: '240px', maxWidth: '400px'}}, () =>
      h(TimeInput, {
        label: 'Time', placeholder: 'Select a time', value: time.value,
        onChange: (next: string | undefined) => { time.value = next; },
      }),
    );
});

// ---- TokenizerShowcase.tsx ----
const tokenizerTags = [
  {id: '1', label: 'Design'},
  {id: '2', label: 'Engineering'},
  {id: '3', label: 'Marketing'},
  {id: '4', label: 'Product'},
  {id: '5', label: 'Research'},
  {id: '6', label: 'Sales'},
];
const tokenizerSource = {
  search: (query: string) =>
    tokenizerTags.filter(tag => tag.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => tokenizerTags,
};
export const TokenizerShowcase = showcase('TokenizerShowcase', () => {
  const value = ref([tokenizerTags[0], tokenizerTags[1]]);
  return () =>
    h('div', {style: {display: 'grid', gridTemplateColumns: 'minmax(0, 400px)'}}, [
      h(Tokenizer, {
        label: 'Tags', placeholder: 'Search...',
        searchSource: tokenizerSource,
        value: value.value,
        onChange: (next: never[]) => { value.value = next; },
      }),
    ]);
});

// ---- ToggleButtonGroupShowcase.tsx ----
export const ToggleButtonGroupShowcase = showcase('ToggleButtonGroupShowcase', () => {
  const view = ref<string | null>('grid');
  const filters = ref<string[]>(['active']);
  return () =>
    h(VStack, {gap: 4}, () => [
      h(VStack, {gap: 1}, () => [
        h(Text, {type: 'label', color: 'secondary'}, () => 'Single select'),
        h(ToggleButtonGroup, {
          value: view.value, label: 'View mode',
          onChange: (next: string | null) => { view.value = next; },
        }, () => [
          h(ToggleButton, {value: 'list', label: 'List'}),
          h(ToggleButton, {value: 'grid', label: 'Grid'}),
          h(ToggleButton, {value: 'board', label: 'Board'}),
        ]),
      ]),
      h(VStack, {gap: 1}, () => [
        h(Text, {type: 'label', color: 'secondary'}, () => 'Multi select'),
        h(ToggleButtonGroup, {
          type: 'multiple', value: filters.value, label: 'Status filters',
          onChange: (next: string[]) => { filters.value = next; },
        }, () => [
          h(ToggleButton, {value: 'active', label: 'Active'}),
          h(ToggleButton, {value: 'pending', label: 'Pending'}),
          h(ToggleButton, {value: 'closed', label: 'Closed'}),
        ]),
      ]),
    ]);
});

// ---- TypeaheadShowcase.tsx ----
const typeaheadFruits = [
  {id: '1', label: 'Apple'},
  {id: '2', label: 'Banana'},
  {id: '3', label: 'Cherry'},
  {id: '4', label: 'Date'},
  {id: '5', label: 'Elderberry'},
  {id: '6', label: 'Fig'},
  {id: '7', label: 'Grape'},
  {id: '8', label: 'Honeydew'},
];
const fruitSource = {
  search: (query: string) =>
    typeaheadFruits.filter(f => f.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => typeaheadFruits.slice(0, 5),
};
export const TypeaheadShowcase = showcase('TypeaheadShowcase', () => {
  const value = ref<unknown>(null);
  return () =>
    h('div', {style: {width: '320px'}}, [
      h(Typeahead, {
        label: 'Fruit', placeholder: 'Search fruits...',
        searchSource: fruitSource, value: value.value,
        onChange: (next: unknown) => { value.value = next; },
      }),
    ]);
});

// ---- TypeaheadItemShowcase.tsx ----
interface PersonItem {
  id: string;
  label: string;
  auxiliaryData: {role: string};
}
const people: PersonItem[] = [
  {id: '1', label: 'Alice Johnson', auxiliaryData: {role: 'Engineer'}},
  {id: '2', label: 'Bob Smith', auxiliaryData: {role: 'Designer'}},
  {id: '3', label: 'Charlie Brown', auxiliaryData: {role: 'Product Manager'}},
  {id: '4', label: 'Diana Prince', auxiliaryData: {role: 'Data Scientist'}},
  {id: '5', label: 'Eve Davis', auxiliaryData: {role: 'QA Engineer'}},
];
const peopleSource = {
  search: (query: string) =>
    people.filter(p => p.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => people.slice(0, 4),
};
export const TypeaheadItemShowcase = showcase('TypeaheadItemShowcase', () => {
  const value = ref<PersonItem | null>(null);
  return () =>
    h(Center, {width: 320}, () =>
      h(Typeahead, {
        label: 'Assignee', placeholder: 'Search people...',
        searchSource: peopleSource, value: value.value,
        onChange: (next: PersonItem | null) => { value.value = next; },
        renderItem: (item: PersonItem) =>
          h(TypeaheadItem, {
            item,
            description: item.auxiliaryData.role,
          }, {icon: () => h(Avatar, {name: item.label, size: 'md'})}),
      }),
    );
});

// ---- CheckboxListShowcase.tsx ----
export const CheckboxListShowcase = showcase('CheckboxListShowcase', () => {
  const value = ref<string[]>(['email']);
  return () =>
    h(CheckboxList, {
      label: 'Notification preferences',
      description: 'Choose how you would like to be notified',
      value: value.value,
      onChange: (next: string[]) => { value.value = next; },
      hasDividers: true,
    }, () => [
      h(CheckboxListItem, {label: 'Email', value: 'email', description: 'Weekly digest every Monday'}),
      h(CheckboxListItem, {label: 'Push notification', value: 'push', description: 'Instant alerts on your device'}),
      h(CheckboxListItem, {label: 'SMS', value: 'sms', description: 'Standard messaging rates apply'}),
    ]);
});

// ---- CheckboxListItemShowcase.tsx ----
export const CheckboxListItemShowcase = showcase('CheckboxListItemShowcase', () => {
  const value = ref<string[]>(['updates', 'security']);
  return () =>
    h(CheckboxList, {
      label: 'Email preferences',
      value: value.value,
      onChange: (next: string[]) => { value.value = next; },
      hasDividers: true,
    }, () => [
      h(CheckboxListItem, {label: 'Product updates', value: 'updates', description: 'New features and improvements'}),
      h(CheckboxListItem, {label: 'Security alerts', value: 'security', description: 'Important account security notifications'}),
      h(CheckboxListItem, {label: 'Marketing', value: 'marketing', description: 'Tips, offers, and promotions'}),
      h(CheckboxListItem, {label: 'Beta program', value: 'beta', description: 'Currently closed to new members', isDisabled: true}),
    ]);
});
