// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {BaseProps} from '@syntrofic/core/BaseProps';

export interface RichTextEditorLinkPopoverPluginProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  hasNewTabLinks?: boolean;
  className?: string;
  xstyle?: BaseProps<HTMLDivElement>['xstyle'];
}
