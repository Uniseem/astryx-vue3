// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {renderToString} from 'vue/server-renderer';
import {expect, it, vi} from 'vitest';
import {h, type Component} from 'vue';
import {createReorderable, type ReorderHandleOptions} from '../../internal/reorder';
import ListInput from './ListInput.vue';
import type {ListInputProps} from './ListInput.types';

it.each<[string, ReorderHandleOptions | undefined]>([
  ['default', undefined],
  ['always', {revealBehavior: 'always'}],
  ['adaptive', {revealBehavior: 'adaptive'}],
  ['start', {placement: 'start'}],
])('preserves the remove column for fixed records with %s handles', (_, handle) => {
  const reorderable = createReorderable({handle, isReorderable: key => key !== 'host', onReorder: vi.fn()});
  const props: ListInputProps<{id: string}> = {
    reorderable, label: 'Guests', value: [{id: 'host'}, {id: 'ada'}], onChange: vi.fn(),
    getItemKey: guest => guest.id, createItem: () => ({id: 'new'}),
    columns: [{key: 'name', header: 'Name', renderInput: ({label}) => h('input', {'aria-label': label})}],
  };
  const wrapper = mount({render: () => h(ListInput<{id: string}>, {...props})});
  try {
    const fixed = wrapper.get('[data-astryx-item-key="host"]');
    const movable = wrapper.get('[data-astryx-item-key="ada"]');
    expect(fixed.find('[data-astryx-list-reorder]').exists()).toBe(false);
    expect(movable.findAll('[data-astryx-list-reorder]')).toHaveLength(1);
    expect(wrapper.findAll('.astryx-list-input__controls .astryx-list-input__remove')).toHaveLength(2);
    const hasEndHandle = handle?.placement !== 'start';
    expect(movable.find('.astryx-list-input__controls [data-astryx-list-reorder]').exists()).toBe(hasEndHandle);
    expect(wrapper.get('.astryx-list-input').classes().includes('astryx-list-input--end-handle')).toBe(hasEndHandle);
  } finally {
    wrapper.unmount();
  }
});

it('renders a bigint record key and removes the corresponding item', async () => {
  const item = {id: 9_007_199_254_740_993n, label: 'Example'};
  const onChange = vi.fn();
  const props: ListInputProps<typeof item> = {
    label: 'Records',
    value: [item],
    onChange,
    getItemKey: record => record.id,
    createItem: () => item,
    columns: [{key: 'name', header: 'Name', renderInput: ({label}) => h('input', {'aria-label': label})}],
  };
  const wrapper = mount(ListInput as Component, {props});
  try {
    const row = wrapper.get('[data-astryx-item-key="9007199254740993"]');
    await row.get('.astryx-list-input__remove').trigger('click');
    expect(onChange).toHaveBeenCalledWith([], {type: 'remove', item, index: 0});
  } finally {
    wrapper.unmount();
  }
});

it('separates Field and group styling and joins caller and generated label references', () => {
  const props: ListInputProps<{id: number}> = {
    label: 'Records', description: 'Edit one at a time', value: [], onChange: vi.fn(),
    getItemKey: row => row.id, createItem: () => ({id: 1}), columns: [],
    containerClassName: 'outer', containerXstyle: {opacity: 0.7}, containerStyle: {marginTop: '3px'},
    controlClassName: 'inner', controlXstyle: {opacity: 0.4}, controlStyle: {marginTop: '9px'},
  };
  const wrapper = mount(ListInput as Component, {props, attrs: {
    id: 'entries', 'aria-labelledby': 'extra-label', 'aria-describedby': 'hint',
  }});
  try {
    const container = wrapper.get('.outer');
    const group = container.get('.inner');
    expect(container.attributes('style')).toContain('opacity: 0.7');
    expect(container.attributes('style')).toContain('margin-top: 3px');
    expect(group.attributes('style')).toContain('opacity: 0.4');
    expect(group.attributes('style')).toContain('margin-top: 9px');
    expect(group.attributes('role')).toBe('group');
    expect(group.attributes('id')).toBe('entries');
    const [labelId, externalLabel] = group.attributes('aria-labelledby')!.split(' ');
    const [hint, descriptionId] = group.attributes('aria-describedby')!.split(' ');
    expect(externalLabel).toBe('extra-label');
    expect(hint).toBe('hint');
    expect(container.get('[id="' + labelId + '"]').text()).toContain('Records');
    expect(container.get('[id="' + descriptionId + '"]').text()).toContain('Edit one at a time');
  } finally {
    wrapper.unmount();
  }
});

it('waits for delayed additions and keeps focus where the user moved it', async () => {
  let id = 0;
  const props: ListInputProps<{id: number}> = {
    label: 'Rows', value: [], onChange: vi.fn(), getItemKey: row => row.id,
    createItem: () => ({id: ++id}),
    columns: [{key: 'name', header: 'Name', renderInput: ({item}) => h('input', {'data-field': item.id})}],
  };
  const wrapper = mount(ListInput as Component, {props, attachTo: document.body});
  const other = document.createElement('button');
  document.body.appendChild(other);
  try {
    const add = wrapper.get('.astryx-list-input__action button');
    (add.element as HTMLButtonElement).focus();
    await add.trigger('click');
    expect(document.activeElement).toBe(add.element);
    await wrapper.setProps({value: [{id: 3}]});
    expect(document.activeElement).toBe(add.element);
    await wrapper.setProps({value: [{id: 3}, {id: 1}]});
    expect(document.activeElement).toBe(wrapper.get('[data-field="1"]').element);
    await add.trigger('click');
    other.focus();
    await wrapper.setProps({value: [{id: 1}, {id: 2}, {id: 3}]});
    expect(document.activeElement).toBe(other);
  } finally {
    wrapper.unmount();
    other.remove();
  }
});

it('associates the server-rendered list with its label and preserves row keys', async () => {
  const html = await renderToString(h(ListInput<{id: string}>, {
    label: 'Guests', value: [{id: 'ada'}], onChange: vi.fn(),
    getItemKey: row => row.id, createItem: () => ({id: 'new'}),
    columns: [{key: 'name', header: 'Name', renderInput: ({item, label}) =>
      h('input', {value: item.id, 'aria-label': label})}],
  }));
  const host = document.createElement('div');
  host.innerHTML = html;
  const list = host.querySelector('ol[role="list"]')!;
  const label = list.getAttribute('aria-labelledby');
  expect(label).toBeTruthy();
  expect(host.querySelector('[id="' + label + '"]')?.textContent).toContain('Guests');
  expect(list.querySelector('[data-astryx-item-key="ada"] input')?.getAttribute('value')).toBe('ada');
});
