// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onMounted, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {Table, useTableSortable, useTableSortableState, type TableColumn, type TableSortState} from '@syntrofic/core/Table';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {frame, note, select, story, table} from './tableSatelliteStoryHelpers';

const employees = [
  {id: '1', name: 'Alice', email: 'alice@example.com', role: 'Engineer', age: 32, isLocked: false},
  {id: '2', name: 'Bob', email: 'bob@example.com', role: 'Designer', age: 28, isLocked: false},
  {id: '3', name: 'Charlie', email: 'charlie@example.com', role: 'Manager', age: 45, isLocked: false},
  {id: '4', name: 'Diana', email: 'diana@example.com', role: 'Engineer', age: 37, isLocked: true},
  {id: '5', name: 'Eve', email: 'eve@example.com', role: 'Admin', age: 29, isLocked: false},
];
type Employee = typeof employees[number];
const columns: TableColumn<Employee>[] = [
  {key: 'name', header: 'Name', sortable: true}, {key: 'email', header: 'Email', sortable: true},
  {key: 'role', header: 'Role', sortable: true}, {key: 'age', header: 'Age', sortable: true},
];
const customColumns = columns.map(column => ({
  ...column,
  sortable: column.key === 'age' ? {sortKey: 'yearsOld'} : column.key === 'email' ? {sortKey: 'emailSort'} : true,
}));
const nameAscending: TableSortState = [{sortKey: 'name', direction: 'ascending'}];
const ageDescending: TableSortState = [{sortKey: 'age', direction: 'descending'}];
const big = defineTheme({name: 'story-large-sort-indicator', componentIcons: {'table-sort-indicator': {size: 'lg'}}});
const hidden = defineTheme({name: 'story-hidden-sort-indicator', componentIcons: {'table-sort-indicator': null}});

type Mode = 'single' | 'multi' | 'custom' | 'unsorted' | 'selected' | 'controlled';
function example(name: string, mode: Mode) {
  return story(name, () => {
    const controlled = ref<TableSortState>(ageDescending);
    const collator = new Intl.Collator('en');
    const state = useTableSortableState<Employee>({
      data: employees,
      get sort() { return mode === 'controlled' ? controlled.value : undefined; },
      onSortChange(next) { if (mode === 'controlled') controlled.value = next; },
      defaultSort: mode === 'multi' ? [{sortKey: 'role', direction: 'ascending'}]
        : mode === 'custom' ? [{sortKey: 'yearsOld', direction: 'ascending'}]
        : mode === 'unsorted' ? [] : nameAscending,
      isMultiSortEnabled: mode === 'multi',
      allowUnsortedState: true,
      comparators: mode === 'custom' ? {yearsOld: (a, b) => a.age - b.age, emailSort: (a, b) => collator.compare(a.email, b.email)} : undefined,
    });
    const sortable = useTableSortable<Employee>({
      get sort() { return state.sort; }, onSortChange(next) { state.sortConfig.onSortChange(next); },
      isMultiSortEnabled: mode === 'multi',
    });
    const selection = mode === 'selected' ? select(() => state.sortedData) : undefined;
    function description() {
      const first = state.sort[0];
      const current = first ? first.sortKey + ' ' + first.direction : mode === 'unsorted' ? 'unsorted' : 'none';
      switch (mode) {
        case 'multi': return 'Shift+click column headers to add secondary sorts. Active sorts: ' + (state.sort.map(entry => entry.sortKey + ' (' + entry.direction + ')').join(', ') || 'none');
        case 'custom': return 'Age column uses sortKey "yearsOld", Email uses "emailSort". Current: ' + current;
        case 'unsorted': return 'Cycles: ascending → descending → unsorted. Current: ' + current;
        case 'selected': return 'Sorting + Selection composed together. Selected: ' + selection!.selected.value.size + ' of ' + employees.length + '. Sort: ' + current;
        case 'controlled': return 'Controlled mode — external state. Current: ' + current;
        default: return 'Click a column header to sort. Current: ' + current;
      }
    }
    return () => frame([
      note(description()),
      mode === 'controlled' ? h('div', {style: {display: 'flex', gap: '8px', marginBottom: '8px'}}, [
        h('button', {type: 'button', onClick: () => { controlled.value = nameAscending; }}, 'Sort by Name ↑'),
        h('button', {type: 'button', onClick: () => { controlled.value = ageDescending; }}, 'Sort by Age ↓'),
        h('button', {type: 'button', onClick: () => { controlled.value = []; }}, 'Clear Sort'),
      ]) : null,
      table(state.sortedData, mode === 'custom' ? customColumns : columns,
        selection ? {sortable, selection: selection.plugin} : {sortable}),
    ], 700);
  });
}

