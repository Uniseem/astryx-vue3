// Copyright (c) Meta Platforms, Inc. and affiliates.
//
// Vue ports of upstream docsite gallery showcases, batch 3: chat surfaces,
// table/list/pagination, and composite form controls. Compositions mirror the
// upstream TSX verbatim.

import {defineComponent, h, ref, type Component} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
  ChatMessageMetadata,
  ChatSystemMessage,
  ChatToolCalls,
} from '@syntrofic/core/Chat';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Collapsible, CollapsibleGroup} from '@syntrofic/core/Collapsible';
import {CommandPalette} from '@syntrofic/core/CommandPalette';
import {CommentPin} from '@syntrofic/core/CommentPin';
import {ComplexSelector} from '@syntrofic/core/ComplexSelector';
import {Field} from '@syntrofic/core/Field';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, Stack, VStack} from '@syntrofic/core/Layout';
import {List, ListItem} from '@syntrofic/core/List';
import {Pagination} from '@syntrofic/core/Pagination';
import {usePopover} from '@syntrofic/core/Popover';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Stepper, Step} from '@syntrofic/core/Stepper';
import {Table, proportional, pixel} from '@syntrofic/core/Table';
import {TabList, Tab} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {createStaticSource} from '@syntrofic/core/Typeahead';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Carousel} from '@syntrofic/core/Carousel';
import {RichTextEditor, RichTextEditorToolbar} from '@syntrofic/richtext';
import {ClipboardIcon, RefreshIcon, ThumbsDownIcon, ThumbsUpIcon} from './galleryIcons';

function showcase(name: string, setup: () => () => unknown) {
  return defineComponent({name: `Gallery${name}`, setup}) as Component;
}

// ---- AvatarGroupShowcase.tsx ----
const AVATAR_GROUP_USERS = [
  {name: 'Alex Daniels', key: 'alex'},
  {name: 'Ann Smith', key: 'ann'},
  {name: 'Carol Davis', key: 'carol'},
  {name: 'Gina Wilson', key: 'gina'},
  {name: 'Eve Park', key: 'eve'},
];
export const AvatarGroupShowcase = showcase('AvatarGroupShowcase', () => () =>
  h(Stack, {direction: 'vertical', gap: 8}, () => [
    h(Stack, {direction: 'vertical', gap: 3}, () => [
      h(Text, {type: 'supporting', color: 'secondary'}, () => 'Team members'),
      h(AvatarGroup, {size: 'lg'}, () =>
        AVATAR_GROUP_USERS.map(user => h(Avatar, {key: user.key, name: user.name})),
      ),
    ]),
    h(Stack, {direction: 'vertical', gap: 3}, () => [
      h(Text, {type: 'supporting', color: 'secondary'}, () => 'With overflow'),
      h(AvatarGroup, {size: 'lg'}, () => [
        ...AVATAR_GROUP_USERS.slice(0, 3).map(user => h(Avatar, {key: user.key, name: user.name})),
        h(AvatarGroupOverflow, {count: AVATAR_GROUP_USERS.length - 3}),
      ]),
    ]),
  ]),
);

// ---- CarouselShowcase.tsx ----
const CAROUSEL_ITEMS = [
  {title: 'Design', body: 'Create wireframes and prototypes.'},
  {title: 'Develop', body: 'Build components and pages.'},
  {title: 'Test', body: 'Write tests and fix bugs.'},
  {title: 'Deploy', body: 'Ship to production.'},
  {title: 'Monitor', body: 'Track performance and errors.'},
];
export const CarouselShowcase = showcase('CarouselShowcase', () => () =>
  h(Carousel, {
    gap: 2,
    hasSnap: true,
    hasButtons: false,
    label: 'Workflow steps',
    style: {maxWidth: '500px'},
  }, () =>
    CAROUSEL_ITEMS.map(item =>
      h(Card, {key: item.title, padding: 3, style: {minWidth: '200px'}}, () =>
        h(Stack, {direction: 'vertical', gap: 1}, () => [
          h(Heading, {level: 5}, () => item.title),
          h(Text, {type: 'supporting', color: 'secondary'}, () => item.body),
        ]),
      ),
    ),
  ),
);

