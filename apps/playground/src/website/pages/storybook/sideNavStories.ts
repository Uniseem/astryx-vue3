// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUnmount, onMounted, ref} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {ListItem} from '@syntrofic/core/List';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {NavHeadingMenu, NavHeadingMenuItem} from '@syntrofic/core/NavMenu';
import {SideNavCollapseButton} from '@syntrofic/core/SideNav';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {BellIcon, ChartBarIcon, Cog6ToothIcon, DocumentTextIcon, FolderIcon, FolderIconSolid, HomeIcon} from './navigationStoryIcons';
import {PlusIcon} from './sideNavStoryIcons';
import {
  analytics, dashboard, documents, linkedItems, navStory, projects, sideFooterIcons, sideHeading,
  sideItem, sideNav, sideSection, team, type StoryAction,
} from './sideNavStorySupport';
import type {Fixture} from './storyCatalog';
import {storyButton, waitForStoryElement} from './storyInteractions';

const home = {headingHref: '/'};
const currentDashboard = {...dashboard, href: undefined};
const localProjects = {...projects, href: undefined, selectedIcon: undefined};
const localAnalytics = {...analytics, href: undefined};
const settings = {label: 'Settings', icon: Cog6ToothIcon};
const nestedSettings = () => linkedItems([
  ['General', '/settings/general'], ['Security', '/settings/security'], ['Notifications', '/settings/notifications'],
]);
const nestedDocuments = () => linkedItems([['Drafts', '/documents/drafts'], ['Published', '/documents/published']]);
const linkMenu = (labels: string[]) => labels.map(label => h(ListItem, {key: label, label, href: '#'}));
const supporting = (value: string) => h(Text, {type: 'supporting', color: 'secondary'}, {default: () => value});

function mainItems() {
  return [
    sideItem(dashboard),
    sideItem({...projects, endContent: h(Badge, {label: '3'})}),
    sideItem(analytics),
    sideItem(team),
  ];
}

function projectActions(project: string, labels: string[], log: StoryAction) {
  return h(MoreMenu, {
    label: `${project} actions`,
    items: labels.map(label => ({label, onClick: () => log(`${project}: ${label}`, undefined)})),
  });
}

function collapseFocus(hasButton: boolean) {
  return defineComponent({
    setup() {
      const collapsed = ref(false);
      const anchor = ref<HTMLElement>();
      let owner: Document | undefined;
      function onKey(event: KeyboardEvent) {
        if (event.key === '[') collapsed.value = !collapsed.value;
      }
      onMounted(() => {
        owner = anchor.value?.ownerDocument;
        owner?.addEventListener('keydown', onKey);
      });
      onBeforeUnmount(() => owner?.removeEventListener('keydown', onKey));
      return () => h('div', {ref: anchor, style: {display: 'flex', gap: '16px', height: '360px'}}, [
        sideNav([sideSection('Main', [
          sideItem({...dashboard, isSelected: undefined, selectedIcon: undefined}),
          sideItem({label: 'Reports', href: '/reports'}),
          sideItem(team),
        ])], undefined, {
          collapsible: {
            isCollapsed: collapsed.value, hasButton,
            onCollapsedChange: value => { collapsed.value = value; },
          },
        }),
        h(Button, {label: 'Elsewhere', variant: 'secondary'}),
      ]);
    },
  });
}

