// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {
  IconNext,
  topoiconMonoSet,
  topoiconStandardSet,
  type IconNextProps,
  type TopoiconGlyph,
} from '@syntrofic/lab';
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {galleryGlyphs} from './topoiconGallery';
import {buildAnimations} from '../../../../../../packages/lab/src/topoicon/motion/frameAnimations';
import {renderIcon} from '../../../../../../packages/lab/src/topoicon/generate/renderer';
import type {Fixture} from './storyCatalog';

const NAMES = Object.keys(galleryGlyphs);
const WEIGHTS = [300, 400, 500, 600, 700] as const;
const SHOWCASE = [
  'bell',
  'house',
  'search',
  'settings',
  'mail',
  'heart',
  'calendar',
  'camera',
  'lock',
  'message-circle',
];

const grid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
  gap: '12px',
} as const;
const cell = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '6px',
  padding: '8px',
} as const;
const caption = {
  fontSize: '11px',
  opacity: 0.7,
  textAlign: 'center',
} as const;

function glyph(name: string): TopoiconGlyph {
  const found = galleryGlyphs[name];
  if (found === undefined) {
    throw new Error(`no glyph named ${name}`);
  }
  return found;
}

interface GalleryArgs {
  variant?: IconNextProps['variant'];
  weight?: number;
  size?: IconNextProps['size'];
  pixelGrid?: IconNextProps['pixelGrid'];
}

function gallery(args: GalleryArgs) {
  return h('div', {style: grid}, NAMES.map(name =>
    h('div', {key: name, style: cell}, [
      h(IconNext, {...args, icon: glyph(name)}),
      h('span', {style: caption}, name),
    ])));
}

const WeightAxisView = defineComponent({
  name: 'IconNextWeightAxisView',
  setup() {
    const mono = ref(450);
    return () => h(VStack, {gap: 6}, {default: () => [
      ...WEIGHTS.map(weight => h(HStack, {key: weight, gap: 4, vAlign: 'center'}, {default: () => [
        h('span', {style: {width: '40px', fontWeight: weight}}, String(weight)),
        ...SHOWCASE.map(name => h(IconNext, {key: name, icon: glyph(name), weight, size: 'lg'})),
        h('span', {style: {fontWeight: weight}}, 'Notifications and settings'),
      ]})),
      h(VStack, {gap: 2}, {default: () => [
        h(Text, {type: 'label'}, {default: () => `Mono set, weight ${mono.value}`}),
        h('input', {
          type: 'range', min: 100, max: 900, step: 10, value: mono.value,
          'aria-label': 'Mono weight',
          onInput: (event: Event) => { mono.value = Number((event.target as HTMLInputElement).value); },
        }),
        h(HStack, {gap: 4}, {default: () =>
          SHOWCASE.map(name => h(IconNext, {
            key: name, icon: glyph(name), set: topoiconMonoSet, weight: mono.value, size: 'lg',
          }))}),
      ]}),
    ]});
  },
});

const DuotoneView = defineComponent({
  name: 'IconNextDuotoneView',
  setup() {
    const wash = ref('#2f80ed');
    return () => h(VStack, {gap: 4}, {default: () => [
      h('label', {style: {display: 'flex', gap: '8px', alignItems: 'center'}}, [
        'Wash colour',
        h('input', {
          type: 'color', value: wash.value,
          onInput: (event: Event) => { wash.value = (event.target as HTMLInputElement).value; },
        }),
      ]),
      h('div', {style: {...grid, '--icon-wash': wash.value}},
        NAMES.filter(name => 'duotone' in glyph(name).variants).map(name =>
          h('div', {key: name, style: cell}, [
            h(IconNext, {icon: glyph(name), variant: 'duotone', size: 'lg'}),
            h('span', {style: caption}, name),
          ]))),
    ]});
  },
});

const animations = buildAnimations({
  renderer: {renderIcon},
  model: {icons: galleryGlyphs},
});

const tween = (property: string, ms: number) =>
  `${property} ${ms}ms cubic-bezier(.4,0,.2,1)`;

const MotionView = defineComponent({
  name: 'IconNextMotionView',
  setup() {
    const on = ref(false);
    return () => {
      const heartStart = animations.heart?.at(0);
      const heartEnd = animations.heart?.at(-1);
      const playPause = animations.playPause;
      const menu = animations.menu;
      return h(VStack, {gap: 4}, {default: () => [
        h(Button, {label: on.value ? 'Back' : 'Animate', onClick: () => { on.value = !on.value; }}),
        h(HStack, {gap: 8, vAlign: 'center'}, {default: () => [
          heartStart && heartEnd ? h('svg', {
            viewBox: '0 0 24 24', width: 64, height: 64, 'aria-hidden': 'true',
          }, [h('path', {
            d: on.value ? heartEnd.d : heartStart.d,
            fill: 'currentColor',
            'fill-rule': 'evenodd',
            style: {transition: tween('d', 500)},
          })]) : null,
          playPause && playPause.fallback === undefined ? h('svg', {
            viewBox: '0 0 24 24', width: 64, height: 64, 'aria-hidden': 'true',
          }, [h('path', {
            d: on.value ? playPause.b : playPause.a,
            fill: 'currentColor',
            'fill-rule': 'evenodd',
            style: {transition: tween('d', 400)},
          })]) : null,
          menu ? h('svg', {
            viewBox: '0 0 24 24', width: 64, height: 64, 'aria-hidden': 'true',
          }, menu.map(bar => h('path', {
            key: bar.d,
            d: bar.d,
            fill: 'currentColor',
            style: {
              transformBox: 'view-box',
              transformOrigin: `${bar.center[0]}px ${bar.center[1]}px`,
              transform: on.value && bar.to
                ? `translate(${bar.to.dx}px, ${bar.to.dy}px) rotate(${bar.to.rot}deg)`
                : 'none',
              opacity: on.value && bar.to === null ? 0 : 1,
              transition: `${tween('transform', 400)}, ${tween('opacity', 300)}`,
            },
          }))) : null,
        ]}),
      ]});
    };
  },
});

