// Copyright (c) Meta Platforms, Inc. and affiliates.
//
// Vue ports of the upstream docsite gallery showcases
// (apps/docsite/src/generated/showcases/*.tsx @ f869ba66), batch 1:
// static feedback/content/layout primitives. Each composition mirrors the
// upstream TSX verbatim, including strings, props, and inline styles.

import {defineComponent, h, ref, type Component} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Avatar, AvatarStatusDot} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Blockquote} from '@syntrofic/core/Blockquote';
import {Breadcrumbs, BreadcrumbItem} from '@syntrofic/core/Breadcrumbs';
import {Button} from '@syntrofic/core/Button';
import {Calendar} from '@syntrofic/core/Calendar';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {Citation} from '@syntrofic/core/Citation';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Code} from '@syntrofic/core/CodeBlock';
import {Divider} from '@syntrofic/core/Divider';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {InfoTip} from '@syntrofic/core/InfoTip';
import {Kbd} from '@syntrofic/core/Kbd';
import {HStack, Stack, VStack} from '@syntrofic/core/Layout';
import {Markdown} from '@syntrofic/core/Markdown';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {Outline} from '@syntrofic/core/Outline';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Section} from '@syntrofic/core/Section';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {Spinner} from '@syntrofic/core/Spinner';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {Token} from '@syntrofic/core/Token';
import {TreeList} from '@syntrofic/core/TreeList';
import {CodeIcon, TagIcon} from '../../../templates/shared/templateIcons';
import {SearchIconOutline} from './galleryIcons';

function showcase(name: string, setup: () => () => unknown) {
  return defineComponent({name: `Gallery${name}`, setup}) as Component;
}

// ---- AspectRatioShowcase.tsx ----
const aspectRatioItems = [
  {ratio: 1, label: '1 : 1', src: '/template-assets/light-home-square-1.png', alt: '1:1 square'},
  {ratio: 4 / 3, label: '4 : 3', src: '/template-assets/illustrative-horizontal-1.png', alt: '4:3 standard'},
  {ratio: 16 / 9, label: '16 : 9', src: '/template-assets/light-scene-horizontal-1.png', alt: '16:9 widescreen'},
];
export const AspectRatioShowcase = showcase('AspectRatioShowcase', () => () =>
  h(HStack, {gap: 4, vAlign: 'start'}, () =>
    aspectRatioItems.map(({ratio, label, src, alt}) =>
      h(VStack, {key: label, gap: 2, hAlign: 'center'}, () => [
        h(AspectRatio, {
          ratio, fit: 'cover',
          style: {height: '120px', width: 'auto', borderRadius: 'var(--radius-container)'},
        }, () => h('img', {src, alt})),
        h(Text, {type: 'supporting', color: 'secondary'}, () => label),
      ]),
    ),
  ),
);

// ---- AvatarShowcase.tsx ----
export const AvatarShowcase = showcase('AvatarShowcase', () => () =>
  h(Stack, {direction: 'horizontal', gap: 4, vAlign: 'center', wrap: 'wrap'}, () => [
    h(Avatar, {
      src: '/template-assets/DATA-Ana-Thomas.png', name: 'Ana Thomas', size: 'xl',
    }, {status: () => h(AvatarStatusDot, {variant: 'success', label: 'Online'})}),
    h(Avatar, {src: '/template-assets/DATA-Drew-Young.png', name: 'Drew Young', size: 'xl'}),
    h(Avatar, {src: '/template-assets/DATA-Jihoo-Song.png', name: 'Jihoo Song', size: 'xl'}),
    h(Avatar, {
      src: '/template-assets/DATA-Nam-Tran.png', name: 'Nam Tran', size: 'xl',
    }, {status: () => h(AvatarStatusDot, {variant: 'error', label: 'Busy'})}),
  ]),
);

// ---- AvatarStatusDotShowcase.tsx ----
export const AvatarStatusDotShowcase = showcase('AvatarStatusDotShowcase', () => () =>
  h(HStack, {gap: 4, vAlign: 'center', wrap: 'wrap'}, () => [
    h(Avatar, {name: 'Online User', size: 'xl'}, {status: () => h(AvatarStatusDot, {variant: 'success', label: 'Online'})}),
    h(Avatar, {name: 'Away User', size: 'xl'}, {status: () => h(AvatarStatusDot, {variant: 'neutral', label: 'Away'})}),
    h(Avatar, {name: 'Busy User', size: 'xl'}, {status: () => h(AvatarStatusDot, {variant: 'error', label: 'Busy'})}),
  ]),
);

