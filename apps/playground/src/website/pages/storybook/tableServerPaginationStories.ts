// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {useTableServerPagination, type TableServerPageRequest} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

interface Order extends Record<string, unknown> {
  id: string;
  customer: string;
  total: string;
}

const orders: Order[] = Array.from({length: 95}, (_, index) => ({
  id: `order-${1001 + index}`,
  customer: `Customer ${String(index + 1).padStart(2, '0')}`,
  total: `$${((index * 37) % 500) + 20}.00`,
}));

const columns: TableColumn<Order>[] = [
  {key: 'id', header: 'Order'},
  {key: 'customer', header: 'Customer'},
  {key: 'total', header: 'Total'},
];

const PAGE_SIZE_OPTIONS = [
  {value: '10', label: '10 rows'},
  {value: '20', label: '20 rows'},
  {value: '50', label: '50 rows'},
];

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, {once: true});
  });
}

const ServerPaginationStory = defineComponent({
  name: 'ServerPaginationStory',
  setup() {
    const pageSize = ref(10);
    const failNext = ref(false);
    let failNextCurrent = false;
    const changeFailNext = (value: boolean) => {
      failNextCurrent = value;
      failNext.value = value;
    };
    const loadPage = async ({page, pageSize: size, signal}: TableServerPageRequest) => {
      await wait(600, signal);
      if (failNextCurrent) {
        changeFailNext(false);
        throw new Error('The request failed');
      }
      const start = (page - 1) * size;
      return {
        rows: orders.slice(start, start + size),
        totalItems: orders.length,
      };
    };
    const result = useTableServerPagination<Order>({
      loadPage,
      get pageSize() { return pageSize.value; },
      formatLoadingLabel: page => `Loading page ${page}`,
    });
    return () => h(VStack, {gap: 3, width: 560}, {default: () => [
      h(HStack, {gap: 4, vAlign: 'end'}, {default: () => [
        h(Selector, {
          label: 'Page size',
          options: PAGE_SIZE_OPTIONS,
          value: String(pageSize.value),
          onChange: (value: unknown) => { if (value != null) pageSize.value = Number(value); },
        }),
        h(Switch, {
          label: 'Fail the next request',
          value: failNext.value,
          onChange: changeFailNext,
        }),
      ]}),
      result.error != null ? h(Banner, {
        role: 'alert',
        status: 'error',
        title: 'The page did not load',
        endContent: h(Button, {label: 'Try again', size: 'sm', onClick: () => result.retry()}),
      }) : null,
      h(Table, {data: result.data, columns, idKey: 'id', plugins: {pagination: result.plugin}}),
      h(Text, {type: 'supporting'}, {default: () =>
        `Page ${result.page}, ${result.totalItems} orders in all${result.isLoading ? ', loading' : ''}`}),
    ]});
  },
});

const stories: readonly Fixture[] = [
  {name: 'Default', view: () => h(ServerPaginationStory)},
];

export default stories;
