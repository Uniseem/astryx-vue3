// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {useTableInfinityMeasuredRows, useTableInfinityVirtualization} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

const ROWS = 1_000_000_000;
const COLUMNS = 1_000_000;
const NOTES = [
  'Short note.',
  'A longer note that wraps onto a second line in this column.',
  'A long note that wraps over three lines in this column. The row grows to fit it, and the rows below it move down.',
  'Two words.',
];
type Sizing = 'fixed' | 'index' | 'measured';
type Row = {id: number} & Record<string, unknown>;
const getRow = (index: number): Row => ({id: index});
const getColumn = (index: number): TableColumn<Row> => ({
  key: String(index),
  header: `Column ${index + 1}`,
  renderCell: row => `R${row.id + 1} C${index + 1}`,
});

const InfinityTableShowcase = defineComponent({
  name: 'InfinityTableShowcase',
  props: ['direction'],
  setup(props: {direction?: 'ltr' | 'rtl'}) {
    const {tableProps, scrollToCell} = useTableInfinityVirtualization<Row>({
      rowCount: ROWS,
      columnCount: COLUMNS,
      rowHeight: 32,
      columnWidth: 184,
      viewportHeight: 320,
      viewportWidth: 552,
      headerHeight: 36,
      direction: props.direction,
      viewportLabel: 'Table viewport',
      rowScrollbarLabel: 'Scroll rows',
      columnScrollbarLabel: 'Scroll columns',
      getRow,
      getColumn,
    });
    return () => h(VStack, {gap: 3}, {default: () => [
      h(Text, null, {default: () => 'One billion rows and one million columns.'}),
      h(HStack, {gap: 2}, {default: () => [
        h(Button, {label: 'First', variant: 'secondary', onClick: () => scrollToCell(0, 0)}),
        h(Button, {label: 'Middle', variant: 'secondary', onClick: () => scrollToCell(ROWS / 2, COLUMNS / 2)}),
        h(Button, {label: 'Last', variant: 'secondary', onClick: () => scrollToCell(ROWS - 1, COLUMNS - 1)}),
      ]}),
      h(Table, {...tableProps, idKey: 'id', 'aria-label': 'Archive table'}),
    ]});
  },
});

const SizesDemo = defineComponent({
  name: 'InfinityTableSizesDemo',
  setup() {
    const sizing = ref<Sizing>('index');
    const measuredRows = useTableInfinityMeasuredRows({columnIndex: 0});
    const {tableProps, scrollToCell} = useTableInfinityVirtualization<Row>({
      rowCount: ROWS,
      columnCount: COLUMNS,
      get rowHeight() { return sizing.value === 'index' ? rowHeightAt : 32; },
      get columnWidth() { return sizing.value === 'fixed' ? 184 : columnWidthAt; },
      get measuredRows() { return sizing.value === 'measured' ? measuredRows : undefined; },
      get sizeGeneration() { return sizing.value; },
      viewportHeight: 320,
      viewportWidth: 552,
      headerHeight: 36,
      viewportLabel: 'Table viewport',
      rowScrollbarLabel: 'Scroll rows',
      columnScrollbarLabel: 'Scroll columns',
      getRow,
      getColumn: index => index === 0
        ? {
            key: 'note',
            header: 'Note',
            renderCell: row => row.id % 5 === 4
              ? ''
              : `${row.id + 1}. ${NOTES[row.id % NOTES.length]}`,
          }
        : getColumn(index),
    } as Parameters<typeof useTableInfinityVirtualization<Row>>[0]);
    return () => {
      return h(VStack, {gap: 3}, {default: () => [
        h(SegmentedControl, {
          label: 'Row and column sizes', value: sizing.value,
          onChange: (value: string | null | undefined) => { if (value) sizing.value = value as Sizing; },
        }, {default: () => [
          h(SegmentedControlItem, {value: 'fixed', label: 'Fixed'}),
          h(SegmentedControlItem, {value: 'index', label: 'By index'}),
          h(SegmentedControlItem, {value: 'measured', label: 'Measured'}),
        ]}),
        h(HStack, {gap: 2}, {default: () => [
          h(Button, {label: 'First', variant: 'secondary', onClick: () => scrollToCell(0, 0)}),
          h(Button, {label: 'Middle', variant: 'secondary', onClick: () => scrollToCell(ROWS / 2, 0)}),
          h(Button, {label: 'Last', variant: 'secondary', onClick: () => scrollToCell(ROWS - 1, COLUMNS - 1)}),
        ]}),
        h(Table, {...tableProps, idKey: 'id', 'aria-label': 'Sizes table'}),
      ]});
    };
  },
});

const rowHeightAt = (index: number) => [32, 48, 72][index % 3];
const columnWidthAt = (index: number) =>
  index === 0 ? 240 : index % 4 === 0 ? 200 : 128;

const stories: readonly Fixture[] = [
  {name: 'Archive', layout: 'centered', view: () => h(InfinityTableShowcase)},
  {name: 'Rtl', layout: 'centered', view: () => h('div', {dir: 'rtl'}, [h(InfinityTableShowcase, {direction: 'rtl'})])},
  {name: 'Sizes', layout: 'centered', view: () => h(SizesDemo)},
];

export default stories;