// ---- ChatMessageShowcase.tsx ----
export const ChatMessageShowcase = showcase('ChatMessageShowcase', () => () =>
  h(ChatMessageList, {style: {maxWidth: '600px'}}, () => [
    h(ChatMessage, {sender: 'user'}, () => [
      h(ChatMessageBubble, {group: 'first'}, () => 'I just pushed the refactored auth module.'),
      h(ChatMessageBubble, {
        group: 'last',
      }, {
        default: () => 'Can you review the token validation changes?',
        metadata: () => h(ChatMessageMetadata, {
          status: 'read',
        }, {
          timestamp: () => h(Timestamp, {value: '2026-04-28T14:30:00', format: 'time'}),
        }),
      }),
    ]),
    h(ChatMessage, {sender: 'assistant'}, () =>
      h(ChatMessageBubble, {variant: 'ghost'}, {
        default: () =>
          'Looks good — the refresh token rotation is solid and the error handling covers all the edge cases. Ship it.',
        metadata: () => h(ChatMessageMetadata, null, {
          timestamp: () => h(Timestamp, {value: '2026-04-28T14:31:00', format: 'time'}),
          footer: () => h(Text, {type: 'supporting', color: 'secondary'}, () => 'Claude Opus 4.6'),
        }),
      }),
    ),
  ]),
);

// ---- ChatMessageMetadataShowcase.tsx ----
const METADATA_MESSAGE = 'The canary at 11:42 AM caused a memory spike. Rolled back at 11:58 AM.';
export const ChatMessageMetadataShowcase = showcase('ChatMessageMetadataShowcase', () => () =>
  h(VStack, {style: {maxWidth: '600px'}}, () =>
    h(ChatMessageList, null, () => [
      h(ChatMessage, {sender: 'assistant'}, () =>
        h(ChatMessageBubble, null, {
          default: () => 'Sorry, something went wrong on my end.',
          metadata: () => h(ChatMessageMetadata, {status: 'error'}, {
            timestamp: () => h(Timestamp, {value: '2026-03-15T14:30:00', format: 'time'}),
            footer: () => h(HStack, {gap: 1}, () =>
              h(Button, {
                label: 'Retry', variant: 'ghost', size: 'sm', isIconOnly: true,
                onClick: () => {},
              }, {icon: () => h(Icon, {icon: RefreshIcon, size: 'sm'})}),
            ),
          }),
        }),
      ),
      h(ChatMessage, {sender: 'user'}, () =>
        h(ChatMessageBubble, null, {
          default: () => 'No worries — try again with just the last 24 hours of logs.',
          metadata: () => h(ChatMessageMetadata, {status: 'read'}, {
            timestamp: () => h(Timestamp, {value: '2026-03-15T14:31:00', format: 'time'}),
          }),
        }),
      ),
      h(ChatMessage, {sender: 'assistant'}, () =>
        h(ChatMessageBubble, null, {
          default: () => METADATA_MESSAGE,
          metadata: () => h(ChatMessageMetadata, null, {
            timestamp: () => h(Timestamp, {value: '2026-03-15T14:32:00', format: 'time'}),
            footer: () => h(HStack, {gap: 1}, () => [
              h(Button, {
                label: 'Copy', variant: 'ghost', size: 'sm', isIconOnly: true,
                onClick: () => {},
              }, {icon: () => h(Icon, {icon: ClipboardIcon, size: 'sm'})}),
              h(Button, {
                label: 'Retry', variant: 'ghost', size: 'sm', isIconOnly: true,
                onClick: () => {},
              }, {icon: () => h(Icon, {icon: RefreshIcon, size: 'sm'})}),
              h(Button, {
                label: 'Good response', variant: 'ghost', size: 'sm', isIconOnly: true,
                onClick: () => {},
              }, {icon: () => h(Icon, {icon: ThumbsUpIcon, size: 'sm'})}),
              h(Button, {
                label: 'Bad response', variant: 'ghost', size: 'sm', isIconOnly: true,
                onClick: () => {},
              }, {icon: () => h(Icon, {icon: ThumbsDownIcon, size: 'sm'})}),
              h(Text, {type: 'supporting', color: 'secondary'}, () => 'Claude Opus 4.6'),
            ]),
          }),
        }),
      ),
    ]),
  ),
);

