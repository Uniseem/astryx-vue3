// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, isRef, ref, shallowRef, type PropType, type Ref, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ButtonGroup} from '@syntrofic/core/ButtonGroup';
import {Card} from '@syntrofic/core/Card';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {DropdownMenu, type DropdownMenuTriggerProps} from '@syntrofic/core/DropdownMenu';
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';
import type {LayerAlignment, LayerPlacement} from '@syntrofic/core/Layer';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {List, ListItem} from '@syntrofic/core/List';
import {Popover} from '@syntrofic/core/Popover';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {Tour, TourStep, type TourEndReason, type TourProps, type TourStep as TourStepData} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

type Target = Ref<HTMLElement | null>;
type Placement = {placement: LayerPlacement; alignment: LayerAlignment};

function componentEl(target: Target) {
  return (instance: unknown) => {
    const exposed = (instance as {el?: unknown} | null)?.el;
    const unwrapped = isRef(exposed) ? exposed.value : exposed;
    if (unwrapped instanceof HTMLElement) {
      target.value = unwrapped;
      return;
    }
    target.value = instance instanceof HTMLElement ? instance : null;
  };
}

function secondary(label: string, target: Target, onClick?: () => void) {
  return h(Button, {ref: componentEl(target), variant: 'secondary', label, onClick});
}

function step(targetRef: Target, heading: string, body: string, placement?: Partial<Placement>) {
  return h(TourStep, {targetRef, heading, ...placement}, {default: () => body});
}

function stack(children: VNodeChild[]) {
  return h(VStack, {gap: 4}, {default: () => children});
}

function tour(active: Ref<boolean>, steps: VNodeChild[], options: {hasBackdrop?: boolean; isStepCountShown?: boolean} = {}) {
  return h(Tour, {isActive: active.value, onDismiss: () => { active.value = false; }, ...options}, {default: () => steps});
}

function start(label: string, active: Ref<boolean>) {
  return h(Button, {label, onClick: () => { active.value = true; }});
}

const magenta = defineTheme({name: 'tour-magenta-demo', tokens: {'--color-accent': ['#D6006E', '#FF4FA3']}});

