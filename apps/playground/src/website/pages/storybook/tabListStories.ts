// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, shallowRef, type CSSProperties, type VNodeChild} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Icon} from '@syntrofic/core/Icon';
import {resolveAnchor} from '@syntrofic/core/Layer';
import {LayoutHeader} from '@syntrofic/core/Layout';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList, TabMenu, type TabListProps, type TabListSize, type TabMenuOption} from '@syntrofic/core/TabList';
import {Heading} from '@syntrofic/core/Text';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {defineTheme, Theme, useTheme, type DefinedTheme} from '@syntrofic/core/theme';
import {storyFragmentHref, type Fixture} from './storyCatalog';
import {CLAMP_FIXTURE_PADDING, FULL_BLEED_FIXTURE_PADDING, playFullBleedGeometry} from './tabListStoryGeometry';
import {cogIcon, columnsIcon, desktopIcon, funnelIcon, homeIcon, phoneIcon, plusIcon, themeIcon} from './tabListStoryIcons';

type Selection = {value: string; onChange: (value: string) => void};
type Stop = readonly [value: string, label: string];
const sizes = ['sm', 'md', 'lg'] as const;
const basic: readonly Stop[] = [['home', 'Home'], ['projects', 'Projects'], ['settings', 'Settings']];
const overflow: readonly Stop[] = [
  ['overview', 'Overview'], ['activity', 'Activity'], ['members', 'Members'], ['settings', 'Settings'],
  ['integrations', 'Integrations'], ['billing', 'Billing & Plans'], ['security', 'Security'],
  ['notifications', 'Notifications'], ['api', 'API Keys'],
];
const more: TabMenuOption[] = [
  {value: 'analytics', label: 'Analytics'}, {value: 'reports', label: 'Reports'}, {value: 'billing', label: 'Billing'},
];

const tabs = (items: readonly Stop[]) => items.map(([value, label]) => h(Tab, {key: value, value, label}));
const menu = (options: TabMenuOption[]) => h(TabMenu, {label: 'More', options});
const list = (selection: Selection, children: VNodeChild[], props: Partial<TabListProps> & {'aria-label'?: string} = {}) =>
  h(TabList, {...selection, ...props}, {default: () => children});
const panelStyle: CSSProperties = {display: 'grid', gap: '12px', maxWidth: '400px'};
const border = '1px dashed #ccc';

function story(
  name: string,
  initial: string,
  render: (selection: Selection, size: TabListSize) => VNodeChild,
  options: {hasSize?: boolean; title?: string; play?: Fixture['play']} = {},
): Fixture {
  return {
    name,
    ...(options.title ? {title: options.title} : {}),
    ...(options.play ? {play: options.play} : {}),
    ...(options.hasSize ? {props: {size: 'md'}} : {}),
    view: defineComponent({
      name: `TabList${name}`,
      props: {size: {type: String, default: 'md'}},
      emits: {action: (_label: string, _value: string) => true},
      setup(props, {emit}) {
        const value = ref(initial);
        const select = (next: string) => {
          value.value = next;
          emit('action', 'Selection changed', next);
        };
        return () => render({value: value.value, onChange: select}, props.size as TabListSize);
      },
    }),
  };
}

function actions(size: TabListSize) {
  return h('div', {style: {marginInlineStart: 'auto', display: 'flex', alignItems: 'center', gap: '4px'}}, [
    h(Button, {label: 'Filter', variant: 'ghost', size, icon: funnelIcon(), isIconOnly: true}),
    h(Button, {label: 'New item', variant: 'primary', size, icon: plusIcon()}),
  ]);
}

const headerMore = [
  {value: 'customer', label: 'Customer'}, {value: 'analysis', label: 'Analysis'},
];
const headerTabs: readonly Stop[] = [['home', 'Details'], ['projects', 'Invoices']];

