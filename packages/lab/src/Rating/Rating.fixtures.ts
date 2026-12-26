export const fixtures = [
  {name: 'default', props: {label: 'Rating', value: null}},
  {name: 'small', props: {label: 'Rating', value: 2, max: 3, size: 'sm', isClearable: true}},
  {name: 'large', props: {label: 'Rating', value: 4.3, size: 'lg', isReadOnly: true}},
  {name: 'disabled', props: {label: 'Rating', value: 2, isDisabled: true}},
] as const;
