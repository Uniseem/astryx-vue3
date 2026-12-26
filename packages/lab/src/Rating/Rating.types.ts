// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {BaseProps} from '@syntrofic/core/BaseProps';

export type RatingSize = 'sm' | 'md' | 'lg';
export interface RatingProps extends /* @vue-ignore */ Omit<BaseProps<HTMLDivElement>, 'children' | 'onChange' | 'role' | 'aria-label'> {
  label: string;
  value: number | null;
  onChange?: (value: number | null) => void;
  max?: number;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  isClearable?: boolean;
  size?: RatingSize;
  getStarLabel?: (star: number, max: number) => string;
  className?: string;
  xstyle?: BaseProps<HTMLDivElement>['xstyle'];
}