// ---- ChatSystemMessageShowcase.tsx ----
export const ChatSystemMessageShowcase = showcase('ChatSystemMessageShowcase', () => () =>
  h(ChatMessageList, null, () => [
    h(ChatSystemMessage, {variant: 'divider'}, () => 'March 15, 2026'),
    h(ChatSystemMessage, null, () => 'Alex joined the conversation'),
    h(ChatSystemMessage, null, () => 'Agent is thinking…'),
    h(ChatSystemMessage, {variant: 'divider'}, () => 'Today'),
    h(ChatSystemMessage, null, () => 'Conversation marked as resolved'),
  ]),
);

// ---- ChatToolCallsShowcase.tsx ----
export const ChatToolCallsShowcase = showcase('ChatToolCallsShowcase', () => () =>
  h(ChatToolCalls, {
    defaultIsExpanded: true,
    calls: [
      {name: 'bash', target: 'git diff --stat', status: 'complete', duration: '340ms'},
      {name: 'read', target: 'src/utils/formatDate.ts', status: 'complete', duration: '45ms'},
      {
        name: 'edit', target: 'src/utils/formatDate.ts', status: 'complete',
        duration: '120ms', additions: 12, deletions: 3,
      },
    ],
  }),
);

// ---- CodeBlockShowcase.tsx ----
const CODE_BLOCK_SOURCE = `import {useState, useEffect} from 'react';

export function useUser(id: string) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch(\`/api/users/\${id}\`)
      .then(res => res.json())
      .then(setUser);
  }, [id]);

  return user;
}`;
export const CodeBlockShowcase = showcase('CodeBlockShowcase', () => () =>
  h(CodeBlock, {
    code: CODE_BLOCK_SOURCE,
    language: 'typescript',
    title: 'useUser.ts',
    hasLineNumbers: true,
    hasCopyButton: true,
  }),
);

// ---- CollapsibleShowcase.tsx ----
export const CollapsibleShowcase = showcase('CollapsibleShowcase', () => () =>
  h(Card, {width: 420, maxWidth: '100%'}, () =>
    h(CollapsibleGroup, {type: 'single', defaultValue: 'notifications'}, () =>
      h(Stack, {gap: 4}, () => [
        h(Collapsible, {value: 'general'}, {
          trigger: () => h(Text, {type: 'body', weight: 'semibold'}, () => 'General'),
          default: () => h(Text, {type: 'body', color: 'secondary'}, () =>
            'Display name, language, and time zone. Time zone drives every date shown in the product, including scheduled reports.',
          ),
        }),
        h(Collapsible, {value: 'notifications'}, {
          trigger: () => h(Text, {type: 'body', weight: 'semibold'}, () => 'Notifications'),
          default: () => h(Stack, {gap: 2}, () => [
            h(Text, {type: 'body', color: 'secondary'}, () =>
              'Choose which email and push notifications you receive. Mentions and direct messages are always delivered — everything else can be turned off or batched into a daily digest.',
            ),
            h(Text, {type: 'body', color: 'secondary'}, () =>
              'Quiet hours pause push notifications overnight in your local time zone without affecting email.',
            ),
          ]),
        }),
        h(Collapsible, {value: 'privacy'}, {
          trigger: () => h(Text, {type: 'body', weight: 'semibold'}, () => 'Privacy'),
          default: () => h(Text, {type: 'body', color: 'secondary'}, () =>
            'Control who can see your profile and activity, and whether your workspace appears in search for people outside your organization.',
          ),
        }),
      ]),
    ),
  ),
);