// ---- BadgeShowcase.tsx ----
export const BadgeShowcase = showcase('BadgeShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 4, hAlign: 'center'}, () => [
    h(Stack, {direction: 'horizontal', gap: 2, wrap: 'wrap'}, () =>
      (['neutral', 'info', 'success', 'warning', 'error'] as const).map(variant =>
        h(Badge, {key: variant, label: variant[0]!.toUpperCase() + variant.slice(1), variant}),
      ),
    ),
    h(Stack, {direction: 'horizontal', gap: 2, wrap: 'wrap'}, () =>
      (['blue', 'purple', 'pink', 'teal', 'orange'] as const).map(variant =>
        h(Badge, {key: variant, label: variant[0]!.toUpperCase() + variant.slice(1), variant}),
      ),
    ),
  ]),
);

// ---- BannerShowcase.tsx ----
export const BannerShowcase = showcase('BannerShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 3, style: {maxWidth: '800px'}}, () => [
    h(Banner, {status: 'info', title: 'A new software update is available.'}),
    h(Banner, {status: 'success', title: 'Your changes have been saved.'}),
    h(Banner, {
      status: 'warning', title: 'Your trial expires in 3 days.',
      description: 'Upgrade to keep access to all features.',
    }),
    h(Banner, {
      status: 'error', title: 'Payment failed.',
      description: 'Update your billing information to continue.',
    }),
  ]),
);

// ---- BlockquoteShowcase.tsx ----
export const BlockquoteShowcase = showcase('BlockquoteShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 4, style: {width: '500px', maxWidth: '100%'}}, () => [
    h(Blockquote, null, () => 'Design is not just what it looks like and feels like. Design is how it works.'),
    h(Blockquote, {cite: 'Steve Jobs'}, () => 'The people who are crazy enough to think they can change the world are the ones who do.'),
  ]),
);

// ---- BreadcrumbsShowcase.tsx ----
export const BreadcrumbsShowcase = showcase('BreadcrumbsShowcase', () => () =>
  h(Breadcrumbs, null, () => [
    h(BreadcrumbItem, {href: '/'}, () => 'Home'),
    h(BreadcrumbItem, {href: '/projects'}, () => 'Projects'),
    h(BreadcrumbItem, {isCurrent: true}, () => 'My Project'),
  ]),
);

// ---- CalendarShowcase.tsx ----
export const CalendarShowcase = showcase('CalendarShowcase', () => {
  const value = ref<string | undefined>('2026-04-15');
  return () => h(Calendar, {
    mode: 'single', value: value.value,
    onChange: (next: string | undefined) => { value.value = next; },
  });
});

// ---- CardShowcase.tsx ----
export const CardShowcase = showcase('CardShowcase', () => () =>
  h(Card, {width: 320}, () =>
    h(Stack, {direction: 'vertical', gap: 2}, () => [
      h(Heading, {level: 4}, () => 'Card title'),
      h(Text, {type: 'body', color: 'secondary'}, () =>
        'Cards group related content with a border and background. Use them for profiles, settings panels, or data summaries.'),
    ]),
  ),
);

// ---- CitationShowcase.tsx ----
export const CitationShowcase = showcase('CitationShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 6}, () => [
    h(Stack, {direction: 'vertical', gap: 2}, () => [
      h(Text, {type: 'supporting', color: 'secondary'}, () => 'Label variant'),
      h(Stack, {direction: 'horizontal', gap: 2, style: {flexWrap: 'wrap'}}, () => [
        h(Citation, {source: {title: 'React Documentation', url: 'https://react.dev'}, number: 1, variant: 'label'}),
        h(Citation, {
          source: {title: 'GitHub', url: 'https://github.com'}, number: 2, variant: 'label',
        }, {icon: () => h(Icon, {icon: CodeIcon, size: 'xsm'})}),
        h(Citation, {source: {title: 'Internal reference'}, number: 3, variant: 'label'}),
      ]),
    ]),
    h(Stack, {direction: 'vertical', gap: 2}, () => [
      h(Text, {type: 'supporting', color: 'secondary'}, () => 'Number variant'),
      h(Stack, {direction: 'horizontal', gap: 2}, () => [
        h(Citation, {source: {title: 'TypeScript Handbook', url: 'https://typescriptlang.org'}, number: 1, variant: 'number'}),
        h(Citation, {source: {title: 'MDN Web Docs', url: 'https://developer.mozilla.org'}, number: 2, variant: 'number'}),
        h(Citation, {source: {title: 'W3C Specification'}, number: 3, variant: 'number'}),
      ]),
    ]),
  ]),
);

