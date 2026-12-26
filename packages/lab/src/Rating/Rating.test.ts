import {h, nextTick} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from 'vue/server-renderer';
import {expect, it} from 'vitest';
import {Rating} from './index';
import {fixtures} from './Rating.fixtures';

it.each(fixtures)('renders $name with a single accessible name', async ({props}) => {
  const html = await renderToString(h(Rating, props));
  expect(html).toContain('astryx-rating');
  const editable = !('isReadOnly' in props || 'isDisabled' in props);
  expect(html.includes('astryx-touch-hit-area__inline-group-spacing1')).toBe(editable);
  expect(html.includes('astryx-touch-hit-area__member')).toBe(editable);
  expect(html).toContain('data-size="' + ('size' in props ? props.size : 'md') + '"');
  if ('isReadOnly' in props) {
    expect(html).toContain('role="img"');
    expect(html).toContain('Rating: 4.3 of 5 stars');
    expect(html.match(/<path/g)).toHaveLength(6);
    expect(html).not.toContain('button');
  } else {
    expect(html).toContain('role="radiogroup"');
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
  }
});
it('keeps the focused tab stop until blur and only clears on a repeated click', async () => {
  const wrapper = mount(Rating, {attachTo: document.body, props: fixtures[1].props});
  try {
    const stars = wrapper.findAll('button');
    stars[1]!.element.focus();
    await stars[1]!.trigger('keydown', {key: 'ArrowRight'});
    await nextTick();
    expect(stars[2]!.attributes('tabindex')).toEqual('0');
    expect(wrapper.emitted('change')).toEqual([[3]]);
    await stars[2]!.trigger('keydown', {key: 'ArrowRight'});
    await stars[1]!.trigger('click');
    expect(wrapper.emitted('update:value')).toEqual([[3], [null]]);
    await wrapper.setProps({isDisabled: true});
    await stars[0]!.trigger('click');
    expect(wrapper.emitted('change')).toEqual([[3], [null]]);
  } finally { wrapper.unmount(); }
});
it('clamps invalid and out-of-bounds values and calls the custom label with normalized max', async () => {
  const wrapper = mount(Rating, {props: {label: 'Stars', value: Infinity, max: -1, getStarLabel: (n, max) => n + '/' + max}});
  expect(wrapper.get('button').attributes('aria-label')).toBe('1/1');
  expect(wrapper.get('button').attributes('aria-checked')).toBe('false');
  await wrapper.setProps({value: 6});
  expect(wrapper.get('button').attributes('aria-checked')).toBe('true');
  wrapper.unmount();
});