// ---- CommandPaletteShowcase.tsx ----
export const CommandPaletteShowcase = showcase('CommandPaletteShowcase', () => {
  const source = createStaticSource([
    {id: 'home', label: 'Home'},
    {id: 'settings', label: 'Settings'},
    {id: 'profile', label: 'Profile'},
    {id: 'dashboard', label: 'Dashboard'},
    {id: 'help', label: 'Help'},
  ]);
  return () =>
    h(CommandPalette, {
      isOpen: true,
      isInline: true,
      onOpenChange: () => {},
      searchSource: source,
    });
});

// ---- CommentPinShowcase.tsx ----
const PIN_AMI = {id: 'ami', name: 'Ami Pena', src: '/template-assets/DATA-Ami-Pena.png'};
const PIN_DREW = {id: 'drew', name: 'Drew Young', src: '/template-assets/DATA-Drew-Young.png'};
const PIN_NAM = {id: 'nam', name: 'Nam Tran', src: '/template-assets/DATA-Nam-Tran.png'};
const PIN_JIHOO = {id: 'jihoo', name: 'Jihoo Song', src: '/template-assets/DATA-Jihoo-Song.png'};
export const CommentPinShowcase = showcase('CommentPinShowcase', () => {
  const groupThread = usePopover({dialogLabel: '5 comments, 2 unread'});
  const singleThread = usePopover({dialogLabel: 'Comment from Nam Tran'});
  return () =>
    h(VStack, {gap: 3, width: '100%'}, () => [
      h(Text, {as: 'h3', type: 'display-3', weight: 'bold'}, () => 'Spring campaign photo'),
      h(Card, {padding: 0}, () =>
        h(VStack, {style: {position: 'relative'}}, () => [
          h(AspectRatio, {ratio: 16 / 9, fit: 'cover'}, () =>
            h('img', {
              src: '/template-assets/light-working-horizontal-1.png',
              alt: 'A person writing on a tablet at a wooden table',
            }),
          ),
          h(CommentPin, {
            label: 'Open 5 comments from Ami, Drew, and 2 others, 2 unread',
            participants: [PIN_AMI, PIN_DREW, PIN_NAM, PIN_JIHOO],
            threadCount: 5,
            unreadCount: 2,
            isHighlighted: groupThread.isOpen,
            ref: groupThread.triggerRef,
            onClick: groupThread.toggle,
            ...groupThread.triggerProps,
            style: {
              position: 'absolute',
              transform: 'translateY(-100%)',
              left: '34%',
              top: '38%',
            },
          }),
          groupThread.render(
            h(Text, {type: 'body'}, () => 'Ami, Drew and 2 others left 5 comments on the lighting.'),
            {placement: 'below', alignment: 'start'},
          ),
          h(CommentPin, {
            label: 'Open comment from Nam',
            participants: [PIN_NAM],
            isHighlighted: singleThread.isOpen,
            ref: singleThread.triggerRef,
            onClick: singleThread.toggle,
            ...singleThread.triggerProps,
            style: {
              position: 'absolute',
              transform: 'translateY(-100%)',
              left: '68%',
              top: '70%',
            },
          }),
          singleThread.render(
            h(Text, {type: 'body'}, () => 'Nam: crop the right edge a little.'),
            {placement: 'below', alignment: 'start'},
          ),
        ]),
      ),
    ]);
});

