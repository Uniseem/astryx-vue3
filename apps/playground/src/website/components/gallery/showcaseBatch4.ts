// Copyright (c) Meta Platforms, Inc. and affiliates.
//
// Vue ports of the upstream docsite gallery showcases
// (apps/docsite/src/generated/showcases/*.tsx @ f869ba66), batch 4:
// navigation shells, overlays, and overlay-adjacent utility tiles. Each
// composition mirrors the upstream TSX verbatim, including strings, props,
// and inline styles. Overlay components render their initial static state
// (trigger plus, where upstream uses isOpen/isInline, the open surface);
// the tiles are inert, so callbacks exist for fidelity but never fire.

import {defineComponent, h, ref, type Component, type PropType, type Ref} from 'vue';
import {createReorderable} from '@syntrofic/core';
import {AppShell} from '@syntrofic/core/AppShell';
import {useImperativeAlertDialog} from '@syntrofic/core/AlertDialog';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Avatar} from '@syntrofic/core/Avatar';
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Badge} from '@syntrofic/core/Badge';
import {BottomSheet as BottomSheetComponent} from '@syntrofic/core/BottomSheet';
// The core BottomSheet props are a standalone|switcher union whose `never`
// members confuse vue-tsc at h() call sites; the tiles only use the
// standalone form, so cast to a plain component once here.
const BottomSheet = BottomSheetComponent as Component;
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {Drawer, DrawerHeader} from '@syntrofic/core/Drawer';
import {HoverCard} from '@syntrofic/core/HoverCard';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {HStack, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, Stack, VStack} from '@syntrofic/core/Layout';
import {Lightbox} from '@syntrofic/core/Lightbox';
import {List, ListItem} from '@syntrofic/core/List';
import {MobileNav} from '@syntrofic/core/MobileNav';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {OverflowList} from '@syntrofic/core/OverflowList';
import {Overlay} from '@syntrofic/core/Overlay';
import {Popover} from '@syntrofic/core/Popover';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Section} from '@syntrofic/core/Section';
import {Selector} from '@syntrofic/core/Selector';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {proportional} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import {Timer} from '@syntrofic/core/Timer';
import {Toast, useToast} from '@syntrofic/core/Toast';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {
  TopNav,
  TopNavHeading,
  TopNavItem,
  TopNavMegaMenu,
  TopNavMegaMenuItem,
  TopNavMegaMenuFeaturedCard,
  TopNavMenu,
} from '@syntrofic/core/TopNav';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {ListInput, type ListInputColumn} from '@syntrofic/lab';
import {
  AudioIconSolid,
  BellIconOutline,
  BookOpenIconOutline,
  ChartIcon,
  CodeBracketIconOutline,
  CogIconOutline,
  CubeIconOutline,
  DocumentTextIconOutline,
  DownloadIconOutline,
  FolderIconOutline,
  HelpIconOutline,
  HomeIconOutline,
  HomeIconSolid,
  RocketIconOutline,
  SearchIconOutline,
  ShareIconOutline,
  ShieldCheckIconOutline,
  TrashIconOutline,
  UserCircleIconOutline,
  UsersIconOutline,
} from './galleryIcons';

function showcase(name: string, setup: () => () => unknown) {
  return defineComponent({name: `Gallery${name}`, setup}) as Component;
}

// ---- AppShellShowcase.tsx ----
export const AppShellShowcase = showcase('AppShellShowcase', () => () =>
  h(AppShell, {
    contentPadding: 6,
    style: {height: '100%', minHeight: '0', width: '100%'},
    sideNav: h(SideNav, {
      header: h(SideNavHeading, {
        icon: h(NavIcon, {icon: h(CubeIconOutline, {style: {width: '16px', height: '16px'}})}),
        heading: 'App Shell',
        headingHref: '#',
      }),
    }, () =>
      h(SideNavSection, {title: 'Main', isHeaderHidden: true}, () => [
        h(SideNavItem, {label: 'Home', icon: HomeIconSolid, isSelected: true, href: '#'}),
        h(SideNavItem, {label: 'Reports', icon: ChartIcon, href: '#'}),
        h(SideNavItem, {label: 'Documents', icon: DocumentTextIconOutline, href: '#'}),
        h(SideNavItem, {label: 'Team', icon: UsersIconOutline, href: '#'}),
      ]),
    ),
  }, () =>
    h(VStack, {gap: 4}, () => [
      h(Heading, {level: 3}, () => 'Page Content'),
      h(Text, {type: 'body'}, () =>
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.'),
    ]),
  ),
);

// ---- AvatarGroupShowcase.tsx ----
const avatarGroupUsers = [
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
        avatarGroupUsers.map(u => h(Avatar, {key: u.key, name: u.name})),
      ),
    ]),
    h(Stack, {direction: 'vertical', gap: 3}, () => [
      h(Text, {type: 'supporting', color: 'secondary'}, () => 'With overflow'),
      h(AvatarGroup, {size: 'lg'}, () => [
        ...avatarGroupUsers.slice(0, 3).map(u => h(Avatar, {key: u.key, name: u.name})),
        h(AvatarGroupOverflow, {count: avatarGroupUsers.length - 3}),
      ]),
    ]),
  ]),
);