function fullBleed(selection: Selection) {
  const fixtures = [
    {id: 'hug', label: 'Hug full-bleed geometry', pad: FULL_BLEED_FIXTURE_PADDING},
    {id: 'alias', label: 'Deprecated alias full-bleed geometry', pad: FULL_BLEED_FIXTURE_PADDING},
    {id: 'fill', label: 'Fill full-bleed geometry', pad: FULL_BLEED_FIXTURE_PADDING},
    {id: 'clamp', label: 'Clamp full-bleed geometry', pad: CLAMP_FIXTURE_PADDING},
    {id: 'noop', label: 'No-op full-bleed geometry'},
    {id: 'noop-control', label: 'No-op control geometry'},
  ] as const;
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px'}}, [
    ...fixtures.map(fixture => {
      const fill = fixture.id === 'fill';
      const padding = 'pad' in fixture ? `${fixture.pad}px` : undefined;
      return h('div', {
        key: fixture.id,
        'data-full-bleed-fixture': fixture.id,
        style: {
          boxSizing: 'border-box', width: '480px', paddingInline: padding,
          '--container-padding-inline-start': padding, '--container-padding-inline-end': padding,
        },
      }, [
        list(selection, [
          ...tabs(basic.slice(0, 2)),
          fill ? menu([{value: 'settings', label: 'Settings'}, {value: 'billing', label: 'Billing'}]) : null,
        ], {
          'aria-label': fixture.label,
          // Upstream passes the deprecated isFullBleed alias only on the
          // alias fixture; every other full-bleed strip uses edge="bleed"
          // directly and the no-op control passes neither.
          ...(fixture.id === 'alias' ? {isFullBleed: true}
            : fixture.id === 'noop-control' ? {}
            : {edge: 'bleed'}),
          layout: fill ? 'fill' : 'hug',
        }),
      ]);
    }),
    h('div', {'data-full-bleed-fixture': 'header-dock', style: {boxSizing: 'border-box', width: '640px'}}, [
      h(LayoutHeader, {hasDivider: true, padding: 4, paddingBlockEnd: 0}, {default: () => h(VStack, {gap: 3}, {
        default: () => [
          h(Heading, {level: 2, maxLines: 1}, () => 'Order #1001'),
          h(HStack, {vAlign: 'center'}, {default: () => [
            h(StackItem, {size: 'fill'}, {default: () => list(selection, [
              ...tabs([...headerTabs, ['timeline', 'Timeline']]),
              menu(headerMore),
            ], {size: 'lg', 'aria-label': 'Header dock full-bleed geometry', edge: 'bleed'})}),
            h(Button, {label: 'Show panel', variant: 'ghost', size: 'md', icon: columnsIcon(), isIconOnly: true}),
          ]}),
        ],
      })}),
    ]),
    h('div', {'data-full-bleed-fixture': 'header-fill', style: {boxSizing: 'border-box', width: '640px'}}, [
      h(LayoutHeader, {hasDivider: true, padding: 6, paddingBlockEnd: 0}, {default: () => list(selection, [
        ...tabs(headerTabs), menu(headerMore),
      ], {size: 'lg', layout: 'fill', 'aria-label': 'Header fill full-bleed geometry', edge: 'bleed'})}),
    ]),
  ]);
}

const DescribedTabs = defineComponent({
  name: 'TabListDescribedTabs',
  emits: {action: (_label: string, _value: string) => true},
  setup(_props, {emit}) {
    const value = ref('general');
    const general = shallowRef<HTMLElement | null>(null);
    const members = shallowRef<HTMLElement | null>(null);
    const setGeneral = (element: unknown) => { general.value = resolveAnchor(element); };
    const setMembers = (element: unknown) => { members.value = resolveAnchor(element); };
    const panels = {
      general: 'Workspace name, language, and time zone.',
      members: 'People with access to this workspace.',
      advanced: 'Export, archive, and delete.',
    };
    const onChange = (next: string) => {
      value.value = next;
      emit('action', 'Selection changed', next);
    };
    return () => h('div', {style: {...panelStyle, maxWidth: '420px'}}, [
      list({value: value.value, onChange}, [
        h(Tab, {ref: setGeneral, value: 'general', label: 'General', panelId: 'panel-help-general',
          endContent: h(Icon, {icon: 'info', size: 'sm'})}),
        h(Tab, {ref: setMembers, value: 'members', label: 'Members', panelId: 'panel-help-members',
          endContent: h(Icon, {icon: 'info', size: 'sm'})}),
        h(Tab, {value: 'advanced', label: 'Advanced', panelId: 'panel-help-advanced'}),
      ], {role: 'tablist', 'aria-label': 'Settings'}),
      h(Tooltip, {anchorRef: general, content: 'Name, language, and time zone for this workspace.'}),
      h(Tooltip, {anchorRef: members, content: 'Who can open this workspace, and what they can change.'}),
      ...Object.entries(panels).map(([key, text]) => h('div', {
        key, id: `panel-help-${key}`, role: 'tabpanel', tabindex: 0, hidden: key !== value.value,
      }, text)),
    ]);
  },
});

const neutralTheme: DefinedTheme = {name: 'neutral', tokens: {}, __built: true};
const indicatorTheme = defineTheme({
  name: 'full-width-tab-indicator',
  extends: neutralTheme,
  components: {'tab-indicator': {base: {insetInline: '0'}}},
});

const FullWidthIndicator = defineComponent({
  name: 'TabListFullWidthIndicator',
  emits: {action: (_label: string, _value: string) => true},
  setup(_props, {emit}) {
    const value = ref('app');
    const theme = useTheme();
    const files: readonly Stop[] = [['app', 'App.tsx'], ['styles', 'styles.css'], ['readme', 'README.md']];
    const onChange = (next: string) => {
      value.value = next;
      emit('action', 'Selection changed', next);
    };
    return () => h(VStack, {gap: 4}, {default: () => [
      h(Theme, {theme: indicatorTheme, mode: theme.mode}, {default: () =>
        list({value: value.value, onChange}, tabs(files), {size: 'sm', hasDivider: true, 'aria-label': 'Open files'}),
      }),
      list({value: value.value, onChange}, tabs(files), {
        size: 'sm', hasDivider: true, 'aria-label': 'Default indicator, for comparison',
      }),
    ]});
  },
});


