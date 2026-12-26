// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Checks the nearest-x index against the upstream scan oracle on generated layouts. */
import {describe, it, expect} from 'vitest';
import {
  INDEX_MIN_POINTS,
  buildNearestX,
  needsIndex,
  scanNearestX,
} from './nearestX';
import type {
  ChartPointerEvent,
  ResolvedPoint,
} from './types';

type Layout = Map<string, ResolvedPoint[]>;

/** Chart's pointer scan before the lookup existed, kept here as the oracle. */
function scanNearest(
  resolved: Layout,
  x: number,
): ChartPointerEvent['nearest'] {
  let nearest: ChartPointerEvent['nearest'] = null;
  let bestXDist = Infinity;
  for (const [seriesKey, points] of resolved) {
    for (const p of points) {
      const xDist = Math.abs(p.px - x);
      if (xDist < bestXDist) {
        bestXDist = xDist;
        nearest = {...p, seriesKey};
      }
    }
  }
  return nearest;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A point that also carries a field a mark may add, to check the copy. */
function pt(px: number, dataIndex: number, tag = ''): ResolvedPoint {
  return {px, py: dataIndex, py0: 0, dataIndex, tag} as ResolvedPoint;
}

const WIDTH = 600;

const PX_MODES = [
  'ascending',
  'descending',
  'shuffled',
  'band',
  'grouped',
  'integerGrid',
  'clipped',
  'roundingTies',
  'huge',
  'signedZero',
] as const;
type PxMode = (typeof PX_MODES)[number];

function pxFor(
  mode: PxMode,
  i: number,
  n: number,
  s: number,
  rnd: () => number,
) {
  const step = WIDTH / Math.max(n, 1);
  switch (mode) {
    case 'ascending':
      return i * step;
    case 'descending':
      return WIDTH - i * step;
    case 'shuffled':
      return rnd() * WIDTH;
    case 'band':
      // Every series sits at the same category centers.
      return (i % 12) * 50 + 25;
    case 'grouped':
      return (i % 12) * 50 + 10 + s * 8;
    case 'integerGrid':
      return Math.floor(rnd() * 20);
    case 'clipped':
      return -200 + rnd() * (WIDTH + 400);
    case 'roundingTies':
      // Gaps far below the rounding step of the distances.
      return 1e6 + Math.floor(rnd() * 8) * 1e-10;
    case 'huge':
      return (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.5 ? 1.7e308 : rnd() * 1e300);
    case 'signedZero':
      return rnd() < 0.5 ? -0 : rnd() < 0.5 ? 0 : rnd() * 3;
  }
}

const NON_FINITE = [Number.NaN, Infinity, -Infinity];

interface Case {
  layout: Layout;
  cursors: number[];
  partitions: string[];
}

function generate(seed: number): Case {
  const rnd = seededRandom(seed);
  const mode = PX_MODES[seed % PX_MODES.length]!;
  const seriesCount = Math.floor(rnd() * 7);
  const big = seed % 97 === 0;
  // The rate cycles over a different digit of the seed than the mode, so
  // every x mode meets every rate.
  const rateSlot = Math.floor(seed / PX_MODES.length) % 5;
  const nonFiniteRate = rateSlot === 0 ? 0.3 : rateSlot === 1 ? 1 : 0;
  const partitions = [
    `mode:${mode}`,
    `mode:${mode}:rate:${nonFiniteRate}`,
    `series:${Math.min(seriesCount, 3)}`,
  ];
  if (big) {
    partitions.push('points:large');
  }
  if (nonFiniteRate === 1) {
    partitions.push('px:allNonFinite');
  }
  if (nonFiniteRate === 0.3) {
    partitions.push('px:someNonFinite');
  }

  const layout: Layout = new Map();
  for (let s = 0; s < seriesCount; s++) {
    const n = big ? 2000 : Math.floor(rnd() * 40);
    if (n === 0) {
      partitions.push('series:empty');
    }
    const points: ResolvedPoint[] = [];
    for (let i = 0; i < n; i++) {
      const px =
        rnd() < nonFiniteRate
          ? NON_FINITE[Math.floor(rnd() * 3)]!
          : pxFor(mode, i, n, s, rnd);
      points.push(pt(px, i, `${s}:${i}`));
    }
    layout.set(`k${seed}-${s}`, points);
  }

  const finite = [...layout.values()]
    .flat()
    .map(p => p.px)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const cursors: number[] = [Number.NaN, Infinity, -Infinity, -0, 0, 1e308];
  for (let k = 0; k < 12; k++) {
    cursors.push(-100 + rnd() * (WIDTH + 200));
  }
  for (let k = 0; k < 8 && finite.length > 0; k++) {
    const j = Math.floor(rnd() * finite.length);
    // Exactly on a point, and exactly between two neighbours.
    cursors.push(finite[j]!);
    if (j + 1 < finite.length) {
      cursors.push((finite[j]! + finite[j + 1]!) / 2);
    }
  }
  if (mode === 'roundingTies') {
    // Far from the points, distances round together on both sides.
    cursors.push(1e6 + 0.5e-10, 1e6 - 1, 1e6 + 3e-10);
    for (let k = 0; k < 6; k++) {
      cursors.push(-1e6 - rnd() * 1e9, 3e6 + rnd() * 1e9);
    }
  }
  return {layout, cursors, partitions};
}

describe('nearest x lookup', () => {
  it('returns what the series-order scan returns on generated layouts', () => {
    const seen = new Map<string, number>();
    let comparisons = 0;
    let picks = 0;
    for (let seed = 1; seed <= 3000; seed++) {
      const {layout, cursors, partitions} = generate(seed);
      const count = (key: string) => seen.set(key, (seen.get(key) ?? 0) + 1);
      const nearest = buildNearestX(layout);
      if (needsIndex(layout)) {
        count('phase:indexReady');
      }
      for (const x of cursors) {
        const expected = scanNearest(layout, x);
        const actual = nearest(x);
        // Chart scans until a layout's index exists.
        expect(scanNearestX(layout, x), `scan, seed ${seed}, x ${x}`).toEqual(
          expected,
        );
        if (expected) {
          picks++;
          const d = Math.abs(expected.px - x);
          const tied = new Set<number>();
          for (const points of layout.values()) {
            for (const p of points) {
              if (Math.abs(p.px - x) === d) {
                tied.add(p.px);
              }
            }
          }
          const tiedPx = [...tied];
          if (tiedPx.filter(px => px < x).length > 1) {
            count('tie:roundedLeft');
          }
          if (tiedPx.filter(px => px > x).length > 1) {
            count('tie:roundedRight');
          }
          if (tiedPx.some(px => px < x) && tiedPx.some(px => px > x)) {
            count('tie:bothSides');
          }
        } else {
          count('result:null');
        }
        expect(actual, `seed ${seed}, x ${x}`).toEqual(expected);
        comparisons++;
      }
      for (const p of partitions) {
        seen.set(p, (seen.get(p) ?? 0) + 1);
      }
    }
    expect(comparisons).toBeGreaterThan(80_000);
    expect(picks).toBeGreaterThan(40_000);
    for (const p of [
      ...PX_MODES.flatMap(m => [
        `mode:${m}`,
        `mode:${m}:rate:0`,
        `mode:${m}:rate:0.3`,
        `mode:${m}:rate:1`,
      ]),
      'series:0',
      'series:1',
      'series:2',
      'series:3',
      'series:empty',
      'points:large',
      'px:allNonFinite',
      'px:someNonFinite',
      'result:null',
      'tie:roundedLeft',
      'tie:roundedRight',
      'tie:bothSides',
      'phase:indexReady',
    ]) {
      expect(seen.get(p) ?? 0, p).toBeGreaterThan(5);
    }
  });

  it('gives a layout an index from INDEX_MIN_POINTS points', () => {
    const layout = (n: number) =>
      new Map([['a', Array.from({length: n}, (_, i) => pt(i, i))]]);
    expect(needsIndex(layout(INDEX_MIN_POINTS - 1))).toBe(false);
    expect(needsIndex(layout(INDEX_MIN_POINTS))).toBe(true);
  });
});