// ---- BottomSheetShowcase.tsx ----
export const BottomSheetShowcase = showcase('BottomSheetShowcase', () => {
  const isOpen = ref(false);
  const inStock = ref(false);
  const onSale = ref(false);
  const freeShipping = ref(false);
  return () => [
    h(Button, {label: 'Open sheet', onClick: () => { isOpen.value = true; }}),
    h(BottomSheet, {
      isOpen: isOpen.value,
      onOpenChange: (next: boolean) => { isOpen.value = next; },
      label: 'Filters',
    }, () =>
      h(Section, {padding: 4}, () =>
        h(VStack, {gap: 4}, () => [
          h(Heading, {level: 3}, () => 'Filters'),
          h(Divider),
          h(CheckboxList, {label: 'Filters', isLabelHidden: true}, () => [
            h(CheckboxListItem, {
              label: 'In stock', isChecked: inStock.value,
              onCheck: (next: boolean) => { inStock.value = next; },
            }),
            h(CheckboxListItem, {
              label: 'On sale', isChecked: onSale.value,
              onCheck: (next: boolean) => { onSale.value = next; },
            }),
            h(CheckboxListItem, {
              label: 'Free shipping', isChecked: freeShipping.value,
              onCheck: (next: boolean) => { freeShipping.value = next; },
            }),
          ]),
          h(Button, {label: 'Apply', onClick: () => { isOpen.value = false; }}),
        ]),
      ),
    ),
  ];
});

// ---- BottomSheetSwitcherShowcase.tsx ----
type SwitcherStep = 'overview' | 'frequency' | 'channels' | null;

const NotificationOverviewSheet = defineComponent({
  name: 'GalleryNotificationOverviewSheet',
  props: {
    isOpen: {type: Boolean, required: true},
    onOpenChange: {type: Function as PropType<(isOpen: boolean) => void>, required: true},
    hasScrim: {type: Boolean, required: true},
    height: {type: String, required: true},
    onCancel: {type: Function as PropType<() => void>, required: true},
    onContinue: {type: Function as PropType<() => void>, required: true},
  },
  setup(props) {
    return () =>
      h(BottomSheet, {
        isOpen: props.isOpen,
        onOpenChange: props.onOpenChange,
        hasScrim: props.hasScrim,
        label: 'Set up notifications',
        height: props.height,
      }, () =>
        h(Section, {padding: 4}, () =>
          h(VStack, {gap: 4}, () => [
            h(VStack, {gap: 1}, () => [
              h(Heading, {level: 3}, () => 'Set up notifications'),
              h(Text, {type: 'supporting', color: 'secondary'}, () => 'Step 1 of 3'),
            ]),
            h(Divider),
            h(Text, {type: 'supporting', color: 'secondary'}, () =>
              'Stay informed about activity that matters without checking back throughout the day.'),
            h(VStack, {gap: 3}, () => [
              h(VStack, {gap: 1}, () => [
                h(Text, {type: 'label'}, () => 'Important activity'),
                h(Text, {type: 'supporting', color: 'secondary'}, () =>
                  'Know when someone mentions you or needs your attention.'),
              ]),
              h(VStack, {gap: 1}, () => [
                h(Text, {type: 'label'}, () => 'Timely reminders'),
                h(Text, {type: 'supporting', color: 'secondary'}, () =>
                  'Get a reminder before work reaches its due date.'),
              ]),
              h(VStack, {gap: 1}, () => [
                h(Text, {type: 'label'}, () => 'Useful summaries'),
                h(Text, {type: 'supporting', color: 'secondary'}, () =>
                  'Catch up on anything you may have missed.'),
              ]),
            ]),
            h(HStack, {gap: 2, hAlign: 'end'}, () => [
              h(Button, {label: 'Cancel', variant: 'secondary', onClick: props.onCancel}),
              h(Button, {label: 'Continue', onClick: props.onContinue}),
            ]),
          ]),
        ),
      );
  },
});

const NotificationFrequencySheet = defineComponent({
  name: 'GalleryNotificationFrequencySheet',
  props: {
    isOpen: {type: Boolean, required: true},
    onOpenChange: {type: Function as PropType<(isOpen: boolean) => void>, required: true},
    hasScrim: {type: Boolean, required: true},
    height: {type: String, required: true},
    onBack: {type: Function as PropType<() => void>, required: true},
    onContinue: {type: Function as PropType<() => void>, required: true},
  },
  setup(props) {
    const frequency = ref('daily');
    return () =>
      h(BottomSheet, {
        isOpen: props.isOpen,
        onOpenChange: props.onOpenChange,
        hasScrim: props.hasScrim,
        label: 'Notification frequency',
        height: props.height,
      }, () =>
        h(Section, {padding: 4}, () =>
          h(VStack, {gap: 4}, () => [
            h(VStack, {gap: 1}, () => [
              h(Heading, {level: 3}, () => 'How often?'),
              h(Text, {type: 'supporting', color: 'secondary'}, () => 'Step 2 of 3'),
            ]),
            h(Divider),
            h(RadioList, {
              label: 'Notification frequency',
              isLabelHidden: true,
              value: frequency.value,
              onChange: (next: string) => { frequency.value = next; },
            }, () => [
              h(RadioListItem, {label: 'Immediately', value: 'immediately'}),
              h(RadioListItem, {label: 'Daily', value: 'daily'}),
              h(RadioListItem, {label: 'Weekly', value: 'weekly'}),
            ]),
            h(HStack, {gap: 2, hAlign: 'end'}, () => [
              h(Button, {label: 'Back', variant: 'secondary', onClick: props.onBack}),
              h(Button, {label: 'Continue', onClick: props.onContinue}),
            ]),
          ]),
        ),
      );
  },
});