// ---- ComplexSelectorShowcase.tsx ----
type Fruit = 'Apple' | 'Pear' | 'Peach' | 'Plum';
type Ripeness = 'Crisp' | 'Tender' | 'Juicy' | 'Peak';
const FRUITS: Array<{id: Fruit; emoji: string; description: string}> = [
  {id: 'Apple', emoji: '🍎', description: 'Bright and balanced'},
  {id: 'Pear', emoji: '🍐', description: 'Soft floral sweetness'},
  {id: 'Peach', emoji: '🍑', description: 'Round summer flavor'},
  {id: 'Plum', emoji: '🟣', description: 'Jammy and tart'},
];
const RIPENESS_LEVELS: Array<{id: Ripeness; shortLabel: string; description: string}> = [
  {id: 'Crisp', shortLabel: 'C', description: 'Snappy bite'},
  {id: 'Tender', shortLabel: 'T', description: 'Easy bite'},
  {id: 'Juicy', shortLabel: 'J', description: 'Full juice'},
  {id: 'Peak', shortLabel: 'P', description: 'Most intense'},
];
export const ComplexSelectorShowcase = showcase('ComplexSelectorShowcase', () => {
  const value = ref<{fruit: Fruit; ripeness: Ripeness}>({fruit: 'Apple', ripeness: 'Juicy'});
  return () =>
    h(ComplexSelector, {
      label: 'Fruit blend',
      description: 'Choose a fruit and ripeness in one control. Arrow keys move across the grid.',
      value: value.value,
      onChange: (next: {fruit: Fruit; ripeness: Ripeness}) => { value.value = next; },
      triggerLabel: `${value.value.fruit} · ${value.value.ripeness}`,
      controlStyle: {width: '280px'},
    }, {
      default: ({value: selected, onChange, close}: {
        value: {fruit: Fruit; ripeness: Ripeness};
        onChange: (next: {fruit: Fruit; ripeness: Ripeness}) => void;
        close: () => void;
      }) =>
        h('div', {
          role: 'grid',
          'aria-label': 'Fruit ripeness choices',
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-1)',
            minWidth: '280px',
          },
        }, FRUITS.map(fruit =>
          h('div', {
            key: fruit.id,
            role: 'row',
            style: {
              display: 'grid',
              gridTemplateColumns: 'minmax(150px, 1fr) repeat(4, 44px)',
              alignItems: 'center',
              columnGap: 'var(--spacing-1)',
            },
          }, [
            h('div', {
              role: 'rowheader',
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-2)',
                textAlign: 'start',
                minWidth: 0,
              },
            }, [
              h('span', {'aria-hidden': 'true', style: {fontSize: '18px', flexShrink: 0}}, fruit.emoji),
              h('span', {style: {display: 'flex', flexDirection: 'column', minWidth: 0}}, [
                h(Text, {type: 'body'}, () => fruit.id),
                h(Text, {type: 'supporting', color: 'secondary'}, () => fruit.description),
              ]),
            ]),
            ...RIPENESS_LEVELS.map(level => {
              const isSelected = selected.fruit === fruit.id && selected.ripeness === level.id;
              return h('button', {
                key: `${fruit.id}-${level.id}`,
                type: 'button',
                role: 'gridcell',
                'aria-label': `${fruit.id}, ${level.id}: ${level.description}`,
                'aria-selected': isSelected || undefined,
                tabIndex: isSelected ? 0 : -1,
                onClick: () => {
                  onChange({fruit: fruit.id, ripeness: level.id});
                  close();
                },
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '36px',
                  borderWidth: 'var(--border-width)',
                  borderStyle: 'solid',
                  borderColor: isSelected ? 'var(--color-accent)' : 'var(--color-border)',
                  borderRadius: 'var(--radius-container)',
                  backgroundColor: isSelected ? 'var(--color-accent)' : 'var(--color-background-card)',
                  color: isSelected ? 'var(--color-on-accent)' : 'var(--color-text-secondary)',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                },
              }, level.shortLabel);
            }),
          ]),
        )),
    });
});