function replayCollapseFocus(hasToggle: boolean): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    if (!view) throw new Error('Expected a sidebar canvas window');
    const row = (path: string) => canvas.querySelector<HTMLAnchorElement>(`a[href="${path}"]`);
    const pressShortcut = () => (doc.activeElement ?? canvas).dispatchEvent(
      new view.KeyboardEvent('keydown', {key: '[', bubbles: true, cancelable: true}),
    );
    const reports = await waitForStoryElement(canvas, signal, () => row('/reports'));
    reports.focus();
    pressShortcut();
    await waitForStoryElement(canvas, signal, () => {
      const target = hasToggle ? storyButton(canvas, 'Expand sidebar') : row('/dashboard');
      return !row('/reports') && doc.activeElement === target ? target : undefined;
    });
    if (hasToggle) {
      pressShortcut();
      await waitForStoryElement(canvas, signal, () => row('/reports'));
      const elsewhere = await waitForStoryElement(canvas, signal, () =>
        Array.from(canvas.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Elsewhere'),
      );
      elsewhere.focus();
      pressShortcut();
      await waitForStoryElement(canvas, signal, () =>
        !row('/reports') && doc.activeElement === elsewhere ? elsewhere : undefined,
      );

      pressShortcut();
      await waitForStoryElement(canvas, signal, () => row('/reports'));
      const teamRow = await waitForStoryElement(canvas, signal, () => row('/team'));
      teamRow.focus();
      if (doc.activeElement !== teamRow) throw new Error('The expanded Team row did not accept focus');
      pressShortcut();
      await waitForStoryElement(canvas, signal, () => {
        const current = row('/team');
        return !row('/reports') && doc.activeElement === current ? current : undefined;
      });
    }
    // 上游 story 无 play，终态=初始展开态：恢复 rail 到展开。
    pressShortcut();
    await waitForStoryElement(canvas, signal, () => row('/reports'));
  };
}

const ResizableInAppShell = defineComponent({
  setup: () => () => h(AppShell, {contentPadding: 6}, {
    sideNav: () => sideNav([
      sideSection('Main', [sideItem(currentDashboard), sideItem(localProjects), sideItem(localAnalytics)]),
    ], sideHeading(), {resizable: true}),
    default: () => h(Text, {type: 'body'}, {default: () => 'Drag the sidebar edge to resize the navigation.'}),
  }),
});

const resizePlay: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  const frame = () => new Promise<number>(resolve => view.requestAnimationFrame(resolve));
  await doc.fonts.ready;
  if (signal.aborted) return;
  await frame();
  if (signal.aborted) return;
  await frame();
  if (signal.aborted) return;

  const nav = canvas.querySelector<HTMLElement>('nav');
  const panel = nav?.closest<HTMLElement>('.astryx-app-shell-sidenav');
  const handle = canvas.querySelector<HTMLElement>('[data-testid="astryx-sidenav-resize-handle"]');
  if (!panel || !handle) throw new Error('Resizable AppShell fixture did not render as expected');
  if (panel.scrollWidth !== panel.clientWidth) {
    throw new Error(`Resizable SideNav overflowed its AppShell panel: clientWidth ${panel.clientWidth}px, scrollWidth ${panel.scrollWidth}px`);
  }

  handle.focus();
  await frame();
  if (signal.aborted) return;
  const style = view.getComputedStyle(handle);
  const width = Number.parseFloat(style.outlineWidth);
  const offset = Number.parseFloat(style.outlineOffset);
  if (doc.activeElement !== handle || !handle.matches(':focus-visible') || style.outlineStyle === 'none' ||
      !Number.isFinite(width) || width <= 0 || !Number.isFinite(offset) || offset > -width) {
    throw new Error(`Resize handle focus ring was not visibly inset: ${width}px ${style.outlineStyle}, offset ${offset}px`);
  }
};

