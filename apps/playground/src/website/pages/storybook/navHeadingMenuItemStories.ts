// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {NavHeadingMenu, NavHeadingMenuItem} from '@syntrofic/core';
import {ArrowRightStartOnRectangleIcon, UserIcon} from './themeAndNavStoryIcons';
import {BellIcon} from './navigationStoryIcons';
import type {Fixture} from './storyCatalog';

const stories: readonly Fixture[] = [
  {name: 'States', layout: 'padded', view: () => h('div', {style: {maxWidth: '280px'}}, [
    h(NavHeadingMenu, {'aria-label': 'Account'}, {default: () => [
      h(NavHeadingMenuItem, {
        label: 'Profile',
        description: 'Manage your account',
        icon: UserIcon,
        href: '#',
      }),
      h(NavHeadingMenuItem, {
        label: 'Sign out',
        icon: ArrowRightStartOnRectangleIcon,
        onClick: () => {},
      }),
      h(NavHeadingMenuItem, {label: 'Billing', href: '#', isDisabled: true}),
      h(NavHeadingMenuItem, {label: 'Admin', onClick: () => {}, isDisabled: true}),
      h(NavHeadingMenuItem, {
        label: 'Organization-wide notification preferences and delivery schedules',
        description: 'Choose which teams receive digests, alerts, and weekly summaries',
        icon: BellIcon,
        href: '#',
      }),
    ]}),
  ])},
];

export default stories;
