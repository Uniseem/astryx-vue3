// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {describe, expect, it} from 'vitest';
import {h} from 'vue';
import Stat from './Stat.vue';

describe('Stat boolean-cast 回归（media）', () => {
  it('media 未传：不渲染 .astryx-stat__media 容器（官方 media != null 语义）', () => {
    const wrapper = mount(Stat, {props: {label: 'Active users', value: '18,204'}});
    try {
      expect(wrapper.find('.astryx-stat__media').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('media 传入节点：渲染容器与内容', () => {
    const wrapper = mount(Stat, {
      props: {label: 'L', value: '1', media: h('svg', {class: 'spark'})},
    });
    try {
      expect(wrapper.find('.astryx-stat__media svg.spark').exists()).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });
});
