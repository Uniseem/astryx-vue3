// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {BaseProps} from '@syntrofic/core/BaseProps';

export interface RubySegment {
  text: string;
  reading?: string | null;
}

export interface RubyAnnotationProps extends /* @vue-ignore */ BaseProps<HTMLSpanElement> {
  segments: RubySegment[];
  hasReadings?: boolean;
  annotationLang?: string;
  lang?: string;
  annotationRatio?: number;
  className?: string;
  xstyle?: BaseProps<HTMLSpanElement>['xstyle'];
}