// ─── Edge outset geometry ───────────────────────────────────────────────────
// 移植自上游 EdgeOutsetGeometry（TabList.stories.tsx），含测量 play。

const OUTSET_FIXTURE_PADDING = 16;
// Below a tab's own 12px inset, so the tab keeps its inset.
const OUTSET_CLAMP_PADDING = 8;
// Above the wide theme's 16px inset, so the label reaches the line.
const OUTSET_THEME_PADDING = 24;
// Below the wide theme's 16px inset, so the themed tab keeps part of it.
const OUTSET_THEME_CLAMP_PADDING = 12;
const OUTSET_OVERFLOW_WIDTH = 320;
// The usual space between a tab bar and an action beside it.
const OUTSET_ROW_GAP = 8;
const OUTSET_OVERFLOW_TABS = [
  'Activity',
  'Members',
  'Billing',
  'Integrations',
  'Security',
  'Audit log',
];

function outsetFixtureStyle(padding: number): CSSProperties {
  return {
    boxSizing: 'border-box',
    width: '480px',
    paddingInline: `${padding}px`,
    '--container-padding-inline-start': `${padding}px`,
    '--container-padding-inline-end': `${padding}px`,
  } as CSSProperties;
}

const EdgeTabs = defineComponent({
  name: 'TabListEdgeTabs',
  props: {
    label: {type: String, required: true},
    edge: {type: String, default: undefined},
    layout: {type: String, default: undefined},
    hasDivider: {type: Boolean, default: false},
    hasOverflow: {type: Boolean, default: false},
  },
  setup(props) {
    const value = ref('home');
    return () => h(TabList, {
      value: value.value,
      onChange: (next: string) => { value.value = next; },
      'aria-label': props.label,
      edge: props.edge,
      layout: props.layout,
      hasDivider: props.hasDivider,
    }, {default: () => [
      h(Tab, {value: 'home', label: 'Home'}),
      h(Tab, {value: 'projects', label: 'Projects'}),
      ...(props.hasOverflow ? OUTSET_OVERFLOW_TABS.map(name => h(Tab, {key: name, value: name, label: name})) : []),
    ]});
  },
});

const wideTabTheme = defineTheme({
  name: 'wide-tab-inset',
  extends: neutralTheme,
  components: {
    tab: {base: {paddingInline: '16px'}},
  },
});

// A theme where an edge stop's own inset differs from the base tab padding:
// a selected tab sets a wider one, and a TabMenu trigger a narrower one.
const stopInsetTheme = defineTheme({
  name: 'stop-own-inset',
  extends: neutralTheme,
  components: {
    tab: {selected: {paddingInline: '20px'}},
    'tab-menu': {base: {paddingInline: '8px'}},
  },
});

// A theme whose tabs take another inset on each side.
const sidedTabTheme = defineTheme({
  name: 'sided-tab-inset',
  extends: neutralTheme,
  components: {
    tab: {base: {paddingInline: '8px 16px'}},
  },
});

// A theme that sets each side with its own longhand.
const longhandTabTheme = defineTheme({
  name: 'longhand-tab-inset',
  extends: neutralTheme,
  components: {
    tab: {base: {paddingInlineStart: '20px', paddingInlineEnd: '10px'}},
  },
});

function assertGeometry(label: string, actual: number, expected: number) {
  if (Math.abs(actual - expected) > 0.5) {
    throw new Error(
      `${label}: expected ${expected.toFixed(2)}px, received ${actual.toFixed(2)}px`,
    );
  }
}
const px = (value: string) => Number.parseFloat(value);

