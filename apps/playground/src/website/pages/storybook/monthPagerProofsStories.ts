// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, defineComponent, h, ref} from 'vue';
import MonthScroller from '../../../../../../packages/core/src/components/DateInput/MonthScroller.vue';
import {createMonthModel, fromMonthIndex, monthLabels, toMonthIndex} from '../../../../../../packages/core/src/components/DateInput/DateInput.monthModel';
import {useLocale} from '../../../../../../packages/core/src/i18n/useLocale';
import type {Fixture} from './storyCatalog';

const FIRST = toMonthIndex(2026, 1);
const LAST = toMonthIndex(2026, 12);
const MARCH = toMonthIndex(2026, 3);
const TODAY = {year: 2026, month: 3, day: 15};
const GREGORY = createMonthModel('gregory');

const READOUT_STYLE = {color: 'inherit', backgroundColor: 'transparent'} as const;

const PagerView = defineComponent({
  name: 'MonthPagerProofsView',
  setup() {
    const shown = ref(MARCH);
    const locale = useLocale();
    const labels = computed(() => monthLabels(GREGORY, locale.value));
    return () => {
      const {year, month} = fromMonthIndex(shown.value);
      return h('div', {style: {display: 'grid', gap: '16px', inlineSize: '360px'}}, [
        h('input', {
          'aria-label': 'Shown month',
          readonly: true,
          style: READOUT_STYLE,
          value: `${year}-${String(month).padStart(2, '0')}`,
        }),
        h(MonthScroller, {
          monthModel: GREGORY,
          labels: labels.value,
          minMonthIndex: FIRST,
          maxMonthIndex: LAST,
          initialMonthIndex: MARCH,
          onVisibleMonthChange: (index: number) => { shown.value = index; },
          selectedDate: null,
          today: TODAY,
          isDateDisabled: () => false,
          weekStartsOn: 0,
          onSelect: () => {},
        }),
      ]);
    };
  },
});

const stories: readonly Fixture[] = [
  {name: 'Pager', layout: 'centered', view: () => h(PagerView)},
];

export default stories;
