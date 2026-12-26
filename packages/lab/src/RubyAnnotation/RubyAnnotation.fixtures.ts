const segments = [{text: '今日', reading: 'きょう'}, {text: 'は'}, {text: '。', reading: null}];
export const fixtures = [
  {name: 'default', props: {segments}},
  {name: 'language', props: {segments, lang: 'ja', annotationLang: 'ja', annotationRatio: 0.4}},
  {name: 'plain', props: {segments, hasReadings: false}},
] as const;