// ---- FieldShowcase.tsx ----
export const FieldShowcase = showcase('FieldShowcase', () => {
  const email = ref('');
  return () => {
    const isInvalid = email.value.length > 0 && !email.value.includes('@');
    const status = isInvalid ? {type: 'error' as const, message: 'Enter a valid email address.'} : undefined;
    return h(Stack, {direction: 'vertical', gap: 3, width: 320}, () =>
      h(Field, {
        label: 'Email',
        inputID: 'field-email',
        description: 'We will never share your email.',
        isRequired: true,
        status,
        statusVariant: 'detached',
      }, () =>
        h('input', {
          id: 'field-email',
          type: 'email',
          required: true,
          'aria-describedby': isInvalid ? 'field-email-desc field-email-status' : 'field-email-desc',
          'aria-invalid': isInvalid || undefined,
          value: email.value,
          onInput: (event: Event) => { email.value = (event.target as HTMLInputElement).value; },
          placeholder: 'you@example.com',
          style: {
            borderWidth: 'var(--border-width)',
            borderStyle: 'solid',
            borderColor: 'var(--color-border-control)',
            borderRadius: 'var(--radius-element)',
            paddingBlock: 'var(--spacing-2)',
            paddingInline: 'var(--spacing-3)',
            backgroundColor: 'transparent',
            color: 'inherit',
          },
        }),
      ),
    );
  };
});

// ---- ListShowcase.tsx ----
export const ListShowcase = showcase('ListShowcase', () => () =>
  h(List, null, () => [
    h(ListItem, {label: 'Notifications', description: 'Manage your alerts'}),
    h(ListItem, {label: 'Privacy', description: 'Control your data'}),
    h(ListItem, {label: 'Security', description: 'Password and 2FA'}),
  ]),
);

// ---- PaginationVariants.tsx ----
export const PaginationVariants = showcase('PaginationVariants', () => {
  const pagesPage = ref(3);
  const countPage = ref(2);
  const compactPage = ref(5);
  const dotsPage = ref(3);
  return () =>
    h(Stack, {direction: 'vertical', gap: 5, hAlign: 'center', style: {width: '100%'}}, () => [
      h(Pagination, {
        label: 'Dots pagination', variant: 'dots', page: dotsPage.value, totalPages: 8,
        onChange: (next: number) => { dotsPage.value = next; },
      }),
      h(Pagination, {
        label: 'Compact pagination', variant: 'compact', page: compactPage.value, totalPages: 10,
        onChange: (next: number) => { compactPage.value = next; },
      }),
      h(Pagination, {
        label: 'Count pagination', variant: 'count', page: countPage.value,
        totalItems: 200, pageSize: 20,
        onChange: (next: number) => { countPage.value = next; },
      }),
      h(Pagination, {
        label: 'Pages pagination', variant: 'pages', page: pagesPage.value,
        totalItems: 200, pageSize: 10,
        onChange: (next: number) => { pagesPage.value = next; },
      }),
    ]);
});

// ---- RichTextEditorShowcase.tsx ----
export const RichTextEditorShowcase = showcase('RichTextEditorShowcase', () => () =>
  h('div', {style: {width: '480px', maxWidth: '100%'}},
    h(RichTextEditor, {
      label: 'Release notes',
      description: 'Capture formatted context for your team.',
      placeholder: 'Write an update…',
      minHeight: 112,
    }, {toolbar: () => h(RichTextEditorToolbar)}),
  ),
);