const EdgeOutsetGeometryFixture = defineComponent({
  name: 'TabListEdgeOutsetGeometry',
  setup() {
    const theme = useTheme();
    const outset = (label: string, extra: Record<string, unknown> = {}) =>
      h(EdgeTabs, {label, edge: 'outset', ...extra});
    const padded = (label: string, extra: Record<string, unknown> = {}) =>
      h(EdgeTabs, {label, ...extra});
    const bleed = (padding: number) => outsetFixtureStyle(padding);
    const fixed = (name: string, child: VNodeChild, style: CSSProperties = bleed(OUTSET_FIXTURE_PADDING), extraAttrs: Record<string, unknown> = {}) =>
      h('div', {'data-edge-fixture': name, style, ...extraAttrs}, [child]);
    const rowStyle: CSSProperties = {
      ...bleed(OUTSET_FIXTURE_PADDING),
      display: 'flex',
      alignItems: 'center',
      gap: `${OUTSET_ROW_GAP}px`,
    };
    const wide = (name: string, child: VNodeChild, style: CSSProperties = bleed(OUTSET_THEME_PADDING)) =>
      fixed(name, child, style);
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px'}}, [
      fixed('outset', outset('Outset geometry', {hasDivider: true})),
      fixed('clamp', outset('Outset clamp geometry'), bleed(OUTSET_CLAMP_PADDING)),
      fixed('noop', outset('Outset without a container'), {boxSizing: 'border-box', width: '480px'}),
      fixed('noop-control', padded('Padded without a container'), {boxSizing: 'border-box', width: '480px'}),
      fixed('fill', outset('Outset fill geometry', {layout: 'fill'})),
      fixed('fill-control', padded('Padded fill geometry', {layout: 'fill'})),
      fixed('toolbar', h(Toolbar, {
        label: 'Outset toolbar',
        startContent: outset('Outset in a toolbar'),
      }), {boxSizing: 'border-box', width: '480px'}),
      fixed('toolbar-control', h(Toolbar, {
        label: 'Padded toolbar',
        startContent: padded('Padded in a toolbar'),
      }), {boxSizing: 'border-box', width: '480px'}),
      fixed('banner', h(Banner, {
        status: 'info', title: 'Outset banner',
        endContent: outset('Outset in a banner'),
      })),
      fixed('banner-control', h(Banner, {
        status: 'info', title: 'Padded banner',
        endContent: padded('Padded in a banner'),
      })),
      h('div', {style: {boxSizing: 'border-box', width: '560px'}}, [
        h(Toolbar, {
          label: 'Toolbar that holds a dialog',
          startContent: h('dialog', {
            open: true,
            'aria-label': 'Dialog inside a toolbar',
            style: {position: 'static', margin: '0', padding: '0', border: '0'},
          }, [
            fixed('toolbar-dialog', outset('Outset in a dialog')),
          ]),
        }),
      ]),
      fixed('rtl', outset('Outset right to left'), undefined, {dir: 'rtl'}),
      h(Theme, {theme: wideTabTheme, mode: theme.mode}, {default: () => [
        wide('theme', outset('Outset with a wide tab inset')),
        wide('theme-start', [
          outset('Outset start with a wide tab inset', {edge: 'outsetStart'}),
          h(Button, {label: 'New', size: 'sm'}),
        ], {...bleed(OUTSET_THEME_PADDING), display: 'flex', alignItems: 'center', gap: `${OUTSET_ROW_GAP}px`}),
        wide('theme-clamp', outset('Outset with a wide tab inset in less padding'), bleed(OUTSET_THEME_CLAMP_PADDING)),
        wide('theme-overflow', outset('Outset overflow with a wide tab inset', {hasOverflow: true}),
          {...bleed(OUTSET_FIXTURE_PADDING), width: `${OUTSET_OVERFLOW_WIDTH}px`}),
      ]}),
      h(Theme, {theme: stopInsetTheme, mode: theme.mode}, {default: () =>
        wide('stop-insets', h(TabList, {
          value: 'home', onChange: () => {},
          'aria-label': 'Outset with edge stops of their own inset', edge: 'outset',
        }, {default: () => [
          h(Tab, {value: 'home', label: 'Home'}),
          ...OUTSET_OVERFLOW_TABS.map(name => h(Tab, {key: name, value: name, label: name})),
          h(TabMenu, {label: 'More', options: [{value: 'archive', label: 'Archive'}]}),
        ]}), {...bleed(OUTSET_THEME_PADDING), width: `${OUTSET_OVERFLOW_WIDTH}px`}),
      }),
      h(Theme, {theme: sidedTabTheme, mode: theme.mode}, {default: () =>
        wide('theme-sides', outset('Outset with another inset on each side')),
      }),
      h(Theme, {theme: longhandTabTheme, mode: theme.mode}, {default: () =>
        wide('theme-longhands', outset('Outset with a side longhand inset', {hasOverflow: true}),
          {...bleed(OUTSET_THEME_PADDING), width: `${OUTSET_OVERFLOW_WIDTH}px`}),
      }),
      fixed('overflow', outset('Outset overflow geometry', {hasOverflow: true}),
        {...bleed(OUTSET_FIXTURE_PADDING), width: `${OUTSET_OVERFLOW_WIDTH}px`}),
      h('div', {'data-edge-fixture': 'row', style: rowStyle}, [
        outset('Outset start beside an action', {edge: 'outsetStart'}),
        h(Button, {label: 'New', size: 'sm'}),
      ]),
      h('div', {'data-edge-fixture': 'row-before', style: rowStyle}, [
        h(Button, {label: 'Back', size: 'sm'}),
        outset('Outset end after an action', {edge: 'outsetEnd'}),
      ]),
      h('div', {'data-edge-fixture': 'card', style: {width: '480px'}}, [
        h(Card, {}, {default: () => outset('Outset in a card')}),
      ]),
    ]);
  },
});

