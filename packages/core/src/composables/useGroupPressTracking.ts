import {toValue, type MaybeRefOrGetter} from 'vue';
import {isPressGroupItem} from '../utils/pressGroupItem';
import {DISABLED_SELECTOR, measureActions} from './actionGroupTracker';
import {targetUnderFinger} from './useTouchHitArea';
import {measureNeighbours, resolveNearestAction, useActionGroupTracking} from './useActionGroupTracking';
import type {GestureTouch} from './gestures/types';

const MEMBER_ELEMENTS = 'button, a[href]';
const isTracked = (member: Element) => isPressGroupItem(member) && !member.matches(DISABLED_SELECTOR);

function trackedTargets(group: HTMLElement) {
  return measureActions([group], MEMBER_ELEMENTS, isTracked)
    .filter(rect => rect.right > rect.left && rect.bottom > rect.top);
}

function takesPress(group: HTMLElement | null, touch: GestureTouch): boolean {
  const target = touch.target as Element | null;
  if (!group || target?.nodeType !== 1) return false;
  const box = group.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) return false;
  if (target !== group) {
    const member = target.closest(MEMBER_ELEMENTS);
    if (!member || !group.contains(member) || !isTracked(member)) return false;
    const other = targetUnderFinger(member, touch.startX, touch.startY);
    return other == null || (other !== false && group.contains(other));
  }
  return touch.pointerType !== 'mouse' && resolveNearestAction(touch.startX, touch.startY, trackedTargets(group),
    measureNeighbours(group, {itemSelector: MEMBER_ELEMENTS, isItem: isTracked})) !== null;
}

export const GROUP_PRESS_POINTERS = ['touch', 'pen'] as const;

export function useGroupPressTracking(
  root: MaybeRefOrGetter<HTMLElement | null>,
  isEnabled: MaybeRefOrGetter<boolean>,
): void {
  useActionGroupTracking(root, () => ({
    itemSelector: MEMBER_ELEMENTS,
    isItem: member => {
      if (!isTracked(member)) return false;
      const box = member.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    },
    pointerTypes: GROUP_PRESS_POINTERS,
    highlightOnsetMs: 0,
    highlightExpansion: 0,
    resolveTarget: resolveNearestAction,
    shouldTrack: touch => takesPress(toValue(root), touch),
    isEnabled: toValue(isEnabled),
  }));
}