const NotificationChannelsSheet = defineComponent({
  name: 'GalleryNotificationChannelsSheet',
  props: {
    isOpen: {type: Boolean, required: true},
    onOpenChange: {type: Function as PropType<(isOpen: boolean) => void>, required: true},
    hasScrim: {type: Boolean, required: true},
    height: {type: String, required: true},
    onBack: {type: Function as PropType<() => void>, required: true},
    onFinish: {type: Function as PropType<() => void>, required: true},
  },
  setup(props) {
    const email = ref(true);
    const pushNotifications = ref(true);
    const textMessages = ref(false);
    return () =>
      h(BottomSheet, {
        isOpen: props.isOpen,
        onOpenChange: props.onOpenChange,
        hasScrim: props.hasScrim,
        label: 'Notification channels',
        height: props.height,
      }, () =>
        h(Section, {padding: 4}, () =>
          h(VStack, {gap: 4}, () => [
            h(VStack, {gap: 1}, () => [
              h(Heading, {level: 3}, () => 'Where should we notify you?'),
              h(Text, {type: 'supporting', color: 'secondary'}, () => 'Step 3 of 3'),
            ]),
            h(Divider),
            h(Text, {type: 'supporting', color: 'secondary'}, () =>
              'Choose any combination. You can change these preferences later.'),
            h(CheckboxList, {label: 'Notification channels', isLabelHidden: true}, () => [
              h(CheckboxListItem, {
                label: 'Email', isChecked: email.value,
                onCheck: (next: boolean) => { email.value = next; },
              }),
              h(CheckboxListItem, {
                label: 'Push notifications', isChecked: pushNotifications.value,
                onCheck: (next: boolean) => { pushNotifications.value = next; },
              }),
              h(CheckboxListItem, {
                label: 'Text messages', isChecked: textMessages.value,
                onCheck: (next: boolean) => { textMessages.value = next; },
              }),
            ]),
            h(HStack, {gap: 2, hAlign: 'end'}, () => [
              h(Button, {label: 'Back', variant: 'secondary', onClick: props.onBack}),
              h(Button, {label: 'Finish', onClick: props.onFinish}),
            ]),
          ]),
        ),
      );
  },
});

export const BottomSheetSwitcherShowcase = showcase('BottomSheetSwitcherShowcase', () => {
  // Mirrors upstream MultiStepExample with height="hug" and the default
  // hasScrim. One state value names the open step; moving on closes one
  // sheet and opens the next in the same update.
  const step = ref<SwitcherStep>(null);
  const stepProps = (id: SwitcherStep) => ({
    isOpen: step.value === id,
    onOpenChange: (isOpen: boolean) => {
      if (!isOpen) {
        if (step.value === id) step.value = null;
      }
    },
    hasScrim: true,
    height: 'hug',
  });
  return () => [
    h(Button, {
      label: 'Set up notifications',
      onClick: () => { step.value = 'overview'; },
    }),
    h(NotificationOverviewSheet, {
      ...stepProps('overview'),
      onCancel: () => { step.value = null; },
      onContinue: () => { step.value = 'frequency'; },
    }),
    h(NotificationFrequencySheet, {
      ...stepProps('frequency'),
      onBack: () => { step.value = 'overview'; },
      onContinue: () => { step.value = 'channels'; },
    }),
    h(NotificationChannelsSheet, {
      ...stepProps('channels'),
      onBack: () => { step.value = 'frequency'; },
      onFinish: () => { step.value = null; },
    }),
  ];
});

// ---- DialogShowcase.tsx ----
export const DialogShowcase = showcase('DialogShowcase', () => () =>
  h(Dialog, {isOpen: true, isInline: true, onOpenChange: () => {}}, () =>
    h(Layout, {
      header: h(DialogHeader, {title: 'Modal Title', onOpenChange: () => {}}),
      content: h(LayoutContent, null, () =>
        h(Text, {type: 'body'}, () => 'Dialog content goes here.'),
      ),
    }),
  ),
);

// ---- DrawerShowcase.tsx ----
export const DrawerShowcase = showcase('DrawerShowcase', () => {
  const isOpen = ref(false);
  return () => [
    h(Button, {label: 'Open drawer', onClick: () => { isOpen.value = true; }}),
    h(Drawer, {
      isOpen: isOpen.value,
      onOpenChange: (next: boolean) => { isOpen.value = next; },
      label: 'Details',
      width: 360,
    }, () =>
      h(Layout, {
        header: h(DrawerHeader, {
          title: 'Details',
          onOpenChange: (next: boolean) => { isOpen.value = next; },
        }),
        content: h(LayoutContent, null, () =>
          h(Text, {type: 'body'}, () => 'Close with Escape, the scrim, or the close button.'),
        ),
      }),
    ),
  ];
});