const playEdgeOutsetGeometry: NonNullable<Fixture['play']> = async (canvas, signal) => {
  await canvas.ownerDocument.fonts.ready;
  const win = canvas.ownerDocument.defaultView;
  if (!win) throw new Error('Missing story window');
  const nextFrame = () =>
    new Promise<void>(resolve =>
      win.requestAnimationFrame(() => win.requestAnimationFrame(() => resolve())),
    );
  await nextFrame();
  if (signal.aborted) return;

  const fixture = (name: string) => {
    const root = canvas.querySelector<HTMLElement>(`[data-edge-fixture="${name}"]`);
    const nav = root?.querySelector<HTMLElement>('.astryx-tab-list');
    const strip = root?.querySelector<HTMLElement>('.astryx-tab-strip');
    const stops = strip
      ? [...strip.querySelectorAll<HTMLElement>('[data-tab-value]')]
      : [];
    const first = stops[0];
    const last = stops[stops.length - 1];
    const firstLabel = first?.querySelector<HTMLElement>('span span');
    const lastLabel = last?.querySelector<HTMLElement>('span span');
    const indicator = first?.querySelector<HTMLElement>('.astryx-tab-indicator');
    if (
      !root ||
      !nav ||
      !strip ||
      !first ||
      !last ||
      !firstLabel ||
      !lastLabel ||
      !indicator
    ) {
      throw new Error(`${name} fixture did not render as expected`);
    }
    return {
      root,
      rect: root.getBoundingClientRect(),
      nav,
      strip,
      first,
      firstPad: px(win.getComputedStyle(first).paddingInlineStart),
      firstLabel,
      last,
      lastPad: px(win.getComputedStyle(last).paddingInlineEnd),
      lastLabel,
      indicator,
    };
  };
  const left = (element: HTMLElement) => element.getBoundingClientRect().left;
  const right = (element: HTMLElement) => element.getBoundingClientRect().right;
  // The element that a press at a point reaches. Hit testing reads only
  // what is in view, so the element scrolls there first.
  const pressAt = (element: HTMLElement, x: () => number) => {
    element.scrollIntoView({block: 'center', behavior: 'instant'});
    const rect = element.getBoundingClientRect();
    return canvas.ownerDocument.elementFromPoint(x(), rect.top + rect.height / 2);
  };
  // Whether a press `inset` px inside the element's edge reaches it.
  const hits = (element: HTMLElement, edge: 'start' | 'end', inset = 1) => {
    const target = pressAt(element, () => {
      const rect = element.getBoundingClientRect();
      return edge === 'start' ? rect.left + inset : rect.right - inset;
    });
    return target != null && element.contains(target);
  };

  const outset = fixture('outset');
  const contentStart = outset.rect.left + OUTSET_FIXTURE_PADDING;
  const contentEnd = outset.rect.right - OUTSET_FIXTURE_PADDING;
  assertGeometry('outset: first label on the content line', left(outset.firstLabel), contentStart);
  assertGeometry('outset: indicator on the content line', left(outset.indicator), contentStart);
  assertGeometry('outset: first tab keeps its inset into the padding', left(outset.first), contentStart - outset.firstPad);
  assertGeometry('outset: strip box starts with the first tab', left(outset.strip), left(outset.first));
  assertGeometry('outset: strip box ends a tab inset past the end line', right(outset.strip), contentEnd + Math.min(outset.lastPad, OUTSET_FIXTURE_PADDING));
  assertGeometry('outset: TabList box and divider start on the content line', left(outset.nav), contentStart);
  assertGeometry('outset: TabList box and divider end on the content line', right(outset.nav), contentEnd);
  {
    const target = pressAt(outset.first, () => left(outset.first) - 2);
    if (target == null || outset.strip.contains(target)) {
      throw new Error('outset: a press in the padding before the first tab reaches the strip');
    }
  }

  const clamp = fixture('clamp');
  if (clamp.firstPad <= OUTSET_CLAMP_PADDING) {
    throw new Error(
      `clamp fixture is not on the far side: tab inset ${clamp.firstPad}px must exceed the ${OUTSET_CLAMP_PADDING}px padding`,
    );
  }
  assertGeometry('clamp: first tab stops on the padding edge', left(clamp.first), clamp.rect.left);
  assertGeometry('clamp: first label keeps the tab inset', left(clamp.firstLabel), clamp.rect.left + clamp.firstPad);

  // Each pair must render alike: `outset` has nothing to move there.
  for (const [name, control] of [
    ['noop', 'noop-control'],
    ['fill', 'fill-control'],
    ['toolbar', 'toolbar-control'],
    ['banner', 'banner-control'],
  ] as const) {
    const a = fixture(name);
    const b = fixture(control);
    assertGeometry(`${name}: strip start matches ${control}`, left(a.strip) - a.rect.left, left(b.strip) - b.rect.left);
    assertGeometry(`${name}: strip end matches ${control}`, right(a.strip) - a.rect.left, right(b.strip) - b.rect.left);
    assertGeometry(`${name}: first label matches ${control}`, left(a.firstLabel) - a.rect.left, left(b.firstLabel) - b.rect.left);
  }

  // A dialog that a toolbar holds publishes its own padding, so the tabs in
  // it take that inset, as in any other container.
  const inDialog = fixture('toolbar-dialog');
  assertGeometry(
    'toolbar-dialog: first label on the content line',
    left(inDialog.firstLabel),
    inDialog.rect.left + OUTSET_FIXTURE_PADDING,
  );

  const rtl = fixture('rtl');
  assertGeometry('rtl: first label on the content line', right(rtl.firstLabel), rtl.rect.right - OUTSET_FIXTURE_PADDING);
  assertGeometry('rtl: strip box starts with the first tab', right(rtl.strip), right(rtl.first));

  // A theme's padding on the base tab target sets how far the strip moves
  // the edge tabs, so the label and the selected line land on the line.
  const themed = fixture('theme');
  if (Math.abs(themed.firstPad - 16) > 0.5) {
    throw new Error(`theme fixture did not widen the tab inset: measured ${themed.firstPad}px`);
  }
  assertGeometry('theme: first label on the content line', left(themed.firstLabel), themed.rect.left + OUTSET_THEME_PADDING);
  assertGeometry('theme: the strip reaches the wider inset past the content line', left(themed.strip), themed.rect.left + OUTSET_THEME_PADDING - themed.firstPad);
  assertGeometry('theme: the selected line starts with the label, at the wider inset', left(themed.indicator), left(themed.firstLabel));

  const themedStart = fixture('theme-start');
  const themedAction = themedStart.root.lastElementChild;
  if (!(themedAction instanceof HTMLElement) || themedAction === themedStart.nav) {
    throw new Error('theme-start fixture did not render its action');
  }
  assertGeometry('theme-start: first label on the content line', left(themedStart.firstLabel), themedStart.rect.left + OUTSET_THEME_PADDING);
  assertGeometry('theme-start: the last tab ends at the TabList box', right(themedStart.last), right(themedStart.nav));
  if (!hits(themedAction, 'start')) {
    throw new Error('theme-start: the strip covers the start of the action after it');
  }

  const themedClamp = fixture('theme-clamp');
  assertGeometry('theme-clamp: first tab stops on the padding edge', left(themedClamp.first), themedClamp.rect.left);
  assertGeometry('theme-clamp: first label keeps the inset the padding cannot take', left(themedClamp.firstLabel), themedClamp.rect.left + themedClamp.firstPad);

  // A TabMenu trigger with a narrower inset of its own moves back, so its
  // content lands on the end line. A selected tab with a wider inset of its
  // own moves only as far as the base tab padding, so its label stays the
  // difference inside the line.
  {
    const root = canvas.querySelector<HTMLElement>('[data-edge-fixture="stop-insets"]');
    const strip = root?.querySelector<HTMLElement>('.astryx-tab-strip');
    const first = strip?.querySelector<HTMLElement>('[data-tab-value]');
    const firstLabel = first?.querySelector<HTMLElement>('span span');
    const indicator = first?.querySelector<HTMLElement>('.astryx-tab-indicator');
    const trigger = strip?.querySelector<HTMLElement>('[data-tab-menu]');
    if (!root || !strip || !first || !firstLabel || !indicator || !trigger) {
      throw new Error('stop-insets fixture did not render as expected');
    }
    const box = root.getBoundingClientRect();
    const firstPad = px(win.getComputedStyle(first).paddingInlineStart);
    if (Math.abs(firstPad - 20) > 0.5) {
      throw new Error('stop-insets: the selected tab did not take its own 20px inset');
    }
    // The second tab is not selected, so it keeps the base tab padding.
    const baseTab = strip.querySelectorAll<HTMLElement>('[data-tab-value]')[1];
    if (!baseTab) {
      throw new Error('stop-insets: the second tab did not render');
    }
    const baseInset = px(win.getComputedStyle(baseTab).paddingInlineStart);
    assertGeometry(
      'stop-insets: selected first label stays the difference inside the line',
      left(firstLabel),
      box.left + OUTSET_THEME_PADDING + (firstPad - baseInset),
    );
    assertGeometry('stop-insets: selected line starts with the label', left(indicator), left(firstLabel));
    strip.scrollTo({left: strip.scrollWidth, behavior: 'instant'});
    await nextFrame();
    if (signal.aborted) return;
    const triggerPad = px(win.getComputedStyle(trigger).paddingInlineEnd);
    if (Math.abs(triggerPad - 8) > 0.5) {
      throw new Error(`stop-insets: the TabMenu trigger did not take its own 8px inset: ${triggerPad}px`);
    }
    assertGeometry('stop-insets: TabMenu content end on the end line', right(trigger) - triggerPad, box.right - OUTSET_THEME_PADDING);
  }

  // A theme that sets each inline side: the label lands on the content line
  // by its start inset, and the selected line spans the label.
  const sided = fixture('theme-sides');
  if (Math.abs(sided.firstPad - 8) > 0.5) {
    throw new Error(`theme-sides fixture did not set the start inset: measured ${sided.firstPad}px`);
  }
  assertGeometry('theme-sides: first label on the content line', left(sided.firstLabel), sided.rect.left + OUTSET_THEME_PADDING);
  assertGeometry('theme-sides: the selected line starts with the label', left(sided.indicator), left(sided.firstLabel));
  assertGeometry('theme-sides: the selected line ends with the label', right(sided.indicator), right(sided.firstLabel));

  // Beside other content, the outset value for one edge keeps the other
  // edge in place, so a normal gap keeps the action reachable.
  const row = fixture('row');
  const rowAction = row.root.lastElementChild;
  if (!(rowAction instanceof HTMLElement) || rowAction === row.nav) {
    throw new Error('row fixture did not render its action');
  }
  assertGeometry('row: first label on the content line', left(row.firstLabel), row.rect.left + OUTSET_FIXTURE_PADDING);
  assertGeometry('row: the last tab ends at the TabList box', right(row.last), right(row.nav));
  if (!hits(rowAction, 'start')) {
    throw new Error('row: the strip covers the start of the action after it');
  }
  const before = fixture('row-before');
  const beforeAction = before.root.firstElementChild;
  if (!(beforeAction instanceof HTMLElement) || beforeAction === before.nav) {
    throw new Error('row-before fixture did not render its action');
  }
  assertGeometry('row-before: the first tab starts at the TabList box', left(before.first), left(before.nav));
  assertGeometry('row-before: TabList box ends at the last label', right(before.nav), right(before.lastLabel));
  if (!hits(beforeAction, 'end')) {
    throw new Error('row-before: the strip covers the end of the action before it');
  }

  const card = fixture('card');
  const cardBox = card.root.querySelector<HTMLElement>('.astryx-card');
  if (!cardBox) {
    throw new Error('card fixture did not render its Card');
  }
  const cardStyle = win.getComputedStyle(cardBox);
  assertGeometry(
    "card: first label on the Card's content line",
    left(card.firstLabel),
    cardBox.getBoundingClientRect().left +
      px(cardStyle.borderInlineStartWidth) +
      px(cardStyle.paddingInlineStart),
  );

  // Scrolled to its end, the last label lands on the end line, with the
  // default tab inset, a wider one, and an end longhand.
  for (const [name, padding] of [
    ['overflow', OUTSET_FIXTURE_PADDING],
    ['theme-overflow', OUTSET_FIXTURE_PADDING],
    ['theme-longhands', OUTSET_THEME_PADDING],
  ] as const) {
    const scrolled = fixture(name);
    scrolled.strip.scrollTo({left: scrolled.strip.scrollWidth, behavior: 'instant'});
    await nextFrame();
    if (signal.aborted) return;
    assertGeometry(`${name}: last label on the end line`, right(scrolled.lastLabel), scrolled.rect.right - padding);
    assertGeometry(
      `${name}: strip box ends a tab inset past the end line`,
      right(scrolled.strip),
      scrolled.rect.right - padding + Math.min(scrolled.lastPad, padding),
    );
    // At the end of a scrolled strip, the last tab's ring stays inside the
    // strip's clip.
    scrolled.last.focus();
    await nextFrame();
    const lastRing = win.getComputedStyle(scrolled.last);
    const ringEnd = right(scrolled.last) + px(lastRing.outlineOffset) + px(lastRing.outlineWidth);
    if (ringEnd > right(scrolled.strip) + 0.5) {
      throw new Error(`${name}: the last tab's focus ring ends ${ringEnd - right(scrolled.strip)}px past the strip's clip`);
    }
    scrolled.last.blur();
  }
  const longhands = fixture('theme-longhands');
  longhands.strip.scrollTo({left: 0, behavior: 'instant'});
  await nextFrame();
  if (Math.abs(longhands.firstPad - 20) > 0.5) {
    throw new Error(`theme-longhands fixture did not set the start inset: measured ${longhands.firstPad}px`);
  }
  assertGeometry('theme-longhands: first label on the content line', left(longhands.firstLabel), longhands.rect.left + OUTSET_THEME_PADDING);
};