// ---- ClickableCardShowcase.tsx ----
export const ClickableCardShowcase = showcase('ClickableCardShowcase', () => () =>
  h(ClickableCard, {label: 'Settings', href: '#', width: 320}, () =>
    h(Stack, {direction: 'vertical', gap: 2}, () => [
      h(Heading, {level: 4}, () => 'Settings'),
      h(Text, {type: 'body', color: 'secondary'}, () =>
        'Click anywhere on this card to navigate. Nested buttons and links work independently.'),
    ]),
  ),
);

// ---- CodeShowcase.tsx ----
export const CodeShowcase = showcase('CodeShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 3}, () => [
    h(Text, {type: 'body'}, () => [
      'Run ', h(Code, null, () => 'npm install @astryxdesign/core'), ' to add the package.',
    ]),
    h(Text, {type: 'body'}, () => [
      'Use the ', h(Code, null, () => 'variant'), ' prop to switch between ',
      h(Code, null, () => 'primary'), ', ', h(Code, null, () => 'secondary'),
      ', and ', h(Code, null, () => 'ghost'), ' styles.',
    ]),
  ]),
);

// ---- DividerShowcase.tsx ----
export const DividerShowcase = showcase('DividerShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 4, style: {width: '500px', maxWidth: '100%'}}, () => [
    h(Divider, {variant: 'subtle'}),
    h(Divider, {variant: 'strong'}),
    h(Divider, {label: 'or'}),
  ]),
);

// ---- EmptyStateShowcase.tsx ----
export const EmptyStateShowcase = showcase('EmptyStateShowcase', () => () =>
  h(EmptyState, {
    title: 'No results found',
    description: 'Try adjusting your search or filters to find what you need.',
  }, {
    icon: () => h(Icon, {icon: SearchIconOutline, size: 'lg'}),
    actions: () => h(Button, {
      label: 'Clear filters',
      variant: 'secondary',
      onClick: () => {},
    }),
  }),
);

// ---- GridShowcase.tsx ----
export const GridShowcase = showcase('GridShowcase', () => () =>
  h(Grid, {columns: 3, gap: 2, width: 400, maxWidth: '100%'}, () =>
    Array.from({length: 12}, (_, i) => h(Card, {key: i}, () => `Item ${i + 1}`)),
  ),
);

// ---- HeadingShowcase.tsx ----
export const HeadingShowcase = showcase('HeadingShowcase', () => () =>
  h(VStack, {gap: 2, hAlign: 'start'}, () =>
    ([1, 2, 3, 4, 5, 6] as const).map(level =>
      h(Heading, {key: level, level}, () => `Heading Level ${level}`),
    ),
  ),
);

// ---- IconShowcase.tsx ----
export const IconShowcase = showcase('IconShowcase', () => () =>
  h(Icon, {icon: 'search', color: 'primary', size: 'md'}),
);

// ---- InfoTipShowcase.tsx ----
export const InfoTipShowcase = showcase('InfoTipShowcase', () => () =>
  h(VStack, {gap: 1}, () => [
    h(HStack, {gap: 1, align: 'center'}, () => [
      h(Text, {type: 'label', color: 'secondary'}, () => 'Rolling average'),
      h(InfoTip, {content: '30-day rolling average, recomputed nightly.', label: 'About this metric'}),
    ]),
    h(Text, {type: 'display-3'}, () => '1,284'),
  ]),
);

