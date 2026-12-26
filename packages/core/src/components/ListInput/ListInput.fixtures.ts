// The empty branch is JSON-serializable. The test suite supplies callable record renderers.
const empty = {label: 'Guests', value: [], columns: []};
export const fixtures = [
  {name: 'empty', props: empty},
  {name: 'hidden', props: {...empty, isLabelHidden: true, itemName: 'guest'}},
  {name: 'disabled', props: {...empty, isDisabled: true, description: 'Invite guests'}},
  {name: 'loading', props: {...empty, isLoading: true}},
  {name: 'full', props: {...empty, maxItems: 0}},
] as const;