const stories: readonly Fixture[] = [
  navStory('Default', undefined, () => sideNav([
    sideSection('Main', mainItems()),
    sideSection('Documents', [sideItem({...documents, label: 'All Documents'})]),
  ], sideHeading('My App', home))),
  navStory('TitleWithoutIcon', 'Title Without Icon', () => sideNav([
    sideSection('Main', [sideItem(dashboard), sideItem(projects), sideItem(analytics)]),
  ], sideHeading('My App', home, false))),
  navStory('WithHeaderMenuItems', 'Header with Menu Items', log => sideNav([
    sideSection('Navigation', [sideItem({...currentDashboard, selectedIcon: undefined})]),
  ], sideHeading('Product Name', {
    subheading: 'Business Account',
    menu: h(NavHeadingMenu, null, {default: () => ['Personal Account', 'Acme Corp', 'Sign out'].map(label =>
      h(NavHeadingMenuItem, {key: label, label, onClick: () => log(label, undefined)}),
    )}),
  }))),
  navStory('WithHeaderMenu', 'Header with Menu', () => sideNav([
    sideSection('Navigation', [sideItem(currentDashboard), sideItem(settings)]),
  ], sideHeading('Product Name', {
    subheading: 'Business Account', menu: linkMenu(['Personal Account', 'Acme Corp', 'Add account', 'Sign out']),
  }))),
  navStory('SuiteHeader', 'Suite with Independent Links', () => sideNav([
    sideSection('Main', [sideItem(currentDashboard), sideItem(localProjects)]),
  ], sideHeading('Product Name', {
    superheading: 'Suite Name', superheadingHref: '/suite', headingHref: '/product',
    menu: linkMenu(['Analytics', 'Commerce', 'Team Hub']),
  }))),
  navStory('NestedItems', 'Nested Items', () => sideNav([
    sideSection('Main', [sideItem(currentDashboard), sideItem(settings, nestedSettings())]),
  ], sideHeading())),
  navStory('WithFooter', 'With Footer Icons', () => sideNav([
    sideSection('Main', [sideItem(currentDashboard), sideItem(localProjects)]),
  ], sideHeading(), {}, sideFooterIcons())),
  navStory('DisabledItem', 'Disabled Items', () => sideNav([
    sideSection('Main', [
      sideItem(currentDashboard), sideItem(localProjects),
      sideItem({...localAnalytics, label: 'Analytics (Coming Soon)', isDisabled: true}),
    ]),
  ], sideHeading())),
  navStory('HiddenSectionHeader', 'Hidden Section Header', () => sideNav([
    sideSection('Main navigation', [sideItem(currentDashboard), sideItem(localProjects), sideItem(localAnalytics)], {isHeaderHidden: true}),
  ], sideHeading())),
  navStory('EndContent', 'End Content (Badges)', () => sideNav([
    sideSection('Navigation', [
      sideItem(dashboard),
      sideItem({...projects, selectedIcon: undefined, endContent: h(Badge, {label: 12})}),
      sideItem({...analytics, endContent: h(Badge, {label: 'New'})}),
      sideItem({...team, endContent: supporting('8 members')}),
      sideItem({label: 'Notifications', icon: BellIcon, href: '/notifications', endContent: h(Badge, {label: 5})}),
      sideItem({...documents, endContent: supporting('⌘D')}),
      sideItem({...settings, href: '/settings', endContent: supporting('3 pending')}),
      sideItem({label: 'A very long navigation label that should truncate with ellipsis', icon: DocumentTextIcon,
        href: '/long', endContent: h(Badge, {label: 99})}),
    ], {isHeaderHidden: true}),
  ], sideHeading('My App', home))),
  navStory('RowActions', 'Row Actions (Sibling Controls)', log => sideNav([
    sideSection('Projects', [
      sideItem({
        label: 'Project Alpha', icon: FolderIcon, selectedIcon: FolderIconSolid, isSelected: true, href: '/projects/alpha',
        collapsible: true, actions: projectActions('Project Alpha', ['New session', 'Rename project', 'Archive project'], log),
      }, linkedItems([['Session 1', '/projects/alpha/sessions/1'], ['Session 2', '/projects/alpha/sessions/2']])),
      sideItem({
        label: 'Project Beta', icon: FolderIcon, href: '/projects/beta', collapsible: {defaultIsCollapsed: true},
        actions: projectActions('Project Beta', ['New session', 'Rename project'], log),
      }, linkedItems([['Session 1', '/projects/beta/sessions/1']])),
      sideItem({
        label: 'Notes', icon: DocumentTextIcon, href: '/notes', endContent: h(Badge, {label: 4}),
        actions: h(Button, {
          label: 'New note', variant: 'ghost', isIconOnly: true,
          icon: h(Icon, {icon: PlusIcon, size: 'sm', color: 'secondary'}),
        }),
      }),
    ], {isHeaderHidden: true}),
  ], sideHeading('My App', home))),
  navStory('HeaderEndContent', 'Header End Content', () => sideNav([
    sideSection('Main', [sideItem(currentDashboard), sideItem(localProjects)]),
  ], sideHeading('My App', {...home, headerEndContent: h(Badge, {label: '3', variant: 'error'})}))),
  navStory('HeaderEndContentAction', 'Header End Content: Action Beside A Heading Link', () => sideNav([
    sideSection('Main', [sideItem({...currentDashboard, selectedIcon: undefined})]),
  ], sideHeading('My App', {...home, headerEndContent: h(Button, {label: 'Create', variant: 'ghost', size: 'sm'})}))),
  navStory('HeaderEndContentWithMenu', 'Header End Content + Menu', () => sideNav([
    sideSection('Main', [sideItem(currentDashboard)]),
  ], sideHeading('Product Name', {
    subheading: 'Business Account', headerEndContent: h(Badge, {label: 'New', variant: 'info'}),
    menu: linkMenu(['Switch Account', 'Sign Out']),
  }))),
  navStory('CollapsibleItems', 'Collapsible Items', () => sideNav([
    sideSection('Collapsible (no href)', [
      sideItem({...settings, collapsible: true}, nestedSettings()),
      sideItem({...documents, href: undefined, collapsible: {defaultIsCollapsed: true}}, nestedDocuments()),
    ]),
    sideSection('Collapsible + href', [
      sideItem({...settings, href: '/settings', collapsible: true}, nestedSettings()),
      sideItem({...documents, collapsible: {defaultIsCollapsed: true}}, nestedDocuments()),
    ]),
    sideSection('Collapsible + onClick', [
      sideItem({...settings, collapsible: true, onClick: () => window.alert('Settings clicked')}, nestedSettings()),
    ]),
  ], sideHeading())),
  navStory('CollapsibleSidebar', 'Collapsible Sidebar', () => sideNav([
    sideSection('Main', mainItems()),
    sideSection('Settings', [sideItem({...settings, collapsible: true}, nestedSettings()), sideItem(documents)]),
  ], sideHeading('My App', home), {collapsible: true}, sideFooterIcons())),
  {name: 'ResizableInAppShell', title: 'Resizable in AppShell', layout: 'fullscreen', view: ResizableInAppShell, play: resizePlay},
  navStory('IconlessNestedItems', 'Iconless Nested Items', () => sideNav([
    sideSection('Main', [
      sideItem(dashboard), sideItem({...settings, collapsible: true}, nestedSettings()),
      sideItem({label: 'Reports', collapsible: true}, linkedItems([
        ['Monthly', '/reports/monthly'], ['Quarterly', '/reports/quarterly'], ['Annual', '/reports/annual'],
      ])),
      sideItem(analytics),
    ]),
  ], sideHeading())),
  {
    ...navStory('CollapseFocus', 'Collapse Focus', () => h(collapseFocusWithToggle)),
    play: replayCollapseFocus(true),
  },
  {
    ...navStory('CollapseFocusWithoutToggle', 'Collapse Focus Without Toggle', () => h(collapseFocusWithoutToggle)),
    play: replayCollapseFocus(false),
  },
  navStory('SectionEndContent', 'Section / End content', () => sideNav([
    sideSection('Projects', [
      sideItem({label: 'Atlas', icon: FolderIcon, href: '/atlas'}), sideItem({label: 'Beacon', icon: FolderIcon, href: '/beacon'}),
    ], {endContent: h(Badge, {label: '12'})}),
  ])),
  {
    name: 'SuiteHeaderInAppShell', title: 'Suite with Independent Links in AppShell', layout: 'fullscreen',
    view: defineComponent({
      name: 'SideNavStorySuiteHeaderInAppShell',
      setup: () => () => h(AppShell, null, {
        sideNav: () => sideNav([
          sideSection('Main', [sideItem(currentDashboard), sideItem(localProjects)]),
        ], sideHeading('Product Name', {
          superheading: 'Suite Name', superheadingHref: '/suite', headingHref: '/product',
          menu: h(NavHeadingMenu, null, {default: () => ['Analytics', 'Commerce', 'Team Hub'].map(label =>
            h(NavHeadingMenuItem, {key: label, label, href: '#'}),
          )}),
        })),
        default: () => h(Text, null, {default: () => 'Content'}),
      }),
    }),
  },
  {
    name: 'NestedLongLabels', title: 'Nested Long Labels', layout: 'fullscreen',
    view: defineComponent({
      name: 'SideNavStoryNestedLongLabels',
      setup: () => () => h(AppShell, null, {
        sideNav: () => sideNav([
          sideSection('Main', [
            sideItem({label: 'Dashboard', icon: HomeIcon, href: '/dashboard'}),
            sideItem({label: 'Projects', icon: FolderIcon}, [
              sideItem({
                label: 'Quarterly planning for the platform reliability program',
                href: '/projects/planning',
                endContent: h(Badge, {label: 12}),
              }),
              sideItem({label: 'Infrastructure migrations and rollouts'}, [
                sideItem({
                  label: 'Regional database failover rehearsal schedule',
                  href: '/projects/migrations/failover',
                  endContent: h(Badge, {label: 'New'}),
                }),
              ]),
            ]),
          ]),
        ], sideHeading(), {collapsible: true}),
        default: () => h(Text, null, {default: () => 'Content'}),
      }),
    }),
  },
  navStory('DisabledParents', 'Disabled Parents', () => h('div', {style: {height: '100%'}}, [
    sideNav([
      sideSection('Main', [
        sideItem({label: 'Reports', icon: ChartBarIcon, href: '#reports', collapsible: true, isDisabled: true}, [
          sideItem({label: 'Weekly', href: '#weekly'}),
          sideItem({label: 'Archived', href: '#archived', isDisabled: true}),
        ]),
        sideItem({label: 'Projects', icon: FolderIcon, collapsible: true, isDisabled: true}, [
          sideItem({label: 'Website', href: '#website'}),
          sideItem({label: 'Mobile app', href: '#mobile'}),
        ]),
      ]),
    ], undefined, {'aria-label': 'Main'}),
  ])),
  navStory('DisabledParentsCollapsed', 'Disabled Parents (Collapsed Rail)', () =>
    sideNav([
      sideSection('Main', [
        sideItem({label: 'Reports', icon: ChartBarIcon, href: '#reports', isDisabled: true}, [
          sideItem({label: 'Weekly', href: '#weekly'}),
        ]),
        sideItem({label: 'Projects', icon: FolderIcon, isDisabled: true}, [
          sideItem({label: 'Website', href: '#website'}),
        ]),
      ]),
    ], undefined, {'aria-label': 'Main', collapsible: {isCollapsed: true, hasButton: false}})),
  navStory('CollapsibleTurnedOff', 'Collapsible Turned Off', () => h(collapsibleTurnedOff)),
  navStory('SectionSubtitle', 'Section / Subtitle', () => sideNav([
    sideSection('Recent', [
      sideItem({label: 'Atlas', icon: FolderIcon, href: '/atlas'}), sideItem({label: 'Beacon', icon: FolderIcon, href: '/beacon'}),
    ], {subtitle: 'Last 7 days', endContent: h(Badge, {label: '3'})}),
  ])),
  navStory('CollapseButtonOutside', 'Collapse Button Outside', () => h(collapseButtonOutside)),
  navStory('CollapsedHeaderMenu', 'Collapsed Header with Menu', () => sideNav([
    sideSection('Navigation', [sideItem({...currentDashboard, selectedIcon: undefined}), sideItem(settings)]),
  ], sideHeading('Product Name', {
    subheading: 'Business Account',
    menu: h(NavHeadingMenu, null, {default: () => ['Personal Account', 'Acme Corp', 'Sign out'].map(label =>
      h(NavHeadingMenuItem, {key: label, label, onClick: () => {}}),
    )}),
  }), {collapsible: {defaultIsCollapsed: true}})),
  navStory('ItemSizes', 'Item Sizes', () => sideNav([
    sideSection('Sizes', [
      sideItem({label: 'Small row', icon: HomeIcon, href: '/small', size: 'sm'}),
      sideItem({label: 'Medium row', icon: FolderIcon, href: '/medium', size: 'md'}),
      sideItem({label: 'Large row', icon: ChartBarIcon, href: '/large', size: 'lg'}),
    ]),
  ], sideHeading())),
  navStory('HiddenHeaderEndContentAction', 'Section / Hidden header with an end content action', () => sideNav([
    sideSection('Main', [sideItem({label: 'Alpha', icon: FolderIcon, href: '/alpha'})]),
    sideSection('Projects', [sideItem({label: 'Beacon', icon: FolderIcon, href: '/beacon'})],
      {isHeaderHidden: true, endContent: h(Button, {label: 'Add project', variant: 'ghost', size: 'sm'})}),
  ])),
  navStory('CollapsedRailEndContentAction', 'Section / Collapsed rail with an end content action', () => sideNav([
    sideSection('Main', [sideItem({label: 'Alpha', icon: FolderIcon, href: '/alpha'})]),
    sideSection('Projects', [sideItem({label: 'Beacon', icon: FolderIcon, href: '/beacon'})],
      {endContent: h(Button, {label: 'Add project', variant: 'ghost', size: 'sm'})}),
  ], undefined, {collapsible: {defaultIsCollapsed: true, hasButton: false}})),
];