// ---- ScrollableAreaShowcase.tsx ----
const SCROLLABLE_SECTIONS = [
  {
    label: 'Recently opened',
    files: [
      {id: 'brief', title: 'Q3 launch brief', meta: 'Edited 2 days ago'},
      {id: 'pricing', title: 'Pricing rework', meta: 'Edited 3 days ago'},
      {id: 'onboarding', title: 'Onboarding flow v4', meta: 'Edited 4 days ago'},
      {id: 'macros', title: 'Support macros', meta: 'Edited last week'},
    ],
  },
  {
    label: 'Shared with you',
    files: [
      {id: 'brand', title: 'Brand refresh', meta: 'Priya Raman'},
      {id: 'checkout', title: 'Checkout audit', meta: 'Tomas Lindqvist'},
      {id: 'partner', title: 'Partner deck', meta: 'Ines Okafor'},
      {id: 'research', title: 'Research synthesis', meta: 'Mei Watanabe'},
    ],
  },
  {
    label: 'Archived',
    files: [
      {id: 'roadmap', title: '2025 roadmap', meta: 'Archived in March'},
      {id: 'legacy', title: 'Legacy pricing', meta: 'Archived in March'},
      {id: 'kit', title: 'Old brand kit', meta: 'Archived in January'},
      {id: 'beta', title: 'Beta feedback', meta: 'Archived in January'},
    ],
  },
];
export const ScrollableAreaShowcase = showcase('ScrollableAreaShowcase', () => () =>
  h(Card, {width: 380, maxWidth: '100%', padding: 0}, () =>
    h(ScrollableArea, {
      axis: 'block', role: 'region', label: 'Workspace files', height: 300, padding: 4,
    }, () =>
      h(VStack, {gap: 4}, () => [
        h(VStack, {gap: 0.5}, () => [
          h(Heading, {level: 3}, () => 'Workspace files'),
          h(Text, {type: 'supporting'}, () => '12 files across 3 sections'),
        ]),
        ...SCROLLABLE_SECTIONS.map(section =>
          h(VStack, {key: section.label, gap: 2}, () => [
            h(Text, {type: 'label', color: 'secondary'}, () => section.label),
            h(Grid, {columns: 2, gap: 2}, () =>
              section.files.map(file =>
                h(Card, {key: file.id, variant: 'muted', padding: 3}, () =>
                  h(VStack, {gap: 1}, () => [
                    h(Text, {weight: 'medium', maxLines: 1}, () => file.title),
                    h(Text, {type: 'supporting', maxLines: 1}, () => file.meta),
                  ]),
                ),
              ),
            ),
          ]),
        ),
      ]),
    ),
  ),
);

// ---- StepperShowcase.tsx ----
export const StepperShowcase = showcase('StepperShowcase', () => {
  const active = ref(2);
  return () =>
    h('div', {style: {width: '100%', maxWidth: '640px'}},
      h(Stepper, {
        activeStep: active.value,
        orientation: 'horizontal',
        onStepClick: (index: number) => { active.value = index; },
      }, () => [
        h(Step, {step: 0, label: 'Cart'}),
        h(Step, {step: 1, label: 'Shipping'}),
        h(Step, {step: 2, label: 'Payment'}),
        h(Step, {step: 3, label: 'Review'}),
        h(Step, {step: 4, label: 'Confirm'}),
      ]),
    );
});

// ---- TableShowcase.tsx ----
const TABLE_USERS = [
  {id: '1', name: 'Alice Johnson', email: 'alice@example.com', role: 'Engineer', age: 30},
  {id: '2', name: 'Bob Smith', email: 'bob@example.com', role: 'Designer', age: 25},
  {id: '3', name: 'Charlie Brown', email: 'charlie@example.com', role: 'PM', age: 35},
];
const TABLE_COLUMNS = [
  {key: 'name', header: 'Name', width: proportional(1)},
  {key: 'email', header: 'Email', width: proportional(2)},
  {key: 'role', header: 'Role', width: proportional(1)},
  {key: 'age', header: 'Age', width: pixel(80)},
];
export const TableShowcase = showcase('TableShowcase', () => () =>
  h(Card, {width: 600, maxWidth: '100%'}, () =>
    h(Table, {data: TABLE_USERS, columns: TABLE_COLUMNS, idKey: 'id', hasHover: true}),
  ),
);

// ---- TabListShowcase.tsx ----
export const TabListShowcase = showcase('TabListShowcase', () => {
  const value = ref('home');
  return () =>
    h(TabList, {
      value: value.value,
      onChange: (next: string) => { value.value = next; },
    }, () => [
      h(Tab, {value: 'home', label: 'Home'}),
      h(Tab, {value: 'projects', label: 'Projects'}),
      h(Tab, {value: 'settings', label: 'Settings'}),
    ]);
});
