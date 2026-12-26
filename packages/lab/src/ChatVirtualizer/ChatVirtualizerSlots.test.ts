// Regression: renderItem must render rows when no slots are provided
// (slot forwarding must not shadow the renderItem prop).
import {describe, expect, it} from 'vitest';
import {defineComponent, h} from 'vue';
import {mount} from '@vue/test-utils';
import ChatVirtualizer from './ChatVirtualizer.vue';

type Row = {id: number; text: string};
const rows: Row[] = Array.from({length: 5}, (_, id) => ({id, text: `row-${id}`}));

describe('ChatVirtualizer slot forwarding', () => {
  it('renderItem renders row content when no slots given', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(ChatVirtualizer<Row>, {
            data: rows,
            getRowKey: (r: Row) => String(r.id),
            renderItem: ({item}: {item: Row}) => h('span', {class: 'probe-row'}, item.text),
            estimatedItemSize: 48,
          });
      },
    });
    mount(Host, {attachTo: document.body});
    await new Promise((resolve) => setTimeout(resolve, 50));
    const rendered = document.querySelectorAll('.probe-row');
    expect(rendered.length).toBeGreaterThan(0);
    expect([...rendered].map((el) => el.textContent)).toContain('row-0');
  });

  it('item slot wins over renderItem when provided', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            ChatVirtualizer<Row>,
            {
              data: rows,
              getRowKey: (r: Row) => String(r.id),
              renderItem: ({item}: {item: Row}) => h('span', {class: 'prop-row'}, item.text),
              estimatedItemSize: 48,
            },
            {item: ({item}: {item: Row}) => h('span', {class: 'slot-row'}, `s-${item.text}`)},
          );
      },
    });
    mount(Host, {attachTo: document.body});
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.querySelectorAll('.slot-row').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.prop-row').length).toBe(0);
  });
});