const collapsibleTurnedOff = defineComponent({
  name: 'SideNavStoryCollapsibleTurnedOff',
  setup() {
    const isCollapsible = ref(true);
    return () => h(VStack, {gap: 3}, {default: () => [
      h(Button, {
        label: isCollapsible.value ? 'Turn collapsible off' : 'Turn collapsible on',
        onClick: () => { isCollapsible.value = !isCollapsible.value; },
      }),
      h('div', {style: {height: '360px'}}, [
        sideNav([
          sideSection('Projects', [
            sideItem({
              label: 'Documents', icon: DocumentTextIcon,
              collapsible: isCollapsible.value ? {defaultIsCollapsed: true} : false,
            }, linkedItems([['Drafts', '/documents/drafts'], ['Published', '/documents/published']])),
          ]),
        ], sideHeading()),
      ]),
    ]});
  },
});

const collapseButtonOutside = defineComponent({
  name: 'SideNavStoryCollapseButtonOutside',
  setup() {
    const isCollapsed = ref(false);
    return () => {
      const collapsible = {isCollapsed: isCollapsed.value, onCollapsedChange: (next: boolean) => { isCollapsed.value = next; }};
      return h('div', {style: {display: 'flex', gap: '16px', height: '360px'}}, [
        sideNav([
          sideSection('Main', [
            sideItem({label: 'Dashboard', icon: HomeIcon, href: '/dashboard'}),
            sideItem({label: 'Projects', icon: FolderIcon, href: '/projects'}),
          ]),
        ], undefined, {collapsible: {...collapsible, hasButton: false}}),
        h(SideNavCollapseButton, {collapsible, label: 'Toggle sidebar'}),
      ]);
    };
  },
});

const collapseFocusWithToggle = collapseFocus(true);
const collapseFocusWithoutToggle = collapseFocus(false);

export default stories;
