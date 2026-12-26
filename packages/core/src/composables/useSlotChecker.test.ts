// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {computed, defineComponent, h, ref} from 'vue';
import {mount} from '@vue/test-utils';
import {useSlotChecker} from './useSlotChecker';

describe('useSlotChecker', () => {
  it('presence computed tracks conditional slot toggles', async () => {
    const Child = defineComponent({
      setup() {
        const checker = useSlotChecker();
        const hasHeader = computed(() => checker.has('header'));
        return () =>
          h('div', [
            h('span', {class: 'gated'}, hasHeader.value ? 'HAS' : 'NONE'),
            checker.get('header')?.(),
          ]);
      },
    });
    const cond = ref(true);
    const Parent = defineComponent({
      setup() {
        return () =>
          h(Child, null, {
            ...(cond.value ? {header: () => h('b', 'HDR')} : {}),
            default: () => h('i', 'body'),
          });
      },
    });
    const wrapper = mount(Parent);
    expect(wrapper.find('.gated').text()).toBe('HAS');
    cond.value = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.gated').text()).toBe('NONE');
    cond.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.gated').text()).toBe('HAS');
  });

  it('reports absence correctly from the start', () => {
    const Child = defineComponent({
      setup() {
        const checker = useSlotChecker();
        const hasFooter = computed(() => checker.has('footer'));
        return () => h('span', {class: 'gated'}, hasFooter.value ? 'HAS' : 'NONE');
      },
    });
    const wrapper = mount(Child, {slots: {default: () => h('i', 'body')}});
    expect(wrapper.find('.gated').text()).toBe('NONE');
  });
});