// ---- KbdShowcase.tsx ----
export const KbdShowcase = showcase('KbdShowcase', () => () => h(Kbd, {keys: 'mod+k'}));

// ---- MarkdownShowcase.tsx ----
const markdownContent = [
  '# Markdown Demo',
  '',
  'Renders **markdown** with *design-system-consistent* styling.',
  '',
  '## Features',
  '',
  '- Headings mapped to the Astryx type scale',
  '- **Bold**, *italic*, and ~~strikethrough~~ text',
  '- [Links](https://example.com) with external detection',
  '',
  '> Block quote indented text',
].join('\n');
export const MarkdownShowcase = showcase('MarkdownShowcase', () => () =>
  h(Center, {width: 400, maxWidth: '100%'}, () => h(Markdown, null, () => markdownContent)),
);

// ---- MetadataListShowcase.tsx ----
export const MetadataListShowcase = showcase('MetadataListShowcase', () => () =>
  h(MetadataList, null, () => [
    h(MetadataListItem, {label: 'Name'}, () => 'MetadataList'),
    h(MetadataListItem, {label: 'Status'}, () => 'Active'),
    h(MetadataListItem, {label: 'Owner'}, () => 'Joey'),
  ]),
);

// ---- OutlineShowcase.tsx ----
const outlineItems = [
  {id: 'showcase-overview', label: 'Overview', level: 2},
  {id: 'showcase-installation', label: 'Installation', level: 2},
  {id: 'showcase-theming', label: 'Theming', level: 2},
  {id: 'showcase-tokens', label: 'Tokens', level: 3},
  {id: 'showcase-accessibility', label: 'Accessibility', level: 2},
];
export const OutlineShowcase = showcase('OutlineShowcase', () => () =>
  h('div', {style: {width: '240px'}}, [
    h(Outline, {items: outlineItems, activeId: 'showcase-theming'}),
  ]),
);

// ---- ProgressBarShowcase.tsx ----
export const ProgressBarShowcase = showcase('ProgressBarShowcase', () => () =>
  h(ProgressBar, {value: 60, label: 'Progress', style: {width: '300px'}}),
);

// ---- SectionVariants.tsx ----
export const SectionVariants = showcase('SectionVariants', () => () =>
  h(Stack, {direction: 'vertical', gap: 6}, () => [
    h(Section, {variant: 'section', padding: 5}, () =>
      h(Stack, {direction: 'vertical', gap: 1}, () => [
        h(Text, {type: 'body', weight: 'bold'}, () => 'Section'),
        h(Text, {type: 'supporting', color: 'secondary'}, () => 'White background.'),
      ]),
    ),
    h(Section, {variant: 'muted', padding: 5}, () =>
      h(Stack, {direction: 'vertical', gap: 1}, () => [
        h(Text, {type: 'body', weight: 'bold'}, () => 'Wash'),
        h(Text, {type: 'supporting', color: 'secondary'}, () => 'Gray background.'),
      ]),
    ),
    h(Stack, {direction: 'vertical'}, () =>
      h(Section, {variant: 'transparent', padding: 5}, () =>
        h(Stack, {direction: 'vertical', gap: 1}, () => [
          h(Text, {type: 'body', weight: 'bold'}, () => 'Transparent'),
          h(Text, {type: 'supporting', color: 'secondary'}, () => 'No background, shows the color behind it.'),
        ]),
      ),
    ),
  ]),
);

// ---- SkeletonShowcase.tsx ----
export const SkeletonShowcase = showcase('SkeletonShowcase', () => () =>
  h(VStack, {gap: 4, width: 300}, () => [
    h(HStack, {gap: 4, vAlign: 'center'}, () => [
      h(Skeleton, {width: 64, height: 64, radius: 'rounded', index: 0}),
      h(VStack, {gap: 2}, () => [
        h(Skeleton, {width: 160, height: 20, index: 1}),
        h(Skeleton, {width: 80, height: 16, index: 2}),
      ]),
    ]),
    h(VStack, {gap: 2}, () => [
      h(Skeleton, {width: '90%', height: 16, index: 3}),
      h(Skeleton, {width: '100%', height: 16, index: 4}),
      h(Skeleton, {width: '75%', height: 16, index: 5}),
    ]),
  ]),
);