// ---- HoverCardShowcase.tsx ----
export const HoverCardShowcase = showcase('HoverCardShowcase', () => () =>
  h(HoverCard, {
    placement: 'above',
    content: h(Stack, {direction: 'vertical', gap: 2, style: {width: '240px'}}, () => [
      h(Stack, {direction: 'horizontal', gap: 2, vAlign: 'center'}, () => [
        h(Avatar, {name: 'Jane Doe', size: 'lg'}),
        h(Stack, {direction: 'vertical', gap: 0}, () => [
          h(Heading, {level: 5}, () => 'Jane Doe'),
          h(Text, {type: 'supporting', color: 'secondary'}, () => 'Software Engineer'),
        ]),
      ]),
      h(Text, {type: 'body', color: 'secondary'}, () => 'Building great products with great people.'),
    ]),
  }, () => h(Button, {label: '@janedoe', variant: 'ghost'})),
);

// ---- LayoutShowcase.tsx ----
export const LayoutShowcase = showcase('LayoutShowcase', () => {
  const showToast = useToast();
  return () =>
    h(Section, {padding: 4}, () =>
      h(Layout, {
        height: 'fill',
        header: h(LayoutHeader, {hasDivider: true}, () =>
          h(HStack, {gap: 2, vAlign: 'center'}, () => [
            h(Heading, {level: 4}, () => 'Projects'),
            h(Badge, {variant: 'info', label: '3 active'}),
          ]),
        ),
        start: h(LayoutPanel, {hasDivider: true, width: 140}, () =>
          h(List, null, () => [
            h(ListItem, {label: 'Dashboard', isSelected: true}),
            h(ListItem, {label: 'Analytics'}),
            h(ListItem, {label: 'Settings'}),
          ]),
        ),
        content: h(LayoutContent, null, () =>
          h(VStack, {gap: 2}, () => [
            h(Heading, {level: 5}, () => 'Welcome back'),
            h(Text, {type: 'body', color: 'secondary'}, () =>
              'You have 3 active projects and 2 pending reviews.'),
          ]),
        ),
        footer: h(LayoutFooter, {hasDivider: true}, () =>
          h(HStack, {gap: 2, hAlign: 'end'}, () =>
            h(Button, {
              label: 'New Project',
              variant: 'primary',
              onClick: () => showToast({body: 'Demo: a new project would be created here'}),
            }),
          ),
        ),
      }),
    );
});

// ---- LightboxShowcase.tsx ----
export const LightboxShowcase = showcase('LightboxShowcase', () => {
  const isOpen = ref(false);
  return () => [
    h(Button, {label: 'View image', onClick: () => { isOpen.value = true; }}),
    h(Lightbox, {
      isOpen: isOpen.value,
      onOpenChange: (next: boolean) => { isOpen.value = next; },
      media: {
        src: '/template-assets/light-scene-horizontal-1.png',
        alt: 'Coastal shoreline with ocean waves',
        caption: 'A scenic coastline with waves rolling onto a sandy beach beneath a clear sky.',
      },
    }),
  ];
});

// ---- MobileNavShowcase.tsx ----
export const MobileNavShowcase = showcase('MobileNavShowcase', () => {
  const isOpen = ref(false);
  return () => [
    h(Button, {
      label: 'Open Navigation',
      icon: h(Icon, {icon: 'menu', color: 'inherit'}),
      variant: 'ghost',
      isIconOnly: true,
      onClick: () => { isOpen.value = true; },
    }),
    h(MobileNav, {
      isOpen: isOpen.value,
      onOpenChange: (next: boolean) => { isOpen.value = next; },
      header: 'Navigation',
    }, () => [
      h(SideNavSection, {title: 'Main'}, () => [
        h(SideNavItem, {label: 'Dashboard', isSelected: true, href: '/dashboard'}),
        h(SideNavItem, {label: 'Projects', href: '/projects'}),
        h(SideNavItem, {label: 'Analytics', href: '/analytics'}),
      ]),
      h(SideNavSection, {title: 'Settings'}, () => [
        h(SideNavItem, {label: 'General', href: '/settings'}),
        h(SideNavItem, {label: 'Team', href: '/team'}),
      ]),
    ]),
  ];
});

