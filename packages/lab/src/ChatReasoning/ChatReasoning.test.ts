// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {describe, expect, it} from 'vitest';
import ChatReasoning from './ChatReasoning.vue';

describe('ChatReasoning boolean-cast 回归', () => {
  it('非受控（不传 isExpanded）：点击 header 展开内容', async () => {
    const wrapper = mount(ChatReasoning, {
      props: {children: 'thinking hard'},
    });
    try {
      const header = wrapper.get('.astryx-chat-reasoning__header');
      expect(header.attributes('aria-expanded')).toBe('false');
      await header.trigger('click');
      expect(header.attributes('aria-expanded')).toBe('true');
      await header.trigger('click');
      expect(header.attributes('aria-expanded')).toBe('false');
    } finally {
      wrapper.unmount();
    }
  });

  it('受控 isExpanded=false：点击不展开，只发事件', async () => {
    const wrapper = mount(ChatReasoning, {
      props: {children: 'x', isExpanded: false},
    });
    try {
      const header = wrapper.get('.astryx-chat-reasoning__header');
      await header.trigger('click');
      expect(header.attributes('aria-expanded')).toBe('false');
      expect(wrapper.emitted('update:isExpanded')).toEqual([[true]]);
    } finally {
      wrapper.unmount();
    }
  });

  it('defaultIsExpanded：非受控初始展开', () => {
    const wrapper = mount(ChatReasoning, {
      props: {children: 'x', defaultIsExpanded: true},
    });
    try {
      expect(wrapper.get('.astryx-chat-reasoning__header').attributes('aria-expanded')).toBe('true');
    } finally {
      wrapper.unmount();
    }
  });
});
