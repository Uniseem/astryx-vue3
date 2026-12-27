/** 移植上游 tokens/ColorTokenTable.tsx + ColorSwatch.tsx + modeColumns.tsx。
 * 双列 Light/Dark：每列 ContextSwatch + 大写 hex 的 ColorValueText；
 * 列宽由 --docs-color-mode-column（桌面 144px / 手机 68px）控制。 */
import {defineComponent, h} from 'vue';
import {HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Table, pixel, proportional, type TablePlugin} from '@syntrofic/core/Table';
import {getNeutralTokensByPrefix, resolveTokenForMode} from './helpers';
import type {TokenTableProps} from './types';

const MODES = ['light', 'dark'] as const;

/** 上游 PHONE_HEADERS：双列色表的列头（手机即全量）。 */
const PHONE_HEADERS = {light: 'Light', dark: 'Dark'} as const;
const PHONE_MODE_COLUMN = 68;
const MODE_COLUMN_WIDTH = 'var(--docs-color-mode-column)';

/** 上游 hexInCapitals：hex 色值大写，函数名与令牌名保持原样。 */
function hexInCapitals(value: string): string {
  return value.replace(/#[0-9a-f]{3,8}\b/gi, hex => hex.toUpperCase());
}

/** 上游 ContextSwatch：mode 表面上的色板，半透明色呈现其 mode 合成结果。 */
function ContextSwatch(props: {value: string; surface: 'light' | 'dark'}) {
  return h(
    'span',
    {
      class: 'docs-token-surface',
      style: {
        backgroundColor: props.surface === 'light' ? '#FFFFFF' : '#1C1C1E',
        colorScheme: props.surface,
      },
    },
    [h('span', {class: 'docs-token-surface-inner', style: {backgroundColor: props.value}})],
  );
}
ContextSwatch.props = ['value', 'surface'];

/** 上游 Swatch：无 mode 语境的单色板（非双列分支）。 */
function Swatch(props: {value: string}) {
  return h('span', {class: 'docs-token-swatch', style: {backgroundColor: props.value}});
}
Swatch.props = ['value'];

/** 上游 ColorValueText：色值文本，hex 大写；手机上隐藏（CSS 媒体查询）。 */
function ColorValueText(props: {value: string}) {
  return h(Text, {type: 'code', color: 'secondary', class: 'docs-color-value'}, () =>
    hexInCapitals(props.value),
  );
}
ColorValueText.props = ['value'];

function ModeValue(props: {value: string; mode: 'light' | 'dark'}) {
  return h(HStack, {gap: 2, vAlign: 'center'}, () => [
    h(ContextSwatch, {value: props.value, surface: props.mode}),
    h(ColorValueText, {value: props.value}),
  ]);
}
ModeValue.props = ['value', 'mode'];

/** 上游 modeColumnWidths 插件：mode 列宽走 --docs-color-mode-column。 */
function modeColumnWidths(): TablePlugin<Record<string, unknown>> {
  return {
    transformTable: props => ({
      ...props,
      htmlProps: {
        ...props.htmlProps,
        class: `${(props.htmlProps.class as string | undefined) ?? ''} docs-color-mode-columns`.trim(),
      },
    }),
    transformHeaderCell: (props, column) =>
      column.key === 'light' || column.key === 'dark'
        ? {
            ...props,
            htmlProps: {
              ...props.htmlProps,
              style: {
                ...(props.htmlProps.style as Record<string, string> | undefined),
                width: MODE_COLUMN_WIDTH,
                minWidth: MODE_COLUMN_WIDTH,
              },
            },
          }
        : props,
  };
}

export const ColorTokenTable = defineComponent(
  (props: TokenTableProps & {prefix?: string}) => () => {
    const prefix = props.prefix ?? '--color-';
    const data = getNeutralTokensByPrefix(prefix).map(name => ({
      tokenName: name,
      light: resolveTokenForMode(name, 'light'),
      dark: resolveTokenForMode(name, 'dark'),
    }));
    // 上游 hasDualMode 恒为 true：只保留双列分支的结构，单列分支同步移植。
    const isDual = true;
    if (isDual) {
      return h(Table, {
        data: data as Record<string, unknown>[],
        plugins: {modeColumnWidths: modeColumnWidths()},
        columns: [
          {key: 'tokenName', header: 'Token', width: proportional(1, {minWidth: 110})},
          ...MODES.map(mode => ({
            key: mode,
            header: PHONE_HEADERS[mode],
            width: pixel(PHONE_MODE_COLUMN),
            renderCell: (item: Record<string, unknown>) =>
              h(ModeValue, {value: item[mode] as string, mode}),
          })),
        ],
        density: 'spacious',
        dividers: 'rows',
      });
    }
    return h(Table, {
      data: data as Record<string, unknown>[],
      columns: [
        {key: 'tokenName', header: 'Token', width: pixel(260)},
        {
          key: 'light',
          header: 'Value',
          renderCell: (item: Record<string, unknown>) =>
            h(HStack, {gap: 2, vAlign: 'center'}, () => [
              h(Swatch, {value: item.light as string}),
              h(ColorValueText, {value: item.light as string}),
            ]),
        },
      ],
      density: 'spacious',
      dividers: 'rows',
    });
  },
  {props: ['theme', 'prefix'], name: 'ColorTokenTable'},
);

/** 上游 DataColorTokenTable：Data Visualization Tokens 章节（--color-data- 前缀）。 */
export const DataColorTokenTable = defineComponent(
  (props: TokenTableProps) => () => h(ColorTokenTable, {theme: props.theme, prefix: '--color-data-'}),
  {props: ['theme'], name: 'DataColorTokenTable'},
);