// ---- OverflowListShowcase.tsx ----
const overflowDestructive: Record<string, {verb: string; done: string}> = {
  Archive: {verb: 'archive', done: 'archived'},
  Delete: {verb: 'delete', done: 'deleted'},
};
const overflowActions = ['Edit', 'Duplicate', 'Share', 'Archive', 'Delete'];
export const OverflowListShowcase = showcase('OverflowListShowcase', () => {
  const showToast = useToast();
  const confirm = useImperativeAlertDialog();
  const runAction = (action: string) => {
    const destructiveAction = overflowDestructive[action];
    if (destructiveAction == null) {
      showToast({body: `Demo: ${action} would run here`});
      return;
    }
    confirm.show({
      title: `${action} this item?`,
      description: `This demo won't ${destructiveAction.verb} anything.`,
      actionLabel: action,
      onAction: () => {
        confirm.hide();
        showToast({body: `Demo: the item would be ${destructiveAction.done} here`});
      },
    } as Parameters<typeof confirm.show>[0]);
  };
  return () =>
    h('div', {
      style: {maxWidth: '400px', border: '1px dashed var(--color-border)', padding: '8px'},
    }, [
      h(OverflowList, {
        gap: 2,
        overflowRenderer: (overflowItems: unknown[]) =>
          h(Button, {
            label: `+${overflowItems.length} more`,
            variant: 'ghost',
            size: 'sm',
            onClick: () =>
              showToast({
                body: `Demo: the ${overflowItems.length} hidden ${overflowItems.length === 1 ? 'action' : 'actions'} would show here`,
              }),
          }),
      }, () =>
        overflowActions.map(action =>
          h(Button, {key: action, label: action, size: 'sm', onClick: () => runAction(action)}),
        ),
      ),
      confirm.element.value,
    ]);
});

// ---- OverlayShowcase.tsx ----
export const OverlayShowcase = showcase('OverlayShowcase', () => {
  const showToast = useToast();
  return () =>
    h(Overlay, {
      align: 'center',
      content: h(VStack, {gap: 2, style: {textAlign: 'center'}}, () => [
        h(Text, {type: 'supporting', weight: 'bold', color: 'inherit'}, () => 'Design system foundations'),
        h(Button, {
          label: 'Open gallery',
          variant: 'secondary',
          size: 'sm',
          onClick: () => showToast({body: 'Demo: the gallery would open here'}),
        }),
      ]),
    }, () =>
      h(AspectRatio, {
        ratio: 16 / 9,
        style: {width: '520px', maxWidth: '100%', borderRadius: '16px', overflow: 'clip'},
      }, () =>
        h('img', {
          src: '/template-assets/light-scene-horizontal-1.png',
          alt: 'Abstract landscape',
          style: {width: '100%', height: '100%', objectFit: 'cover'},
        }),
      ),
    );
});

// ---- PopoverShowcase.tsx ----
export const PopoverShowcase = showcase('PopoverShowcase', () => {
  const isOpen = ref(false);
  return () =>
    h(Popover, {
      isOpen: isOpen.value,
      onOpenChange: (next: boolean) => { isOpen.value = next; },
      hasAutoFocus: false,
      placement: 'below',
      label: 'Settings',
      width: 280,
      content: h(VStack, {gap: 3}, () => [
        h(Heading, {level: 4, tabindex: 0}, () => 'Settings'),
        h(Divider),
        h(Text, {type: 'body'}, () => 'Notifications, dark mode, and sound preferences.'),
      ]),
    }, () => h(Button, {label: 'Settings'}));
});

// ---- SideNavShowcase.tsx ----
export const SideNavShowcase = showcase('SideNavShowcase', () => () =>
  h(SideNav, {
    header: h(SideNavHeading, {heading: 'My App', headingHref: '/'}),
    footer: h(SideNavSection, {title: 'Support', isHeaderHidden: true}, () => [
      h(SideNavItem, {label: 'Help & docs', icon: HelpIconOutline, href: '/help'}),
      h(SideNavItem, {label: 'Settings', icon: CogIconOutline, href: '/settings'}),
    ]),
  }, () => [
    h(SideNavSection, {title: 'Main'}, () => [
      h(SideNavItem, {label: 'Dashboard', icon: HomeIconOutline, isSelected: true, href: '/dashboard'}),
      h(SideNavItem, {label: 'Projects', icon: FolderIconOutline, href: '/projects'}),
      h(SideNavItem, {label: 'Analytics', icon: ChartIcon, href: '/analytics'}),
    ]),
    h(SideNavSection, {title: 'Documents'}, () => [
      h(SideNavItem, {label: 'All Documents', icon: DocumentTextIconOutline, href: '/documents'}),
    ]),
  ]),
);

