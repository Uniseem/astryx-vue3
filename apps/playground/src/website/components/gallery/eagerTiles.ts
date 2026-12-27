// Copyright (c) Meta Platforms, Inc. and affiliates.
//
// The twelve eager gallery tiles: upstream server-renders their showcase
// HTML into the index payload, so the exact markup is embedded here from the
// example-blocks snapshots. Everything else resolves through
// galleryShowcaseResolvers; components with neither render a bare gray tile
// upstream (no inert frame), which hasGalleryShowcase encodes.

import ButtonData from '../../data/example-blocks/Button.json';
import ButtonGroupData from '../../data/example-blocks/ButtonGroup.json';
import DropdownMenuData from '../../data/example-blocks/DropdownMenu.json';
import IconButtonData from '../../data/example-blocks/IconButton.json';
import LinkData from '../../data/example-blocks/Link.json';
import MoreMenuData from '../../data/example-blocks/MoreMenu.json';
import SegmentedControlData from '../../data/example-blocks/SegmentedControl.json';
import ToggleButtonData from '../../data/example-blocks/ToggleButton.json';
import ToggleButtonGroupData from '../../data/example-blocks/ToggleButtonGroup.json';
import ToolbarData from '../../data/example-blocks/Toolbar.json';
import ChatComposerData from '../../data/example-blocks/ChatComposer.json';
import ChatLayoutData from '../../data/example-blocks/ChatLayout.json';
import {galleryShowcaseResolvers} from './galleryShowcases';

export const eagerShowcaseHtml: Readonly<Record<string, string | null>> = {
  Button: ButtonData.showcase?.html ?? null,
  ButtonGroup: ButtonGroupData.showcase?.html ?? null,
  DropdownMenu: DropdownMenuData.showcase?.html ?? null,
  IconButton: IconButtonData.showcase?.html ?? null,
  Link: LinkData.showcase?.html ?? null,
  MoreMenu: MoreMenuData.showcase?.html ?? null,
  SegmentedControl: SegmentedControlData.showcase?.html ?? null,
  ToggleButton: ToggleButtonData.showcase?.html ?? null,
  ToggleButtonGroup: ToggleButtonGroupData.showcase?.html ?? null,
  Toolbar: ToolbarData.showcase?.html ?? null,
  ChatComposer: ChatComposerData.showcase?.html ?? null,
  ChatLayout: ChatLayoutData.showcase?.html ?? null,
};

/** True when upstream renders a showcase tile for this component — either
 *  one of the twelve eager SSR tiles or a lazy generated showcase. Components
 *  without either render a bare gray box upstream (no inert frame at all). */
export function hasGalleryShowcase(name: string): boolean {
  return (eagerShowcaseHtml[name] ?? null) != null || name in galleryShowcaseResolvers;
}