// ---- SpinnerShowcase.tsx ----
export const SpinnerShowcase = showcase('SpinnerShowcase', () => () => h(Spinner, {size: 'lg'}));

// ---- StackDirections.tsx ----
export const StackDirections = showcase('StackDirections', () => () =>
  h(HStack, {gap: 10, hAlign: 'center', wrap: 'wrap'}, () => [
    h(HStack, {gap: 2, vAlign: 'center'}, () =>
      [0, 1, 2].map(i => h(Token, {key: i, label: 'Horizontal'})),
    ),
    h(VStack, {gap: 2}, () =>
      [0, 1, 2].map(i => h(Token, {key: i, label: 'Vertical'})),
    ),
  ]),
);

// ---- StatusDotShowcase.tsx ----
export const StatusDotShowcase = showcase('StatusDotShowcase', () => () =>
  h(HStack, {gap: 2, vAlign: 'center'}, () => [
    h(StatusDot, {variant: 'success', label: 'Positive'}),
    h(StatusDot, {variant: 'warning', label: 'Warning'}),
    h(StatusDot, {variant: 'error', label: 'Negative'}),
    h(StatusDot, {variant: 'accent', label: 'Info'}),
    h(StatusDot, {variant: 'neutral', label: 'Neutral'}),
  ]),
);

// ---- TextShowcase.tsx ----
export const TextShowcase = showcase('TextShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 2}, () => [
    h(Text, {type: 'body'}, () => 'Body: The bulk of content'),
    h(Text, {type: 'large'}, () => 'Large: Emphasized content'),
    h(Text, {type: 'label'}, () => 'Label: Form and chart labels'),
    h(Text, {type: 'supporting'}, () => 'Supporting: Helper text'),
    h(Text, {type: 'code'}, () => 'Code: const x = 42;'),
  ]),
);

// ---- TimestampShowcase.tsx ----
export const TimestampShowcase = showcase('TimestampShowcase', () => () =>
  h(Timestamp, {value: '2026-03-25T12:00:00Z', color: 'primary'}),
);

// ---- TokenShowcase.tsx ----
export const TokenShowcase = showcase('TokenShowcase', () => () =>
  h(Stack, {direction: 'horizontal', gap: 2, vAlign: 'center'}, () => [
    h(Token, {label: 'Default'}),
    h(Token, {label: 'Removable', color: 'blue', onRemove: () => {}}),
    h(Token, {label: 'Design', color: 'purple'}, {
      icon: () => h(Icon, {icon: TagIcon, size: 'sm', color: 'inherit'}),
    }),
  ]),
);

// ---- TopNavMegaMenuFeaturedCardShowcase.tsx ----
import {TopNavMegaMenuFeaturedCard} from '@syntrofic/core/TopNav';
export const TopNavMegaMenuFeaturedCardShowcase = showcase('TopNavMegaMenuFeaturedCardShowcase', () => () =>
  h(TopNavMegaMenuFeaturedCard, {
    title: 'Introducing v2.0',
    description: 'Our biggest release yet with new components, faster builds, and a refreshed design language.',
    linkLabel: 'Explore the release',
    linkHref: '#release',
  }),
);

// ---- TreeListShowcase.tsx ----
const noop = () => {};
const treeItems = [
  {
    id: 'src', label: 'src', isExpanded: true,
    children: [
      {
        id: 'components', label: 'components',
        children: [
          {id: 'button', label: 'Button.tsx', onClick: noop},
          {id: 'card', label: 'Card.tsx', onClick: noop},
          {id: 'list', label: 'List.tsx', onClick: noop},
        ],
      },
      {id: 'app', label: 'App.tsx', onClick: noop},
      {id: 'index', label: 'index.tsx', onClick: noop},
    ],
  },
  {
    id: 'public', label: 'public',
    children: [
      {id: 'favicon', label: 'favicon.ico', onClick: noop},
      {id: 'index-html', label: 'index.html', onClick: noop},
    ],
  },
  {id: 'pkg', label: 'package.json', onClick: noop},
  {id: 'readme', label: 'README.md', onClick: noop},
];
export const TreeListShowcase = showcase('TreeListShowcase', () => () =>
  h(TreeList, {items: treeItems}),
);
