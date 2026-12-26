// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {RubySegment} from './RubyAnnotation.types';

export function segmentsToText(segments: RubySegment[]): string {
  return segments.map(s => s.text).join('');
}
