// 回归：emptyState 缺省时必须渲染默认空态（Boolean cast 陷阱——VNodeChild 含
// boolean，无 default 的缺省值会被 cast 成 false，遮蔽默认空态与显式 false 的区别）。
import {afterEach, describe, expect, it} from 'vitest';
import {h} from 'vue';
import {mount} from '@vue/test-utils';
import Comments from './Comments.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Comments empty state', () => {
  it('缺省 emptyState 渲染默认空态文案', () => {
    const wrapper = mount(Comments, {
      props: {comments: [], layout: 'embedded', onSubmit: () => {}},
      attachTo: document.body,
    });
    const text = wrapper.text();
    expect(text).toContain('No comments yet');
    expect(text).toContain('Start the discussion');
  });

  it('显式 emptyState=false 不渲染空态', () => {
    const wrapper = mount(Comments, {
      props: {comments: [], layout: 'embedded', emptyState: false},
      attachTo: document.body,
    });
    expect(wrapper.text()).not.toContain('No comments yet');
  });

  it('pane 布局缺省 emptyState 渲染默认空态文案', () => {
    const wrapper = mount(Comments, {
      props: {comments: [], layout: 'pane', onSubmit: () => {}},
      attachTo: document.body,
    });
    expect(wrapper.text()).toContain('No comments yet');
  });
});