// ---- ThumbnailShowcase.tsx ----
const SNOWY_PEAKS =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAwFBMVEX////6/P/4+//g7vjf7fbf7fTe7fje7fTe7PTd7Pjc7Pfd7PTc6/Xc6/Pb6/fb6/Xb6vTa6/fa6/Xa6vfZ6vfZ6vba6vTZ6fXY6vfY6vbY6ffY6fXX6fbX6fTW6fbX6PXW6PbW6PTV6PbV6PXU6PbV5/XU5/bU5/TU5vXT5/bS5/XT5vTS5vXS5vTR5vXR5fXQ5fXP5fXP5PXO5PXO5PTN5PTN4/TM4/TL4/TM4vTL4vTK4vTO3OqqvtKbrsFcfGgMVnjaAAAC7klEQVR42u2Ta3eaQBCGp0kbTbBBMWDMoiCWEOsFtV4SdcP//1edYQUWwSye9kNOT58POVlm3mdmUWG/3+9et5vVYj6bjoMgGE9n88Vqs33d7SsBcX67WmI+EKBhudpWNcBu94bzlyGO9weEj0uES9zhbVcFSPMYdxzmOKi4xACbNa0/DgY91rGIDusNgjFdY72tAKzXq0U4pTyGm80m/iXDNFys1psqApwf4nwc32x+J9DRYbhDuMRrqIF5vD+zKK0R5LBYfIvFcqUEBZPRsNex9IaW0NCtTm84mqDglxIIQ3z/uEBDqydoDVrBH4d4CyUwowUsA+fXa4I67mBYtAJeQglM4jeg0wLfBLSCLt5COFcC4xffYVZ8gVSABos5/sskVAOjYNjvWrqWxGOFplvd/jD4OZkpgSAYiA1yAtpgGIzGEyW0wYCZeqOeGer1hm6yQUXBD8+1uySofU2okaBre97zSA34nuswk74GqYC+CCZzXM9/VgO+77o2M+LPUcTpUzSYXS3/DB7m4ztomrhEjb7LeAPbdb0KgOe5fTIY6Y8B51O+Xynvgeu6js2Yaep6Q6DrpsmY7biVABthXdPEFfRj3sBTl9nl8JNzLMANSGEahm5QGuNn8/zEAE8xD0g7hrfbdHgqhxO5J/B4BEMtBOv43+M5YkHuCTxk0HwuDGfgvNAAbZljQ/sMnEOhAVoSPKFVCuYBThvgXiKdcF8GlwRZB+Tz8IEhLhca4C6F8yusH0TDXYFjPjEkj+E2gecm8NsT+IkgaQBVQ6F80gA3Ai4uANkl+I0ElYlDjNwAhXyp4Zg/Cg4FAS+dwAsLiPq7PAGuEc5LJ3B+LUjLSf2Q1aGk4V1uyJVTQdYAqgZ5v7T+nu0IuXwmkAwf1yE3IJuQjZDLkiBpAK5o4BUEV6UNh5J8SR1y9VzDoZgvqasFV2frByFQNCgFX/6Q/4J/SxDJTy84/DVBFEmlSw6fRhBFUumiw2cRRJFUuuzwG+qew9oBo+n5AAAAAElFTkSuQmCC';
export const ThumbnailShowcase = showcase('ThumbnailShowcase', () => () =>
  h(Thumbnail, {
    src: SNOWY_PEAKS,
    alt: 'Snowy mountain peaks',
    label: 'snowy-peaks.jpg',
  }),
);

// ---- TimerShowcase.tsx ----
export const TimerShowcase = showcase('TimerShowcase', () => {
  const startedAt = Date.now() - 3_753_000;
  return () =>
    h(Stack, {direction: 'vertical', gap: 4}, () => [
      h(Text, {type: 'large', color: 'primary', weight: 'semibold'}, () => 'Processing'),
      h(Stack, {direction: 'horizontal', gap: 6, vAlign: 'center'}, () => [
        h(Stack, {direction: 'vertical', gap: 1}, () => [
          h(Text, {type: 'supporting', color: 'secondary'}, () => 'Elapsed'),
          h(Timer, {startTime: startedAt, type: 'body', size: 'xl', color: 'primary', weight: 'semibold'}),
        ]),
        h(Stack, {direction: 'vertical', gap: 1}, () => [
          h(Text, {type: 'supporting', color: 'secondary'}, () => 'Clock'),
          h(Timer, {format: 'clock', startTime: startedAt, type: 'body', size: 'xl', color: 'primary', weight: 'semibold'}),
        ]),
      ]),
    ]);
});

// ---- ToastShowcase.tsx ----
export const ToastShowcase = showcase('ToastShowcase', () => {
  const toast = useToast();
  return () =>
    h(Toast, {
      type: 'info',
      body: 'Document saved successfully',
      endContent: h(Button, {
        label: 'Show toast',
        variant: 'ghost',
        size: 'sm',
        onClick: () => toast({body: 'Document saved successfully'}),
      }),
      isAutoHide: false,
      autoHideDuration: 5000,
      isExiting: false,
      onDismiss: () => {},
    });
});

// ---- TooltipShowcase.tsx ----
export const TooltipShowcase = showcase('TooltipShowcase', () => () =>
  h(Tooltip, {content: 'This is a helpful tooltip', placement: 'above'}, () =>
    h(Button, {label: 'Hover me'}),
  ),
);

// ---- TopNavShowcase.tsx ----
export const TopNavShowcase = showcase('TopNavShowcase', () => {
  const showToast = useToast();
  return () =>
    h(TopNav, {
      style: {width: '600px', maxWidth: '100%'},
      label: 'Main navigation',
      heading: h(TopNavHeading, {
        heading: 'My App',
        logo: h(NavIcon, {icon: h(Icon, {icon: CubeIconOutline, size: 'sm'})}),
      }),
      startContent: [
        h(TopNavItem, {key: 'home', label: 'Home', href: '#', isSelected: true}),
        h(TopNavItem, {key: 'products', label: 'Products', href: '#'}),
        h(TopNavItem, {key: 'about', label: 'About', href: '#'}),
      ],
      endContent: [
        h(Button, {
          key: 'search',
          label: 'Search',
          variant: 'ghost',
          icon: h(Icon, {icon: 'search', color: 'inherit'}),
          isIconOnly: true,
          onClick: () => showToast({body: 'Demo: search would open here'}),
        }),
        h(Button, {
          key: 'notifications',
          label: 'Notifications',
          variant: 'ghost',
          icon: h(BellIconOutline),
          isIconOnly: true,
          onClick: () => showToast({body: 'Demo: your notifications would open here'}),
        }),
        h(Button, {
          key: 'profile',
          label: 'Profile',
          variant: 'ghost',
          icon: h(UserCircleIconOutline),
          isIconOnly: true,
          onClick: () => showToast({body: 'Demo: your profile menu would open here'}),
        }),
      ],
    });
});