const THEMES = {
  Light: {weight: 300, variant: 'outline'},
  Regular: {weight: 500, variant: 'outline'},
  Bold: {weight: 700, variant: 'filled'},
  Duotone: {weight: 500, variant: 'duotone'},
  Pixel: {weight: 500, variant: 'outline', pixelGrid: 12},
} as const;

type ThemeName = keyof typeof THEMES;

const ThemeSwitchView = defineComponent({
  name: 'IconNextThemeSwitchView',
  setup() {
    const theme = ref<ThemeName>('Regular');
    return () => {
      const axes = THEMES[theme.value];
      return h(VStack, {gap: 6}, {default: () => [
        h(SegmentedControl, {
          label: 'Icon theme', value: theme.value,
          onChange: (value: string | null | undefined) => { if (value) theme.value = value as ThemeName; },
        }, {default: () => (Object.keys(THEMES) as ThemeName[]).map(name =>
          h(SegmentedControlItem, {key: name, value: name, label: name}))}),
        h(VStack, {gap: 3}, {default: () => ([
          ['bell', 'Notifications'],
          ['mail', 'Inbox'],
          ['calendar', 'Calendar'],
          ['settings', 'Settings'],
          ['user', 'Profile'],
        ] as const).map(([name, label]) => h(HStack, {key: name, gap: 3, vAlign: 'center'}, {default: () => [
          h(IconNext, {icon: glyph(name), ...axes, size: 'md'}),
          h('span', {style: {fontWeight: axes.weight}}, label),
        ]}))}),
        h('div', {style: grid}, NAMES.slice(0, 48).map(name =>
          h('div', {key: name, style: cell}, [
            h(IconNext, {icon: glyph(name), ...axes, size: 'lg'}),
          ]))),
      ]});
    };
  },
});

const stories: readonly Fixture[] = [
  {name: 'Gallery',
    props: {variant: 'outline', weight: 500, size: 'lg', pixelGrid: 0},
    argOptions: {
      variant: ['outline', 'filled', 'duotone'],
      weight: WEIGHTS,
      size: ['xsm', 'sm', 'md', 'lg'],
      pixelGrid: [0, 8, 10, 12, 16, 24],
    },
    fullscreenArgs: ['variant', 'weight', 'size', 'pixelGrid'],
    view: (args: GalleryArgs) => gallery(args)},
  {name: 'WeightAxis', view: () => h(WeightAxisView)},
  {name: 'FillAxis', view: () => h(VStack, {gap: 6}, {default: () =>
    (['outline', 'filled', 'duotone'] as const).map(variant => h(VStack, {key: variant, gap: 2}, {default: () => [
      h(Text, {type: 'label'}, {default: () => variant}),
      ...[300, 500, 700].map(weight => h(HStack, {key: weight, gap: 4}, {default: () =>
        SHOWCASE.map(name => h(IconNext, {key: name, icon: glyph(name), variant, weight, size: 'lg'}))})),
    ]}))})},
  {name: 'Duotone', view: () => h(DuotoneView)},
  {name: 'Motion', view: () => h(MotionView)},
  {name: 'ThemeSwitch', view: () => h(ThemeSwitchView)},
  {name: 'Sizes', view: () => h(VStack, {gap: 4}, {default: () =>
    (['xsm', 'sm', 'md', 'lg'] as const).map(size => h(HStack, {key: size, gap: 4, vAlign: 'center'}, {default: () => [
      h('span', {style: {width: '40px'}}, size),
      ...SHOWCASE.map(name => h(IconNext, {key: name, icon: glyph(name), size})),
    ]}))})},
  {name: 'SameAsIcon', view: () => h(HStack, {gap: 4, vAlign: 'center'}, {default: () => [
    h(IconNext, {icon: 'close', size: 'lg'}),
    h(IconNext, {icon: 'search', size: 'lg', color: 'accent'}),
    h(IconNext, {icon: glyph('search'), size: 'lg', color: 'accent'}),
    h(IconNext, {
      icon: glyph('heart'), size: 'lg', color: 'error', label: 'Favourite', set: topoiconStandardSet,
    }),
  ]})},
];

export default stories;