function fixture(name: string, setupStory: (props: Readonly<Placement>) => () => VNodeChild, options: Partial<Fixture> = {}): Fixture {
  return {name, layout: 'fullscreen', ...options,
    view: defineComponent({
      name: `TourStory${name}`,
      props: {
        placement: {type: String as PropType<LayerPlacement>, default: 'below'},
        alignment: {type: String as PropType<LayerAlignment>, default: 'center'},
      },
      setup(props) {
        const render = setupStory(props);
        return () => h('div', {style: {minHeight: '480px', padding: '32px'}}, [render()]);
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  fixture('Showcase', () => {
    const active = ref(false);
    const save = shallowRef<HTMLElement | null>(null);
    const share = shallowRef<HTMLElement | null>(null);
    const settings = shallowRef<HTMLElement | null>(null);
    return () => stack([
      h(HStack, {gap: 2}, {default: () => [secondary('Save', save), secondary('Share', share), secondary('Settings', settings)]}),
      start('Start tour', active),
      tour(active, [
        step(save, 'Save your work', 'Changes save automatically to the cloud as you go.'),
        step(share, 'Share with your team', 'Invite teammates and manage access from here.'),
        step(settings, 'Tune your setup', 'Adjust preferences and defaults in Settings.'),
      ], {hasBackdrop: true, isStepCountShown: true}),
    ]);
  }),
  fixture('WithoutBackdrop', () => {
    const active = ref(false);
    const target = shallowRef<HTMLElement | null>(null);
    return () => stack([
      h(Heading, {level: 3}, {default: () => 'Feature callout'}),
      h(Text, {type: 'body'}, {default: () => 'A single-step tour with no dimmed background — a lightweight coachmark.'}),
      secondary('New feature', target), start('Highlight it', active),
      tour(active, [step(target, 'Try the new feature', 'We just shipped this — click to explore.', {placement: 'below'})]),
    ]);
  }),
  fixture('CardTarget', () => {
    const active = ref(false);
    const count = ref(0);
    const card = shallowRef<HTMLElement | null>(null);
    const refresh = shallowRef<HTMLElement | null>(null);
    return () => stack([
      h(Card, {ref: componentEl(card), padding: 4}, {default: () => h(VStack, {gap: 1}, {default: () => [
        h(Heading, {level: 4}, {default: () => 'Revenue'}), h(Text, {type: 'body'}, {default: () => '$1.2M this quarter'}),
      ]})}),
      h(HStack, {gap: 2}, {default: () => [
        secondary('Refresh', refresh, () => { count.value += 1; }),
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () => `Refreshed ${count.value} times`}),
      ]}),
      start('Start tour', active),
      tour(active, [
        step(card, 'Your revenue', 'Totals for the quarter, updated daily.'),
        step(refresh, 'Refresh it', 'Press Refresh to try it. The tour stays open.'),
      ], {isStepCountShown: true}),
    ]);
  }),
];

// ---------------------------------------------------------------------------
// Upstream Tour.stories.tsx (steps/activeId API) — ported verbatim below.
// ---------------------------------------------------------------------------

type AnyTarget = Ref<Element | null>;

function anyEl(target: AnyTarget) {
  return (instance: unknown) => {
    const exposed = (instance as {el?: unknown} | null)?.el;
    const unwrapped = isRef(exposed) ? exposed.value : exposed;
    if (unwrapped instanceof Element) {
      target.value = unwrapped;
      return;
    }
    target.value = instance instanceof Element ? instance : null;
  };
}

interface DemoOptions extends Partial<TourProps> {
  hasShareControl?: boolean;
  hasWelcomeStep?: boolean;
  isExportScrolledAway?: boolean;
  isExportBelowFold?: boolean;
  startsOpen?: boolean;
  hasLongText?: boolean;
  sharePreparationMs?: number;
  containerWidth?: number;
  hasSaveTooltip?: boolean;
  hasBody?: boolean;
}

function demoRender(options: DemoOptions) {
  const {
    hasShareControl = true,
    hasWelcomeStep = false,
    isExportScrolledAway = false,
    isExportBelowFold = false,
    startsOpen = false,
    hasLongText = false,
    sharePreparationMs,
    containerWidth,
    hasSaveTooltip = false,
    hasBody = true,
    ...tourProps
  } = options;
  const saveRef = shallowRef<Element | null>(null);
  const shareRef = shallowRef<Element | null>(null);
  const exportRef = shallowRef<Element | null>(null);
  const activeId = ref<string | null>(startsOpen ? (hasWelcomeStep ? 'welcome' : 'save') : null);
  const lastEnd = ref('none');
  const saves = ref(0);
  const hasSave = ref(true);

  const allSteps: TourStepData[] = [
    ...(hasWelcomeStep
      ? [{id: 'welcome', title: 'Welcome', body: 'Three controls are new on this page.'} as TourStepData]
      : []),
    {
      id: 'save',
      anchorRef: saveRef,
      title: hasLongText
        ? 'Save your work to the cloud and to this device at the same time'
        : 'Save your work',
      body: hasLongText
        ? 'Changes save to the cloud as you type. A copy stays on this device, so you can keep working without a connection, and the two copies merge the next time you are online.'
        : 'Changes save to the cloud.',
    },
    {
      id: 'share',
      anchorRef: shareRef,
      title: 'Share it',
      body: 'Invite people from here.',
      showAction: sharePreparationMs == null
        ? undefined
        : async () => new Promise<void>(resolve => { setTimeout(resolve, sharePreparationMs); }),
    },
    {
      id: 'export',
      anchorRef: exportRef,
      title: 'Export',
      body: 'Download a copy.',
      placement: 'above',
    },
  ];
  const steps = hasBody ? allSteps : allSteps.map(item => ({...item, body: undefined}));

  const exportButton = () => h(Button, {ref: anyEl(exportRef), label: 'Export'});

  return () => h(VStack, {gap: 4, style: {width: containerWidth == null ? undefined : `${containerWidth}px`}}, {default: () => [
    h(HStack, {gap: 2, wrap: 'wrap'}, {default: () => [
      h(Button, {label: 'Start tour', variant: 'primary', onClick: () => { activeId.value = steps[0]?.id ?? null; }}),
      hasSave.value ? h(Button, {
        ref: anyEl(saveRef),
        label: 'Save',
        tooltip: hasSaveTooltip ? 'Saves your work' : undefined,
        onClick: () => { saves.value += 1; },
      }) : null,
      hasShareControl ? h(Button, {ref: anyEl(shareRef), label: 'Share'}) : null,
      !isExportScrolledAway && !isExportBelowFold ? exportButton() : null,
      h(Button, {
        label: hasSave.value ? 'Remove Save' : 'Restore Save',
        variant: 'ghost',
        onClick: () => { hasSave.value = !hasSave.value; },
      }),
    ]}),
    isExportScrolledAway ? h('div', {
      'data-testid': 'panel',
      style: {height: '160px', overflow: 'auto', border: '1px solid gray'},
    }, [
      h('div', {style: {height: '600px'}}),
      exportButton(),
      h('div', {style: {height: '200px'}}),
    ]) : null,
    h(Text, {type: 'supporting'}, {default: () => h('span', {'data-testid': 'tour-state'},
      `active: ${activeId.value ?? 'none'}; ended: ${lastEnd.value}; saves: ${saves.value}`)}),
    h(Button, {label: 'After the tour', variant: 'ghost'}),
    isExportBelowFold ? [
      h('div', {style: {height: '1600px'}}),
      exportButton(),
      h('div', {style: {height: '400px'}}),
    ] : null,
    h(Tour, {
      steps,
      activeId: activeId.value,
      onActiveIdChange: (id: string) => { activeId.value = id; },
      onEnd: (reason: TourEndReason) => {
        lastEnd.value = reason;
        activeId.value = null;
      },
      hasStepCount: true,
      ...tourProps,
    }),
  ]});
}

function upstreamFixture(name: string, setupStory: () => () => VNodeChild): Fixture {
  return {
    name,
    layout: 'fullscreen',
    view: defineComponent({
      name: `TourStory${name}`,
      setup() {
        const render = setupStory();
        return () => h('div', {style: {minHeight: '480px', padding: '32px'}}, [render()]);
      },
    }),
  };
}

const demo = (name: string, options: DemoOptions): Fixture => upstreamFixture(name, () => demoRender(options));

/** Settles after the next render is on the page. */
async function afterRender(): Promise<void> {
  return new Promise(resolve => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

function layersRender(hasBackdrop: boolean) {
  const openRef = shallowRef<Element | null>(null);
  const fieldRef = shallowRef<Element | null>(null);
  const filterRef = shallowRef<Element | null>(null);
  const activeId = ref<string | null>(null);
  const isDialogOpen = ref(false);
  const isPopoverOpen = ref(false);
  const applied = ref(0);
  const lastEnd = ref('none');

  const steps: TourStepData[] = [
    {
      id: 'open',
      anchorRef: openRef,
      title: 'Settings moved',
      body: 'They open in a dialog now.',
      showAction: async () => {
        isDialogOpen.value = false;
        isPopoverOpen.value = false;
        await afterRender();
      },
    },
    {
      id: 'field',
      anchorRef: fieldRef,
      title: 'Apply your changes',
      body: 'This control is inside the dialog.',
      showAction: async () => {
        isPopoverOpen.value = false;
        isDialogOpen.value = true;
        await afterRender();
      },
    },
    {
      id: 'filter',
      anchorRef: filterRef,
      title: 'Filter the list',
      body: 'This control is inside a popover.',
      showAction: async () => {
        isDialogOpen.value = false;
        isPopoverOpen.value = true;
        await afterRender();
      },
    },
  ];

  return () => h(VStack, {gap: 4}, {default: () => [
    h(HStack, {gap: 2}, {default: () => [
      h(Button, {label: 'Start tour', variant: 'primary', onClick: () => { activeId.value = 'open'; }}),
      h(Button, {ref: anyEl(openRef), label: 'Open settings', onClick: () => { isDialogOpen.value = true; }}),
      h(Popover, {
        label: 'Filters',
        isOpen: isPopoverOpen.value,
        onOpenChange: (open: boolean) => { isPopoverOpen.value = open; },
        hasLightDismiss: false,
      }, {
        default: () => h(Button, {label: 'Filters'}),
        content: () => h(Button, {
          ref: anyEl(filterRef),
          label: 'Status',
          onClick: () => { applied.value += 1; },
        }),
      }),
    ]}),
    h(Text, {type: 'supporting'}, {default: () => h('span', {'data-testid': 'tour-state'},
      `active: ${activeId.value ?? 'none'}; ended: ${lastEnd.value}; applied: ${applied.value}`)}),
    h(Dialog, {isOpen: isDialogOpen.value, onOpenChange: (open: boolean) => { isDialogOpen.value = open; }}, {
      default: () => h(Layout, {
        header: h(DialogHeader, {title: 'Settings', onOpenChange: (open: boolean) => { isDialogOpen.value = open; }}),
        content: h(LayoutContent, {}, {default: () => h(HStack, {gap: 2}, {default: () => [
          h(Button, {ref: anyEl(fieldRef), label: 'Apply', onClick: () => { applied.value += 1; }}),
          h(Button, {label: 'Reset', variant: 'ghost'}),
        ]})}),
      }),
    }),
    h(Tour, {
      steps,
      activeId: activeId.value,
      onActiveIdChange: (id: string) => { activeId.value = id; },
      onEnd: (reason: TourEndReason) => {
        lastEnd.value = reason;
        activeId.value = null;
      },
      hasStepCount: true,
      hasBackdrop,
    }),
  ]});
}

const violetTheme = defineTheme({
  name: 'tour-violet-demo',
  tokens: {
    '--color-accent': ['#6D28D9', '#C4B5FD'],
  },
});

function menuRender() {
  const filtersRef = shallowRef<Element | null>(null);
  const activeId = ref<string | null>(null);
  const lastEnd = ref('none');
  const renderTrigger = ({ref: triggerRef, ...triggerProps}: DropdownMenuTriggerProps & {ref?: unknown}) => h(Button, {
    label: 'Filters',
    ...triggerProps,
    ref: (instance: unknown) => {
      const exposed = (instance as {el?: unknown} | null)?.el;
      const unwrapped = isRef(exposed) ? exposed.value : exposed;
      const element = unwrapped instanceof Element ? unwrapped : instance instanceof Element ? instance : null;
      filtersRef.value = element;
      if (typeof triggerRef === 'function') {
        (triggerRef as (el: Element | null) => void)(element);
      }
    },
  });
  return () => h(VStack, {gap: 4}, {default: () => [
    h(HStack, {gap: 2}, {default: () => [
      h(Button, {label: 'Start tour', variant: 'primary', onClick: () => { activeId.value = 'filters'; }}),
      h(DropdownMenu, {
        renderTrigger,
        items: [{label: 'Status'}, {label: 'Owner'}],
      }),
      h(Button, {label: 'After the tour', variant: 'ghost'}),
    ]}),
    h(Text, {type: 'supporting'}, {default: () => h('span', {'data-testid': 'tour-state'},
      `active: ${activeId.value ?? 'none'}; ended: ${lastEnd.value}`)}),
    h(Tour, {
      steps: [{
        id: 'filters',
        anchorRef: filtersRef,
        title: 'Filter the list',
        body: 'Open the menu to pick a filter.',
      }],
      activeId: activeId.value,
      onActiveIdChange: (id: string) => { activeId.value = id; },
      onEnd: (reason: TourEndReason) => {
        lastEnd.value = reason;
        activeId.value = null;
      },
    }),
  ]});
}

const SIBLING_ANCHORS = [
  'group-first',
  'group-middle',
  'group-last',
  'toolbar-first',
  'input-first',
  'input-second',
  'tab-first',
  'tab-second',
  'item-first',
  'item-second',
  'cell-first',
  'cell-second',
] as const;

type SiblingAnchor = (typeof SIBLING_ANCHORS)[number];

function siblingsRender() {
  const anchors: Partial<Record<SiblingAnchor, Element | null>> = {};
  const attach = (name: SiblingAnchor) => (instance: unknown) => {
    const exposed = (instance as {el?: unknown} | null)?.el;
    const unwrapped = isRef(exposed) ? exposed.value : exposed;
    anchors[name] = unwrapped instanceof Element ? unwrapped : instance instanceof Element ? instance : null;
  };
  const activeId = ref<string | null>(null);
  const tab = ref('home');
  const amount = ref('');
  const search = ref('');

  const steps: TourStepData[] = SIBLING_ANCHORS.map(name => ({
    id: name,
    anchorRef: {
      get current() {
        return anchors[name] ?? null;
      },
    },
    title: name,
  }));

  return () => h(VStack, {gap: 4}, {default: () => [
    h(HStack, {gap: 2}, {default: () => [
      h(Button, {label: 'Start tour', variant: 'primary', onClick: () => { activeId.value = SIBLING_ANCHORS[0]; }}),
    ]}),
    h('div', {'data-testid': 'siblings'}, [
      h(VStack, {gap: 4}, {default: () => [
        h(ButtonGroup, {label: 'Clipboard'}, {default: () => [
          h(Button, {label: 'Copy', ref: attach('group-first')}),
          h(Button, {label: 'Cut', ref: attach('group-middle')}),
          h(Button, {label: 'Paste', ref: attach('group-last')}),
        ]}),
        h(Toolbar, {
          label: 'Document',
          startContent: h(Button, {label: 'Back', ref: attach('toolbar-first')}),
          endContent: h(Button, {label: 'Publish', variant: 'primary'}),
        }),
        h(InputGroup, {label: 'Search'}, {default: () => [
          h(TextInput, {
            ref: attach('input-first'),
            label: 'Query',
            isLabelHidden: true,
            value: search.value,
            onChange: (value: string) => { search.value = value; },
          }),
          h(Button, {label: 'Go'}),
        ]}),
        h(InputGroup, {label: 'Price'}, {default: () => [
          h(InputGroupText, {}, {default: () => '$'}),
          h(TextInput, {
            ref: attach('input-second'),
            label: 'Amount',
            isLabelHidden: true,
            value: amount.value,
            onChange: (value: string) => { amount.value = value; },
          }),
        ]}),
        h(TabList, {value: tab.value, onChange: (value: string) => { tab.value = value; }}, {default: () => [
          h(Tab, {value: 'home', label: 'Home', ref: attach('tab-first')}),
          h(Tab, {value: 'projects', label: 'Projects', ref: attach('tab-second')}),
          h(Tab, {value: 'settings', label: 'Settings'}),
        ]}),
        h(List, {hasDividers: true}, {default: () => [
          h(ListItem, {label: 'Notifications', ref: attach('item-first')}),
          h(ListItem, {label: 'Privacy', ref: attach('item-second')}),
          h(ListItem, {label: 'Security'}),
        ]}),
        h('table', [
          h('tbody', [
            h('tr', [
              h('td', {ref: attach('cell-first')}, 'Name'),
              h('td', {ref: attach('cell-second')}, 'Owner'),
              h('td', 'Updated'),
            ]),
          ]),
        ]),
      ]}),
    ]),
    h(Button, {label: 'After the tour', variant: 'ghost'}),
    h(Tour, {
      steps,
      activeId: activeId.value,
      onActiveIdChange: (id: string) => { activeId.value = id; },
      onEnd: () => { activeId.value = null; },
      hasStepCount: true,
    }),
  ]});
}

function cardRender() {
  const cardRef = shallowRef<Element | null>(null);
  const refreshRef = shallowRef<Element | null>(null);
  const activeId = ref<string | null>(null);
  const lastEnd = ref('none');
  const refreshes = ref(0);

  const steps: TourStepData[] = [
    {
      id: 'revenue',
      anchorRef: cardRef,
      title: 'Your revenue',
      body: 'Totals for the quarter, updated daily.',
    },
    {
      id: 'refresh',
      anchorRef: refreshRef,
      title: 'Refresh it',
      body: 'Press Refresh to try it. The tour stays open.',
    },
  ];

  return () => h(VStack, {gap: 4}, {default: () => [
    h(HStack, {gap: 2}, {default: () => [
      h(Button, {label: 'Start tour', variant: 'primary', onClick: () => { activeId.value = 'revenue'; }}),
    ]}),
    h('div', {'data-testid': 'card', style: {width: '240px'}}, [
      h(Card, {ref: anyEl(cardRef), padding: 4}, {default: () => h(VStack, {gap: 1}, {default: () => [
        h(Heading, {level: 4}, {default: () => 'Revenue'}),
        h(Text, {type: 'body'}, {default: () => '$1.2M this quarter'}),
      ]})}),
    ]),
    h(HStack, {gap: 2}, {default: () => [
      h(Button, {ref: anyEl(refreshRef), label: 'Refresh', onClick: () => { refreshes.value += 1; }}),
    ]}),
    h(Text, {type: 'supporting'}, {default: () => h('span', {'data-testid': 'tour-state'},
      `active: ${activeId.value ?? 'none'}; ended: ${lastEnd.value}; refreshes: ${refreshes.value}`)}),
    h(Button, {label: 'After the tour', variant: 'ghost'}),
    h(Tour, {
      steps,
      activeId: activeId.value,
      onActiveIdChange: (id: string) => { activeId.value = id; },
      onEnd: (reason: TourEndReason) => {
        lastEnd.value = reason;
        activeId.value = null;
      },
      hasStepCount: true,
    }),
  ]});
}

const upstreamStories: readonly Fixture[] = [
  demo('Default', {hasSkipButton: true}),
  demo('AnchorWithTooltip', {hasSkipButton: true, hasSaveTooltip: true}),
  demo('WithBackdrop', {hasBackdrop: true}),
  demo('CenteredStep', {hasWelcomeStep: true}),
  demo('MissingAnchor', {hasShareControl: false}),
  demo('MissingAnchorSkipped', {hasShareControl: false, missingAnchorBehavior: 'skipStep'}),
  demo('ScrolledAnchor', {isExportScrolledAway: true}),
  demo('ScrolledAnchorWithBackdrop', {isExportScrolledAway: true, hasBackdrop: true}),
  demo('AnchorBelowFold', {isExportBelowFold: true}),
  demo('Open', {startsOpen: true, hasSkipButton: true}),
  demo('LongText', {
    hasLongText: true, hasSkipButton: true,
    nextLabel: 'Continue to the next step',
    skipLabel: 'Skip the rest',
  }),
  demo('NarrowContainer', {hasLongText: true, hasSkipButton: true, containerWidth: 288}),
  demo('PreparedStep', {sharePreparationMs: 1500}),
  demo('MissingAnchorEndsTour', {hasShareControl: false, missingAnchorBehavior: 'endTour'}),
  demo('TitleOnly', {hasBody: false, hasSkipButton: true}),
  upstreamFixture('CardAnchor', () => cardRender()),
  upstreamFixture('InsideLayers', () => layersRender(false)),
  upstreamFixture('InsideLayersWithBackdrop', () => layersRender(true)),
  upstreamFixture('ScopedTheme', () => {
    const render = demoRender({startsOpen: true});
    return () => h(Theme, {theme: violetTheme, mode: 'light'}, {default: render});
  }),
  upstreamFixture('AnchorWithMenu', () => menuRender()),
  upstreamFixture('AnchorsAmongSiblings', () => siblingsRender()),
  fixture('Placement', props => {
    const targetRef = shallowRef<Element | null>(null);
    const activeId = ref<string | null>('target');
    return () => h(VStack, {gap: 4, align: 'center', justify: 'center', style: {minHeight: '460px'}}, {default: () => [
      h(Button, {ref: anyEl(targetRef), label: 'Target'}),
      activeId.value == null ? h(Button, {label: 'Show step', onClick: () => { activeId.value = 'target'; }}) : null,
      h(Tour, {
        steps: [{
          id: 'target',
          anchorRef: targetRef,
          title: 'Placed callout',
          body: `placement: ${props.placement}; alignment: ${props.alignment}`,
          placement: props.placement,
          alignment: props.alignment,
        }],
        activeId: activeId.value,
        onActiveIdChange: (id: string) => { activeId.value = id; },
        onEnd: () => { activeId.value = null; },
      }),
    ]});
  }, {props: {placement: 'below', alignment: 'start'},
    argOptions: {placement: ['above', 'below', 'start', 'end'], alignment: ['start', 'center', 'end']}}),
];

export default [...stories.filter(item => item.name !== 'ScopedTheme' && item.name !== 'Placement'), ...upstreamStories];
