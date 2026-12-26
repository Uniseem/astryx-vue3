// Copyright (c) Meta Platforms, Inc. and affiliates.
// ButtonGroup uses the same roving keyboard model as Toolbar and TabList.
import type {Ref} from 'vue';
import {oneTabStopAmong, useInternalListFocus} from '../../composables/useListFocus';

export const MEMBER_SELECTOR = 'button, a[href], [tabindex]';
const BOUNDARY_SELECTOR = '[role="group"], [popover]';

export function useGroupFocus(
  groupEl: Ref<HTMLDivElement | null>,
  orientation: () => 'horizontal' | 'vertical',
) {
  const {listRef, handleKeyDown, handleFocus} = useInternalListFocus<HTMLDivElement>({
    itemSelector: MEMBER_SELECTOR,
    boundarySelector: BOUNDARY_SELECTOR,
    get orientation() { return orientation(); },
    hasRovingTabIndex: true,
    tabStopOrder: oneTabStopAmong(MEMBER_SELECTOR, BOUNDARY_SELECTOR),
  });
  const setGroupEl = (element: HTMLDivElement | null) => {
    listRef.value = groupEl.value = element;
  };
  return {setGroupEl, handleKeyDown, handleFocus};
}
