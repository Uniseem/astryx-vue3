<script setup lang="ts">
// Adapted from meta/astryx apps/sandbox (raw)/pages/menu-grow-cases/page.tsx,
// © Meta Platforms, Inc. and affiliates (MIT).
//
// A bare page of large DropdownMenus and a Popover, spread down a page that
// scrolls with the document: how menus grow out of their trigger and shrink
// back. A tall menu that scrolls, a wide one and a filter menu with many
// rows; nested sub-menus, menus at each edge, one that flips above, and a
// Popover.
import {Button} from '@syntrofic/core/Button';
import {DropdownMenu, type DropdownMenuOption} from '@syntrofic/core/DropdownMenu';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Popover} from '@syntrofic/core/Popover';
import {Heading, Text} from '@syntrofic/core/Text';

const SHORT: DropdownMenuOption[] = [
  {label: 'Edit'},
  {label: 'Duplicate'},
  {label: 'Share'},
  {label: 'Delete', variant: 'destructive'},
];

const TALL: DropdownMenuOption[] = Array.from({length: 40}, (_, index) => ({
  label: `Project ${index + 1}`,
}));

const WIDE: DropdownMenuOption[] = [
  {
    label: 'Export the whole workspace as a spreadsheet',
    description: 'Every table, with its filters and hidden columns',
  },
  {
    label: 'Copy a link that opens this exact view',
    description: 'Sorting, grouping and the scroll position travel with it',
  },
  {
    label: 'Send a weekly summary to the team channel',
    description: 'Every Monday morning, in the channel time zone',
  },
];

function section(title: string, labels: string[]): DropdownMenuOption {
  return {type: 'section', title, items: labels.map(label => ({label}))} as DropdownMenuOption;
}

const FILTERS: DropdownMenuOption[] = [
  section('Status', ['Open', 'In progress', 'In review', 'Blocked', 'Done']),
  {type: 'divider'} as DropdownMenuOption,
  section('Priority', ['Urgent', 'High', 'Medium', 'Low']),
  {type: 'divider'} as DropdownMenuOption,
  section('Owner', [
    'Anyone',
    'Me',
    'My team',
    'Unassigned',
    'Recently active',
    'Former members',
  ]),
  {type: 'divider'} as DropdownMenuOption,
  section('Labels', [
    'Bug',
    'Feature',
    'Design',
    'Docs',
    'Performance',
    'Accessibility',
    'Security',
    'Mobile',
  ]),
];

const NESTED: DropdownMenuOption[] = [
  {label: 'New file'},
  {
    label: 'Move to',
    items: [
      {label: 'Inbox'},
      {
        label: 'Projects',
        items: [
          {label: 'Website'},
          {label: 'Mobile app'},
          {
            label: 'Archive',
            items: [{label: '2024'}, {label: '2025'}, {label: '2026'}],
          },
        ],
      },
      {label: 'Shared with me'},
    ],
  } as DropdownMenuOption,
  {
    label: 'Share',
    items: [{label: 'Copy link'}, {label: 'Email'}, {label: 'Message'}],
  } as DropdownMenuOption,
  {label: 'Delete', variant: 'destructive'},
];

const FILLER = Array.from({length: 12}, (_, index) => `Row ${index + 1}`);
const FILTER_STATUSES = ['Open', 'In progress', 'In review', 'Done'];
</script>

<template>
  <VStack :gap="6" :padding="4">
    <HStack justify="between">
      <DropdownMenu :button="{label: 'Top left'}" :items="SHORT" />
      <DropdownMenu :button="{label: 'Top right'}" :items="SHORT" alignment="end" />
    </HStack>
    <VStack :gap="1">
      <Heading :level="1">Menu grow cases</Heading>
      <Text color="secondary">
        Tap or hold each trigger: the menu grows out of it and shrinks back
        into it. The Popover below grows the same way.
      </Text>
    </VStack>
    <VStack :gap="2">
      <Text weight="semibold">A tall menu that scrolls (40 rows)</Text>
      <DropdownMenu :button="{label: 'Projects'}" :items="TALL" />
    </VStack>
    <VStack :gap="2">
      <Text weight="semibold">A wide menu</Text>
      <DropdownMenu :button="{label: 'Export'}" :items="WIDE" :menu-width="360" />
    </VStack>
    <VStack :gap="2">
      <Text weight="semibold">A filter menu with many rows in sections</Text>
      <DropdownMenu :button="{label: 'Filters'}" :items="FILTERS" :menu-max-height="520" />
    </VStack>
    <VStack :gap="2">
      <Text v-for="row in FILLER" :key="row" color="secondary">{{ row }}</Text>
    </VStack>
    <VStack :gap="2">
      <Text weight="semibold">Nested sub-menus</Text>
      <DropdownMenu :button="{label: 'File'}" :items="NESTED" />
    </VStack>
    <VStack :gap="2">
      <Text weight="semibold">A Popover, for comparison</Text>
      <Popover label="Filter" :width="280">
        <Button label="Popover" />
        <template #content>
          <VStack :gap="2" :padding="3">
            <Text weight="semibold">Filter</Text>
            <Text v-for="label in FILTER_STATUSES" :key="label">{{ label }}</Text>
          </VStack>
        </template>
      </Popover>
    </VStack>
    <VStack :gap="2">
      <Text weight="semibold">At the side edges</Text>
      <HStack justify="between">
        <DropdownMenu :button="{label: 'Left edge'}" :items="FILTERS" />
        <DropdownMenu :button="{label: 'Right edge'}" :items="WIDE" alignment="end" />
      </HStack>
    </VStack>
    <VStack :gap="2">
      <Text v-for="row in FILLER" :key="`b-${row}`" color="secondary">{{ row }}</Text>
    </VStack>
    <VStack :gap="2">
      <Text weight="semibold">At the bottom: scroll to the end, and it flips above</Text>
      <HStack justify="between">
        <DropdownMenu :button="{label: 'Bottom left'}" :items="FILTERS" />
        <DropdownMenu :button="{label: 'Bottom right'}" :items="NESTED" alignment="end" />
      </HStack>
    </VStack>
  </VStack>
</template>
