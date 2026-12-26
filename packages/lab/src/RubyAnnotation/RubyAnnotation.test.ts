import {h} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from 'vue/server-renderer';
import {expect, it} from 'vitest';
import {RubyAnnotation, segmentsToText} from './index';
import {fixtures} from './RubyAnnotation.fixtures';

it('renders readings, ruby fallbacks, and plain segments in source order', async () => {
  const html = await renderToString(h(RubyAnnotation, fixtures[0].props));
  expect(html).toContain('astryx-ruby-annotation');
  expect(html).toContain('<ruby>今日<rp>(</rp><rt');
  expect(html).toContain('きょう</rt><rp>)</rp></ruby>');
  expect(html).toContain('<span>は</span>');
});
it('updates languages and annotation size and can return to plain text', async () => {
  const wrapper = mount(RubyAnnotation, {props: fixtures[1].props});
  expect(wrapper.get('rt').attributes('lang')).toBe('ja');
  expect(wrapper.get('rt').attributes('style')).toContain('0.4em');
  await wrapper.setProps({hasReadings: false});
  expect(wrapper.find('ruby').exists()).toBe(false);
  expect(wrapper.text()).toBe(segmentsToText(fixtures[0].props.segments));
  wrapper.unmount();
});
