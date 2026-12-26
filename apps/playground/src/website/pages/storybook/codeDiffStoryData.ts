// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/CodeDiff in Astryx Storybook main @ c753a1b4 (MIT).
// TOTAL / TOTAL_TAIL / CHANGE_SET / LONG_LINES 逐字复制上游
// apps/storybook/stories/CodeDiff.stories.tsx。

export const TOTAL_TAIL = `
export function isEmpty(items: CartItem[]) {
  return items.length === 0;
}

export function itemCount(items: CartItem[]) {
  return items.reduce((count, item) => count + item.quantity, 0);
}

export function hasItem(items: CartItem[], sku: string) {
  return items.some(item => item.sku === sku);
}

export function withoutItem(items: CartItem[], sku: string) {
  return items.filter(item => item.sku !== sku);
}

export function withQuantity(
  items: CartItem[],
  sku: string,
  quantity: number,
) {
  return items.map(item => (item.sku === sku ? {...item, quantity} : item));
}

/** Format a cart total for display. */
export function formatTotal(total: number, currency: string) {
  const formatter = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: DIGITS,
  });
  return formatter.format(total);
}
`;

export const TOTAL = {
  path: 'src/cart/total.ts',
  before: `import type {CartItem} from './types';

/**
 * Sum the price of every item in the cart.
 */
export function cartTotal(items: CartItem[], discount = 0) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.quantity * (1 - discount);
  }
  return total;
}
${TOTAL_TAIL.replace('DIGITS', '3')}`,
  after: `import type {CartItem} from './types';
import {roundCurrency} from '../money';

/**
 * Sum the price of every item in the cart, applying the discount once
 * after the subtotal so rounding errors do not compound per item.
 */
export function cartTotal(items: CartItem[], discount = 0): number {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  return roundCurrency(subtotal * (1 - discount));
}
${TOTAL_TAIL.replace('DIGITS', '2')}`,
};

/** A change set as `git diff` prints it: an edit, an added file, a rename, and a binary file. */
export const CHANGE_SET = `diff --git a/src/cart/total.ts b/src/cart/total.ts
index 3b18e51..a9c2f7d 100644
--- a/src/cart/total.ts
+++ b/src/cart/total.ts
@@ -1,3 +1,4 @@
 import type {CartItem} from './types';
+import {roundCurrency} from '../money';
 /**
- * Sum the price of every item in the cart.
+ * Sum the price of every item in the cart, rounded to whole cents.
diff --git a/src/money.ts b/src/money.ts
new file mode 100644
index 0000000..e69de29
--- /dev/null
+++ b/src/money.ts
@@ -0,0 +1,4 @@
+/** Round to whole cents. */
+export function roundCurrency(value: number): number {
+  return Math.round(value * 100) / 100;
+}
diff --git a/src/cart/legacy.ts b/src/cart/legacyTotals.ts
similarity index 100%
rename from src/cart/legacy.ts
rename to src/cart/legacyTotals.ts
diff --git a/public/receipt.png b/public/receipt.png
index 1111111..2222222 100644
Binary files a/public/receipt.png and b/public/receipt.png differ
`;

export const LONG_LINES = {
  path: 'src/cart/discounts.ts',
  before: `import type {CartItem} from './types';
export const discountFor = (item: CartItem, rules: ReadonlyArray<{sku: string; percent: number}>) => rules.find(rule => rule.sku === item.sku)?.percent ?? 0;

export const NO_DISCOUNT = 0;
`,
  after: `import type {CartItem} from './types';
export const discountFor = (item: CartItem, rules: ReadonlyArray<{sku: string; percent: number; expiresAt?: number}>) => rules.find(rule => rule.sku === item.sku && (rule.expiresAt == null || rule.expiresAt > Date.now()))?.percent ?? 0;

export const NO_DISCOUNT = 0;
`,
};
