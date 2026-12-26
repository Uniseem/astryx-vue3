import {describe, expect, it} from 'vitest';
import {renderToString} from '@vue/server-renderer';
import {createSSRApp, h, ref, defineComponent} from 'vue';
import {mount} from '@vue/test-utils';
import {ChatReasoning} from './ChatReasoning/index';
import {TabBarMoreList} from './TabBarMoreList/index';
import {TabBarItem} from './TabBar/items';

const mkTabs = () => ['a', 'b', 'c', 'd', 'e', 'f'].map(v => h(TabBarItem, {value: v, label: `Tab ${v}`, icon: '●'}));

describe('lab slot checker smoke', () => {
  it('ChatReasoning SSR renders with slot content', async () => {
    const Host = defineComponent({
      setup: () => () => h(ChatReasoning, {label: 'Thinking'}, {default: () => 'reasoning content'}),
    });
    const html = await renderToString(createSSRApp(Host));
    expect(html).toContain('astryx-chat-reasoning');
  });
  it('TabBarMoreList SSR renders overflow items (6+ tabs)', async () => {
    const Host = defineComponent({
      setup: () => () => h(TabBarMoreList, {value: 'a', onChange: () => {}}, {default: () => mkTabs()}),
    });
    const html = await renderToString(createSSRApp(Host));
    expect(html).toContain('Tab e');
    expect(html).toContain('Tab f');
  });
  it('ChatReasoning slot change updates preview computed', async () => {
    const text = ref('first');
    const Host = defineComponent({
      setup() {
        return () => h(ChatReasoning, {label: 'T'}, {default: () => text.value});
      },
    });
    const wrapper = mount(Host);
    expect(wrapper.text()).toContain('first');
    text.value = 'second';
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('second');
  });
  it('TabBarMoreList conditional default slot toggles rows', async () => {
    const show = ref(true);
    const Host = defineComponent({
      setup() {
        return () => h(TabBarMoreList, {value: 'a', onChange: () => {}}, show.value ? {default: () => mkTabs()} : {});
      },
    });
    const wrapper = mount(Host);
    expect(wrapper.text()).toContain('Tab e');
    show.value = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).not.toContain('Tab e');
    show.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('Tab e');
  });
});
