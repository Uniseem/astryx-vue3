// Copyright (c) Meta Platforms, Inc. and affiliates.

import {coreSamples} from './samples-core.mjs';

// Vue adaptations of the Astryx swizzle-proof samples.
// The proof serializes each function. Keep its dependencies in its parameters.
const mediaPart = (C, copied, pkg, h) =>
  h(copied.MediaPlayer ?? pkg.MediaPlayer, {label: 'Clip'}, {default: () => [
    h(copied.MediaPlayerElement ?? pkg.MediaPlayerElement, {kind: 'video', src: '/clip.mp4'}),
    h(C),
  ]});

export const labSamples = {
  lab__WeightedSVGIcon: (C, copied, pkg, h) => h(C, {
    icon: {name: 'swizzle-proof-dot', layers: [{
      from: 300, to: 700, paths: [{d: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z'}],
    }]},
    'aria-label': 'Dot',
  }),
  lab__ChatVirtualizer: (C, copied, pkg, h) =>
    h('div', {style: {height: '320px', display: 'flex', flexDirection: 'column'}}, [
      h(C, {
        data: [
          {id: 'a', text: 'First message'}, {id: 'b', text: 'Second message'}, {id: 'c', text: 'Third message'},
        ],
        getRowKey: item => item.id,
      }, {default: ({item}) => h('p', item.text)}),
    ]),
  lab__ChatReactionBar: (C, copied, pkg, h) => h(C, {
    reactions: [
      {emoji: '👍', count: 2, label: 'Thumbs up'},
      {emoji: '🎉', count: 1, isSelected: true, label: 'Party'},
    ],
    onReactionClick: () => {}, onAddReaction: () => {},
  }),
  lab__Tour: (C, copied, pkg, h, ref) => h({
    setup() {
      const first = ref(null);
      const second = ref(null);
      const Step = copied.TourStep ?? pkg.TourStep;
      return () => h('div', [
        h('button', {type: 'button', ref: first}, 'Target A'),
        h('button', {type: 'button', ref: second}, 'Target B'),
        h(C, {isActive: true, onDismiss: () => {}}, {default: () => [
          h(Step, {targetRef: first, heading: 'First'}, {default: () => 'First body'}),
          h(Step, {targetRef: second, heading: 'Second'}, {default: () => 'Second body'}),
        ]}),
      ]);
    },
  }),
  lab__TourStep: (C, copied, pkg, h, ref) => h({
    setup() {
      const first = ref(null);
      const second = ref(null);
      return () => h('div', [
        h('button', {type: 'button', ref: first}, 'Target A'),
        h('button', {type: 'button', ref: second}, 'Target B'),
        h(copied.Tour ?? pkg.Tour, {isActive: true, onDismiss: () => {}}, {default: () => [
          h(C, {targetRef: first, heading: 'First'}, {default: () => 'First body'}),
          h(C, {targetRef: second, heading: 'Second'}, {default: () => 'Second body'}),
        ]}),
      ]);
    },
  }),
  lab__CodeEditor: (C, copied, pkg, h) =>
    h(C, {value: 'const answer = 42;', onChange: () => {}, language: 'typescript', label: 'Edit snippet'}),
  lab__CommentComposer: (C, copied, pkg, h) => h(C, {value: '', onChange: () => {}, onSubmit: () => {}}),
  lab__CommentPin: (C, copied, pkg, h) => h(C, {
    label: 'Open annotation from Ada',
    participants: [{id: 'ada', name: 'Ada Lovelace'}],
    onClick: () => {},
  }),
  lab__CommentThread: (C, copied, pkg, h) => h('div', {style: {width: '320px'}}, [
    h(C, {
      comment: {id: 'margin', author: {id: 'maya', name: 'Maya Chen'},
        body: 'Should this say three days?', createdAt: '2026-09-30T19:00:00Z'},
      currentUser: {id: 'avery', name: 'Avery Kim'},
      onSubmit: () => {},
    }),
  ]),
  lab__Comments: (C, copied, pkg, h) => h(C, {
    layout: 'embedded',
    comments: [{
      id: 'margin', author: {id: 'maya', name: 'Maya Chen'},
      body: 'Should this say three days?', createdAt: '2026-09-30T19:00:00Z',
    }],
    currentUser: {id: 'avery', name: 'Avery Kim'},
    onSubmit: () => {},
  }),
  lab__IconNext: (C, copied, _pkg, h) => h(C, {
    icon: copied.topoiconStarterGlyphs.heart, variant: 'filled', size: 'lg', weight: 600, label: 'Favorite',
  }),
  lab__ListInput: coreSamples.core__ListInput,
  lab__Rating: (C, _copied, _pkg, h, ref) => h({
    setup() {
      const score = ref(3);
      return () => h(C, {label: 'Rating', value: score.value, isClearable: true,
        onChange: value => { score.value = value; }});
    },
  }),
  lab__RubyAnnotation: (C, _copied, _pkg, h) => h(C, {
    lang: 'ja', annotationLang: 'ja', segments: [{text: '今日', reading: 'きょう'}, {text: 'は'}],
  }),
  lab__LogStream: (C, copied, pkg, h) => h(C, {entries: [
    {id: 'a', timestamp: '14:02:11.482', level: 'info', source: 'api-gateway', message: 'request accepted'},
    {id: 'b', timestamp: '14:02:12.001', level: 'warn', source: 'api-gateway', message: 'retrying upstream call'},
  ]}),
  lab__Schedule: (C, copied, pkg, h) => {
    const createMonthlyView = copied.createScheduleMonthlyView ?? pkg.createScheduleMonthlyView;
    const date = Date.UTC(2026, 9, 30);
    return h(C, {view: createMonthlyView(), events: [], date, focusDate: date, timezoneID: 'UTC'});
  },
  lab__TransferList: (C, copied, pkg, h) => h(C, {
    label: 'Columns',
    options: [{value: 'name', label: 'Name'}, {value: 'status', label: 'Status'}, {value: 'owner', label: 'Owner'}],
    value: ['name'],
    onChange: () => {},
  }),
  lab__NavigationStack: (C, copied, pkg, h) => {
    const Screen = copied.NavigationScreen ?? pkg.NavigationScreen;
    return h(C, {
      label: 'Settings',
      root: h(Screen, {title: 'Settings'}, {default: () => h('button', {type: 'button'}, 'General')}),
      path: [],
      onPathChange: () => {},
      getKey: entry => entry,
      renderScreen: entry => h(Screen, {title: entry}, {default: () => entry}),
    });
  },
  lab__NavigationScreen: (C, copied, pkg, h) => h(copied.NavigationStack ?? pkg.NavigationStack, {
    label: 'Settings',
    root: h(C, {title: 'Settings'}, {default: () => h('button', {type: 'button'}, 'General')}),
    path: [],
    onPathChange: () => {},
    getKey: entry => entry,
    renderScreen: entry => h(C, {title: entry}, {default: () => entry}),
  }),
  lab__PageControl: (C, copied, pkg, h) =>
    h(C, {totalPages: 3, page: 0, onChange: () => {}, label: 'Pages'}),
  lab__TabBarItem: (C, copied, pkg, h) => {
    const dotIcon = () => h('svg', {viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true}, [
      h('circle', {cx: 8, cy: 8, r: 6}),
    ]);
    return h(copied.TabBar ?? pkg.TabBar, {value: 'home', label: 'Sections', onChange: () => {}}, {default: () => [
      h(C, {value: 'home', label: 'Home', icon: dotIcon()}),
      h(C, {value: 'search', label: 'Search', icon: dotIcon()}),
    ]});
  },
  lab__SVGIcon: (C, copied, pkg, h) =>
    h(C, {icon: copied.bellIcon ?? pkg.bellIcon, 'aria-label': 'Notifications'}),
  lab__MediaPlayer: (C, copied, pkg, h) => h(C, {label: 'Clip'}, {default: () => [
    h(copied.MediaPlayerElement ?? pkg.MediaPlayerElement, {kind: 'video', src: '/clip.mp4'}),
    h(copied.MediaPlayButton ?? pkg.MediaPlayButton),
  ]}),
  lab__VideoPlayer: (C, _copied, _pkg, h) => h(C, {label: 'Clip', src: '/clip.mp4'}),
  lab__AudioPlayer: (C, _copied, _pkg, h) => h(C, {title: 'Clip', src: '/clip.mp4'}),
  lab__MediaPlayerElement: (C, copied, pkg, h) =>
    h(copied.MediaPlayer ?? pkg.MediaPlayer, {label: 'Clip'}, {
      default: () => h(C, {kind: 'video', src: '/clip.mp4'}),
    }),
  lab__MediaPlayButton: mediaPart,
  lab__MediaSeekButton: (C, copied, pkg, h) =>
    h(copied.MediaPlayer ?? pkg.MediaPlayer, {label: 'Clip'}, {default: () => [
      h(copied.MediaPlayerElement ?? pkg.MediaPlayerElement, {kind: 'video', src: '/clip.mp4'}),
      h(C, {offset: 10}),
    ]}),
  lab__MediaVolume: mediaPart,
  lab__MediaTimeSlider: mediaPart,
  lab__MediaTime: mediaPart,
  lab__MediaCaptionsButton: mediaPart,
  lab__MediaFullscreenButton: mediaPart,
  lab__MediaPlaybackRate: mediaPart,
  lab__ChatEmojiPicker: (C, copied, pkg, h) => h(C, {onSelect: () => {}}, {
    default: () => h('button', {type: 'button'}, 'Add reaction'),
  }),
  lab__CircleCheckIndicator: (C, copied, pkg, h) => h(C, {state: 'checked'}),
  lab__CircularProgress: (C, copied, pkg, h) => h(C, {label: 'Uploading', value: 40}),
  lab__DialogHeroHeader: (C, copied, pkg, h) =>
    h(C, {title: 'Welcome aboard'}, {media: () => h('div', {style: {height: '120px'}})}),
  lab__EmojiPicker: (C, copied, pkg, h) => h(C, {onSelect: () => {}}),
  lab__LineClamp: (C, copied, pkg, h) => h(C, {maxLines: 2}, {
    default: () => 'A long paragraph that runs past two lines, so the clamp cuts it short and shows the rest only when it is expanded by the reader.',
  }),
  lab__SelectableCardGroup: (C, copied, pkg, h) => {
    const Item = copied.SelectableCardGroupItem ?? pkg.SelectableCardGroupItem;
    return h(C, {label: 'Plan', value: 'pro', onChange: () => {}}, {default: () => [
      h(Item, {value: 'basic', label: 'Basic'}), h(Item, {value: 'pro', label: 'Pro'}),
    ]});
  },
  lab__Stat: (C, copied, pkg, h) => h(C, {label: 'Revenue', value: '$12.4k'}),
  lab__TabBar: (C, copied, pkg, h) => {
    const Item = copied.TabBarItem ?? pkg.TabBarItem;
    const dotIcon = () => h('svg', {viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true}, [
      h('circle', {cx: 8, cy: 8, r: 6}),
    ]);
    return h(C, {value: 'home', label: 'Sections', onChange: () => {}}, {default: () => [
      h(Item, {value: 'home', label: 'Home', icon: dotIcon()}),
      h(Item, {value: 'search', label: 'Search', icon: dotIcon()}),
    ]});
  },
};
