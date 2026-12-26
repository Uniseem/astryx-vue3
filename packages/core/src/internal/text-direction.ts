import type {VNodeChild} from 'vue';
import {cutTextDirection as directionOf} from '../utils/textDirection';

export function cutTextDirection(content: VNodeChild): {dir?: 'ltr' | 'rtl'} {
  const dir = directionOf(content);
  return dir === undefined ? {} : {dir};
}
