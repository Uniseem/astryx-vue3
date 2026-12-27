// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Table, useTableRowExpansion, type TableColumn} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {useTableRowExpansionDataSource} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

interface Order extends Record<string, unknown> {
  id: string;
  customer: string;
  status: string;
}

interface OrderDetail {
  items: string[];
  address: string;
}

const orders: Order[] = [
  {id: 'ord-1001', customer: 'Ada Park', status: 'Shipped'},
  {id: 'ord-1002', customer: 'Ben Ortiz', status: 'Processing'},
  {id: 'ord-1003', customer: 'Chloe Wu', status: 'Delivered'},
  {id: 'ord-1004', customer: 'Dev Rao', status: 'Shipped'},
  {id: 'ord-1005', customer: 'Ella Novak', status: 'Processing'},
];

const FAILING_ORDER = 'ord-1004';

const columns: TableColumn<Order>[] = [
  {key: 'id', header: 'Order'},
  {key: 'customer', header: 'Customer'},
  {key: 'status', header: 'Status'},
];

const getOrderKey = (order: Order) => order.id;
const getOrderLabel = (order: Order) => order.customer;
const renderDetail = (detail: OrderDetail) =>
  h(VStack, {gap: 1, padding: 3}, {default: () => [
    h(Text, null, {default: () => detail.items.join(', ')}),
    h(Text, {type: 'supporting'}, {default: () => `Ship to ${detail.address}`}),
  ]});

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, {once: true});
  });
}

const RowExpansionDataStory = defineComponent({
  name: 'RowExpansionDataStory',
  setup() {
    const expandedKeys = ref<Set<string>>(new Set());
    const requests = ref(0);
    const failedRef = new Set<string>();
    const loadContent = async (order: Order, {signal}: {signal: AbortSignal}) => {
      requests.value += 1;
      await wait(700, signal);
      if (order.id === FAILING_ORDER && !failedRef.has(order.id)) {
        failedRef.add(order.id);
        throw new Error('The request failed');
      }
      return {
        items: [`${order.customer}'s first item`, 'Gift wrap'],
        address: `${order.id.slice(4)} Market Street`,
      };
    };
    const details = useTableRowExpansionDataSource<Order, OrderDetail>({
      getRowKey: getOrderKey,
      loadContent,
      renderContent: renderDetail,
      loadingLabel: 'Loading order details',
      errorLabel: 'Order details did not load',
      retryLabel: 'Try again',
    });
    const expansion = useTableRowExpansion<Order>({
      get expandedKeys() { return expandedKeys.value; },
      onToggle: key => {
        const next = new Set(expandedKeys.value);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        expandedKeys.value = next;
      },
      getRowKey: getOrderKey,
      getRowLabel: getOrderLabel,
      renderExpanded: details.renderExpanded,
    });
    return () => h(VStack, {gap: 3, width: 560}, {default: () => [
      h(Table, {data: orders, columns, idKey: 'id', plugins: {expansion}}),
      h(Text, {type: 'supporting'}, {default: () => `Requests so far: ${requests.value}`}),
    ]});
  },
});

const stories: readonly Fixture[] = [
  {name: 'Default', view: () => h(RowExpansionDataStory)},
];

export default stories;