// ---- TopNavMegaMenuShowcase.tsx ----
export const TopNavMegaMenuShowcase = showcase('TopNavMegaMenuShowcase', () => () =>
  h(TopNav, {
    style: {width: '600px', maxWidth: '100%'},
    label: 'Mega menu demo',
    heading: h(TopNavHeading, {heading: 'DevTools'}),
    startContent: [
      h(TopNavItem, {key: 'overview', label: 'Overview', href: '#', isSelected: true}),
      h(TopNavMegaMenu, {
        key: 'products',
        label: 'Products',
        items: [
          h(TopNavMegaMenuItem, {
            key: 'deploy', title: 'Deploy', description: 'Ship to production in seconds',
            icon: h(RocketIconOutline, {width: 20, height: 20}), href: '#deploy',
          }),
          h(TopNavMegaMenuItem, {
            key: 'docs', title: 'Documentation', description: 'Guides, references, and tutorials',
            icon: h(BookOpenIconOutline, {width: 20, height: 20}), href: '#docs',
          }),
          h(TopNavMegaMenuItem, {
            key: 'api', title: 'API', description: 'Programmatic access to all features',
            icon: h(CodeBracketIconOutline, {width: 20, height: 20}), href: '#api',
          }),
          h(TopNavMegaMenuItem, {
            key: 'security', title: 'Security', description: 'Enterprise-grade protection',
            icon: h(ShieldCheckIconOutline, {width: 20, height: 20}), href: '#security',
          }),
        ],
        featured: h(TopNavMegaMenuFeaturedCard, {
          title: "What's New",
          description: 'Check out our latest features and improvements in the Q2 release.',
          linkLabel: 'Read the changelog',
          linkHref: '#changelog',
        }),
      }),
    ],
    endContent: h(SearchIconOutline, {width: 20, height: 20}),
  }),
);

// ---- TopNavMenuShowcase.tsx ----
export const TopNavMenuShowcase = showcase('TopNavMenuShowcase', () => {
  const showToast = useToast();
  return () =>
    h(TopNav, {
      style: {width: '600px', maxWidth: '100%'},
      label: 'Menu demo',
      heading: h(TopNavHeading, {heading: 'Platform'}),
      startContent: [
        h(TopNavItem, {key: 'home', label: 'Home', href: '#', isSelected: true}),
        h(TopNavMenu, {
          key: 'tools',
          label: 'Tools',
          items: [
            {
              title: 'Analytics',
              description: 'View traffic and engagement metrics',
              icon: h(ChartIcon),
              href: '#analytics',
            },
            {
              title: 'Team Members',
              description: 'Manage your team and permissions',
              icon: h(UsersIconOutline),
              href: '#team',
            },
            {
              title: 'Settings',
              description: 'Configure your workspace',
              icon: h(CogIconOutline),
              href: '#settings',
            },
          ],
        }),
      ],
      endContent: h(Button, {
        label: 'Search',
        variant: 'ghost',
        icon: h(SearchIconOutline),
        isIconOnly: true,
        onClick: () => showToast({body: 'Demo: search would open here'}),
      }),
    });
});

// ---- VisuallyHiddenShowcase.tsx ----
const vhActions = [
  {label: 'Download', icon: DownloadIconOutline},
  {label: 'Share', icon: ShareIconOutline},
  {label: 'Delete', icon: TrashIconOutline},
];
export const VisuallyHiddenShowcase = showcase('VisuallyHiddenShowcase', () => {
  const showToast = useToast();
  const confirm = useImperativeAlertDialog();
  return () =>
    h(VStack, {gap: 5, hAlign: 'center'}, () => [
      h(HStack, {gap: 6, vAlign: 'stretch', wrap: 'wrap', hAlign: 'center'}, () => [
        h(Card, {variant: 'muted'}, () =>
          h(VStack, {gap: 4, hAlign: 'center'}, () => [
            h(Text, {type: 'supporting', color: 'secondary'}, () => 'What you see'),
            h(HStack, {gap: 2}, () =>
              vhActions.map(({label, icon}) =>
                h(IconButton, {
                  key: label,
                  label,
                  icon: h(Icon, {icon}),
                  variant: 'ghost',
                  onClick: () =>
                    label === 'Delete'
                      ? confirm.show({
                          title: 'Delete this item?',
                          description: "This demo won't delete anything.",
                          actionLabel: 'Delete',
                          onAction: () => {
                            confirm.hide();
                            showToast({body: 'Demo: the item would be deleted here'});
                          },
                        } as Parameters<typeof confirm.show>[0])
                      : showToast({body: `Demo: the ${label.toLowerCase()} action would run here`}),
                }),
              ),
            ),
          ]),
        ),
        h(Card, {variant: 'muted'}, () =>
          h(VStack, {gap: 4, hAlign: 'start'}, () => [
            h(HStack, {gap: 2, vAlign: 'center'}, () => [
              h(Icon, {icon: AudioIconSolid, size: 'sm'}),
              h(Text, {type: 'supporting', color: 'secondary'}, () => 'What a screen reader hears'),
            ]),
            h(VStack, {gap: 2}, () =>
              vhActions.map(({label}) => h(Text, {key: label, type: 'body'}, () => `${label}, button`)),
            ),
          ]),
        ),
      ]),
      h(VisuallyHidden, {as: 'div'}, () => 'Actions available: Download, Share, Delete.'),
      confirm.element.value,
    ]);
});

