// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {VStack} from '@syntrofic/core/Layout';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {useTablePrefetch, type TablePrefetchTrigger} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

interface Order extends Record<string, unknown> {
  id: string;
  customer: string;
  total: string;
}

interface OrderDetail {
  id: string;
  items: number;
}

const orders: Order[] = [
  {id: '1042', customer: 'Ana Costa', total: '£120.00'},
  {id: '1043', customer: 'Bruno Silva', total: '£64.50'},
  {id: '1044', customer: 'Chen Wei', total: '£310.25'},
  {id: '1045', customer: 'Dana Levi', total: '£42.00'},
];

function fetchOrder(id: string): Promise<OrderDetail> {
  return new Promise(resolve => {
    setTimeout(() => resolve({id, items: (Number(id) % 4) + 1}), 400);
  });
}

const cache = new Map<string, Promise<OrderDetail>>();
function warm(id: string): Promise<OrderDetail> {
  let detail = cache.get(id);
  if (detail == null) {
    detail = fetchOrder(id).catch(error => {
      cache.delete(id);
      throw error;
    });
    cache.set(id, detail);
  }
  return detail;
}

function describe(id: string, trigger: TablePrefetchTrigger): string {
  return `#${id} (${trigger})`;
}

const TablePrefetchShowcase = defineComponent({
  name: 'TablePrefetchShowcase',
  setup() {
    const warmed = ref<string[]>([]);
    const opened = ref<string | null>(null);
    const prefetch = useTablePrefetch<Order>({
      onPrefetch: ({item, trigger}) => {
        warmed.value = [...warmed.value, describe(item.id, trigger)];
        return warm(item.id);
      },
    });
    const open = (id: string) => {
      opened.value = `Order #${id}: loading…`;
      void warm(id).then(detail => {
        opened.value = `Order #${detail.id}: ${detail.items} items`;
      });
    };
    const columns: TableColumn<Order>[] = [
      {
        key: 'id',
        header: 'Order',
        renderCell: order => h(Button, {
          label: `Open order #${order.id}`,
          variant: 'ghost',
          size: 'sm',
          onClick: () => open(order.id),
        }, {default: () => `#${order.id}`}),
      },
      {key: 'customer', header: 'Customer'},
      {key: 'total', header: 'Total', align: 'end'},
    ];
    return () => h(VStack, {gap: 3, width: '100%'}, {default: () => [
      h(Table, {data: orders, columns, idKey: 'id', plugins: {prefetch}}),
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () =>
        opened.value ?? 'Point at, focus or press an order to warm it.'}),
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () =>
        `Warmed: ${warmed.value.length === 0 ? 'none yet' : warmed.value.join(', ')}`}),
    ]});
  },
});

const stories: readonly Fixture[] = [
  {name: 'WarmOrderDetails', layout: 'centered', view: () => h('div', {
    style: {width: 'min(720px, calc(100vw - 32px))'},
  }, [h(TablePrefetchShowcase)])},
];

export default stories;