const edgeOutsetGeometry: Fixture = {
  name: 'EdgeOutsetGeometry',
  view: EdgeOutsetGeometryFixture,
  play: playEdgeOutsetGeometry,
};

const stories: readonly Fixture[] = [
  story('Default', 'home', (selection, size) => list(selection, tabs(basic), {size}), {hasSize: true}),
  story('FullBleedGeometry', 'home', fullBleed, {play: playFullBleedGeometry}),
  story('WithMenu', 'home', (selection, size) =>
    list(selection, [...tabs(basic.slice(0, 2)), menu(more)], {size}), {hasSize: true}),
  story('MenuWithSelectedChild', 'analytics', (selection, size) =>
    list(selection, [...tabs(basic.slice(0, 2)), menu(more.slice(0, 2))], {size}), {hasSize: true}),
  story('SizeVariants', 'home', selection => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '24px'},
  }, sizes.map(size => h('div', {key: size}, [
    h('div', {style: {marginBottom: '8px', fontSize: '12px', color: 'var(--color-text-secondary)', fontFamily: 'monospace'}},
      `size=\\\"${size}\\\"`),
    h('div', {style: {border, display: 'inline-flex'}}, [
      list(selection, tabs(basic), {size, 'aria-label': `Tabs (${size})`}),
    ]),
  ])))),
  story('WithIcons', 'home', (selection, size) => list(selection, [
    h(Tab, {value: 'home', label: 'Home', icon: homeIcon()}),
    h(Tab, {value: 'settings', label: 'Settings', icon: cogIcon()}),
  ], {size}), {hasSize: true}),
  story('IconOnly', 'desktop', (selection, size) => list(selection, [
    h(Tab, {value: 'desktop', label: 'Desktop preview', icon: desktopIcon(), isLabelHidden: true}),
    h(Tab, {value: 'phone', label: 'Phone preview', icon: phoneIcon(), isLabelHidden: true}),
    h(Tab, {value: 'theme', label: 'Theme', icon: themeIcon(), isLabelHidden: true}),
  ], {size}), {hasSize: true}),
  story('WithActions', 'all', selection => list(selection, [
    ...tabs([['all', 'All items'], ['active', 'Active'], ['archived', 'Archived']]),
    actions('lg'),
  ], {size: 'lg', hasDivider: true})),
  story('DividerGap', 'overview', selection => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '32px'},
  }, sizes.map(size => h('div', {key: size, style: {display: 'flex', flexDirection: 'column', gap: '8px'}}, [
    h('span', {style: {font: '600 12px system-ui', color: 'var(--color-text-secondary)'}},
      `size="${size}" · hasDivider · matched Button size`),
    list(selection, [...tabs([['overview', 'Overview'], ['activity', 'Activity'], ['settings', 'Settings']]), actions(size)],
      {size, hasDivider: true, 'aria-label': `Tabs (${size})`}),
  ]))), {title: 'Divider Gap (sm / md / lg)'}),
  story('FillLayout', 'home', selection => h('div', {style: {width: '500px'}}, [
    list(selection, tabs(basic), {layout: 'fill', hasDivider: true}),
  ])),
  story('Overflow', 'overview', selection => h('div', {style: {maxWidth: '400px', border}}, [
    list(selection, tabs(overflow)),
  ])),
  story('OverflowWithDivider', 'dashboard', selection => h('div', {style: {maxWidth: '350px'}}, [
    list(selection, tabs([
      ['dashboard', 'Dashboard'], ['analytics', 'Analytics'], ['reports', 'Reports'],
      ['customers', 'Customers'], ['products', 'Products'], ['orders', 'Orders'],
    ]), {hasDivider: true, size: 'lg'}),
  ])),
  story('OverflowSelectedOffscreen', 'api', selection => h('div', {
    style: {display: 'grid', gap: '8px', maxWidth: '400px', minWidth: 0},
  }, [
    h('div', {style: {border, minWidth: 0}}, [list(selection, tabs(overflow))]),
    h('div', {style: {display: 'flex', gap: '4px'}}, [
      h(Button, {label: 'Select first', variant: 'secondary', size: 'sm', onClick: () => selection.onChange('overview')}),
      h(Button, {label: 'Select last', variant: 'secondary', size: 'sm', onClick: () => selection.onChange('api')}),
    ]),
  ])),
  story('OverflowVisible', 'overview', selection => h('div', {style: {maxWidth: '400px', border}}, [
    list(selection, tabs(overflow), {overflow: 'visible'}),
  ])),
  story('TabsPattern', 'overview', selection => h('div', {style: panelStyle}, [
    list(selection, overflow.slice(0, 3).map(([value, label]) =>
      h(Tab, {key: value, value, label, id: `tab-${value}`, panelId: `panel-${value}`}),
    ), {role: 'tablist', 'aria-label': 'Project views', hasDivider: true}),
    ...Object.entries({
      overview: 'Everything at a glance.',
      activity: 'What happened recently.',
      members: 'Who has access.',
    }).map(([key, text]) => h('div', {
      key, id: `panel-${key}`, role: 'tabpanel', 'aria-labelledby': `tab-${key}`, tabindex: 0,
      hidden: key !== selection.value,
    }, text)),
  ])),
  {name: 'DescribedTabs', title: 'Tab With Help Text', view: DescribedTabs},
  {name: 'FullWidthIndicator', title: 'Full-Width Indicator (Nested Theme)', view: FullWidthIndicator},
  story('PressedState', 'home', selection => list(selection, [
    ...tabs([['home', 'Home'], ['projects', 'Projects — press and hold'], ['settings', 'Settings']]),
    h(Tab, {value: 'unavailable', label: 'Unavailable — no pressed state', 'aria-disabled': 'true'}),
  ]), {title: 'Pressed state'}),
  story('WrappedLabel', 'overview', selection => list(selection, ([
    ['overview', 'Overview'],
    ['eligibility', 'Eligibility and registration requirements'],
    ['documents', 'Supporting documents to upload'],
    ['contacts', 'Emergency contact information'],
    ['review', 'Review and submit your application'],
  ] as const).map(([value, label]) => h(Tab, {
    key: value, value, label, xstyle: {whiteSpace: 'normal', flexShrink: 1, height: 'auto'},
  }))), {title: 'Wrapped label'}),
  story('LinkTabs', 'overview', selection => list(selection, ([
    ['overview', 'Overview'], ['activity', 'Activity'], ['settings', 'Settings'],
  ] as const).map(([value, label]) => h(Tab, {key: value, value, label, href: storyFragmentHref(value)}))), {title: 'Link tabs'}),
  edgeOutsetGeometry,
];

export default stories;
