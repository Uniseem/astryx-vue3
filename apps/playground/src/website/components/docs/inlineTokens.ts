/**
 * 行内 markdown 子集的解析半 —— 逐字移植上游 apps/docsite/src/components/docs/inlineTokens.ts。
 *
 * 刻意不做完整 markdown parser：超过「label 整体是一个代码 span」的嵌套保持字面量，
 * 与文档作者实际写法一致。
 */

/** One piece of an authored inline string. */
export type InlineToken =
  | {type: 'text'; value: string}
  | {type: 'code'; value: string}
  | {type: 'swatch'; token: string; mode: 'light' | 'dark'}
  | {
      type: 'link';
      href: string;
      /** Label text, with the backticks stripped when `isCodeLabel` is true. */
      label: string;
      /** True when the entire label was a single code span. */
      isCodeLabel: boolean;
    };

/** A swatch tag or the plain text around it. */
export type SwatchTextToken =
  | {type: 'text'; value: string}
  | {type: 'swatch'; token: string; mode: 'light' | 'dark'};

/**
 * 上游 swatch 标签语法（generated/swatchGrammar.ts 的常量，逐字保留）：
 * 整标签 `{@swatch --color-x light|dark}`；转义形式 `{@@swatch` 少渲染一个 `@`。
 */
export const SWATCH_GRAMMAR = {
  tag: '\\{@swatch +(--color-[a-z0-9-]+) +(light|dark) *\\}',
  escaped: '\\{@@(@*)swatch',
} as const;

/** How an escaped tag shows: with one `@` fewer. */
export function unescapedSwatch(extraAts: string): string {
  return `{@${extraAts}swatch`;
}

// Group order: code, link label, link href, swatch token, swatch mode,
// escaped tag's extra `@`s. The swatch groups come from the CLI's grammar.
const TOKEN = new RegExp(
  `\`([^\`]+)\`|\\[([^\\]]+)\\]\\(([^)]+)\\)|${SWATCH_GRAMMAR.tag}|${SWATCH_GRAMMAR.escaped}`,
  'g',
);

/** A link label that is entirely one code span, e.g. [`<Theme>`](/x). */
const CODE_LABEL = /^`([^`]+)`$/;

/**
 * Split an authored inline string into text, code, link, and swatch tokens.
 * An escaped tag, `{@@swatch …}`, is text with one `@` fewer.
 */
export function tokenizeInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  // An escaped swatch tag is text: it joins the text around it.
  const pushText = (value: string) => {
    const last = tokens[tokens.length - 1];
    if (last?.type === 'text') {
      last.value += value;
    } else {
      tokens.push({type: 'text', value});
    }
  };

  for (const match of text.matchAll(TOKEN)) {
    if (match.index > lastIndex) {
      pushText(text.slice(lastIndex, match.index));
    }

    const [whole, code, linkLabel, linkHref, token, mode, escapedAts] = match;
    if (token != null && mode != null) {
      tokens.push({type: 'swatch', token, mode: mode as 'light' | 'dark'});
    } else if (escapedAts != null) {
      pushText(unescapedSwatch(escapedAts));
    } else if (code != null) {
      tokens.push({type: 'code', value: code});
    } else if (linkLabel != null && linkHref != null) {
      const codeLabel = CODE_LABEL.exec(linkLabel);
      tokens.push({
        type: 'link',
        href: linkHref,
        label: codeLabel != null ? codeLabel[1] : linkLabel,
        isCodeLabel: codeLabel != null,
      });
    }

    lastIndex = match.index + whole.length;
  }

  if (lastIndex < text.length) {
    pushText(text.slice(lastIndex));
  }

  return tokens;
}

/**
 * A link label that is not one code span, as text and swatch tags. A code
 * span in the label stays text with its backticks, as before, and a tag in
 * it stays as written.
 */
export function tokenizeLinkLabel(label: string): SwatchTextToken[] {
  const tokens: SwatchTextToken[] = [];
  const pushText = (value: string) => {
    const last = tokens[tokens.length - 1];
    if (last?.type === 'text') {
      last.value += value;
    } else {
      tokens.push({type: 'text', value});
    }
  };
  // A label holds no `]`, so it holds no link: only text, code and tags.
  for (const token of tokenizeInline(label)) {
    if (token.type === 'swatch') {
      tokens.push(token);
    } else if (token.type === 'code') {
      pushText(`\`${token.value}\``);
    } else if (token.type === 'text') {
      pushText(token.value);
    }
  }
  return tokens;
}