// ---- ListInputShowcase.tsx ----
// The upstream showcase lives in core; the Vue port renders the lab ListInput
// whose props mirror the upstream core API for everything this composition
// uses. The tiles are inert, so the reorder/validation callbacks exist for
// fidelity but never fire.
type GalleryTagOption = {id: string; color: string; label: string};

const LIST_INPUT_COLOR_OPTIONS = [
  {value: 'blue', label: 'Blue'},
  {value: 'green', label: 'Green'},
  {value: 'amber', label: 'Amber'},
  {value: 'red', label: 'Red'},
  {value: 'purple', label: 'Purple'},
];

const LIST_INPUT_INITIAL_TAGS: GalleryTagOption[] = [
  {id: 'tag-new', color: 'blue', label: 'New'},
  {id: 'tag-blocked', color: 'green', label: 'Blocked'},
  {id: 'tag-draft', color: 'amber', label: ''},
  {id: 'tag-review', color: 'purple', label: 'In review'},
];

export const ListInputShowcase = showcase('ListInputShowcase', () => {
  const tags = ref(LIST_INPUT_INITIAL_TAGS.map(tag => ({...tag}))) as Ref<GalleryTagOption[]>;
  // Field errors wait until the field has been left once.
  const touchedLabels = ref(new Set<string>());

  const columns: ListInputColumn<GalleryTagOption>[] = [
    {
      key: 'color',
      header: 'Color',
      width: proportional(1, {minWidth: 120}),
      renderInput: ({item, label, isLabelHidden, status, statusVariant, isDisabled, updateItem}) =>
        h(Selector, {
          label,
          isLabelHidden,
          options: LIST_INPUT_COLOR_OPTIONS,
          value: item.color,
          onChange: (color: string | null) => updateItem({...item, color: color ?? ''}, 'color'),
          status,
          statusVariant,
          isDisabled,
        }),
    },
    {
      key: 'label',
      header: 'Label',
      width: proportional(2, {minWidth: 200}),
      renderInput: ({item, label, isLabelHidden, status, statusVariant, isDisabled, isLoading, updateItem}) =>
        h(TextInput, {
          label,
          isLabelHidden,
          value: item.label,
          onChange: (nextLabel: string) => updateItem({...item, label: nextLabel}, 'label'),
          onBlur: () => {
            if (!touchedLabels.value.has(item.id)) {
              touchedLabels.value = new Set(touchedLabels.value).add(item.id);
            }
          },
          status,
          statusVariant,
          isDisabled,
          isLoading,
        }),
    },
  ];

  // The tags' reorder: each move lands where the list reports it.
  const reorderable = createReorderable<string>({
    onReorder: ({key, to}: {key: string; to: number}) => {
      const moved = tags.value.find(tag => tag.id === key);
      if (moved == null) return;
      const rest = tags.value.filter(tag => tag.id !== key);
      tags.value = [...rest.slice(0, to), moved, ...rest.slice(to)];
    },
  });

  return () => h(VStack, {width: 680, maxWidth: '100%'}, () =>
    h(ListInput as Component, {
      label: 'Tag options',
      description: 'Add at least five tags and drag rows to set their order.',
      value: tags.value,
      onChange: (next: GalleryTagOption[]) => { tags.value = next; },
      getItemKey: (tag: GalleryTagOption) => tag.id,
      createItem: () => ({id: crypto.randomUUID(), color: 'blue', label: ''}),
      columns,
      itemName: 'tag',
      reorderable,
      status: tags.value.length < 5
        ? {type: 'error', message: 'Add at least five tag options.'}
        : undefined,
      getItemStatus: (tag: GalleryTagOption) =>
        tag.color === 'green' && tag.label.trim().toLowerCase() === 'blocked'
          ? {type: 'error', message: `“${tag.label}” cannot use green.`}
          : undefined,
      getFieldStatus: (tag: GalleryTagOption, columnKey: string) =>
        columnKey === 'label' && touchedLabels.value.has(tag.id) && tag.label.trim() === ''
          ? {type: 'error', message: 'Enter a label.'}
          : undefined,
    }),
  );
});