const fixtures: readonly Fixture[] = [
  example('SingleSort', 'single'),
  example('MultiSort', 'multi'),
  example('CustomSortKey', 'custom'),
  example('AllowUnsortedState', 'unsorted'),
  example('WithSelection', 'selected'),
  example('Controlled', 'controlled'),
  story('IndicatorSlotSize', () => {
    const sort = useTableSortable<Employee>({sort: nameAscending, onSortChange: () => {}});
    const demo = (name: string) => h('div', {'data-testid': name}, [table(employees, columns, {sort})]);
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
      demo('default-indicator'),
      h(Theme, {theme: big}, {default: () => demo('large-indicator')}),
      h(Theme, {theme: hidden}, {default: () => demo('hidden-indicator')}),
    ]);
  }),
  story('SortHeaderUnsorted', () => () => h(SortHeaderState)),
  story('SortHeaderAscending', () => () =>
    h(SortHeaderState, {initialSort: [{sortKey: 'name', direction: 'ascending'}]})),
  story('SortHeaderDescending', () => () =>
    h(SortHeaderState, {initialSort: [{sortKey: 'name', direction: 'descending'}]})),
  story('SortHeaderWithControl', () => () => h(SortHeaderState, {hasHeaderControl: true})),
  story('SortHeaderKeyboardFocus', () => () => h(SortHeaderState, {focusesSortButton: true})),
];

// =============================================================================
// Sort header states (one rendered state per story, for screenshots)
// =============================================================================

const SortHeaderState = defineComponent({
  name: 'SortHeaderState',
  props: {
    initialSort: {type: Array as () => TableSortState, default: () => []},
    hasHeaderControl: {type: Boolean, default: false},
    focusesSortButton: {type: Boolean, default: false},
  },
  setup(props) {
    const sort = ref<TableSortState>(props.initialSort);
    const wrapper = ref<HTMLDivElement>();
    const sortPlugin = useTableSortable<Employee>({
      get sort() { return sort.value; },
      onSortChange: (next: TableSortState) => { sort.value = next; },
    });
    onMounted(() => {
      if (props.focusesSortButton) {
        wrapper.value
          ?.querySelector<HTMLButtonElement>('th button')
          ?.focus({focusVisible: true} as FocusOptions);
      }
    });
    return () => {
      const stateColumns: TableColumn<Employee>[] = [
        {key: 'name', header: 'Name', sortable: true},
        {
          key: 'role',
          header: props.hasHeaderControl
            ? h('span', null, [
                'Role ',
                h(Button, {
                  label: 'About the role column',
                  icon: h(Icon, {icon: 'info'}),
                  isIconOnly: true,
                  variant: 'ghost',
                  size: 'sm',
                }),
              ])
            : 'Role',
          sortable: true,
        },
        {key: 'age', header: 'Age', sortable: true, align: 'end'},
      ];
      return h('div', {ref: wrapper}, [
        h(Table as never, {
          data: employees,
          columns: stateColumns,
          idKey: 'id',
          plugins: {sort: sortPlugin},
        }),
      ]);
    };
  },
});

export default fixtures;
