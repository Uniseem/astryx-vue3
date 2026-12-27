// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import {dracula, githubLight, nord, SyntaxTheme, type SyntaxThemeDefinition} from '@syntrofic/core/theme/syntax';
import {githubDark} from '@syntrofic/core/theme/syntax';
import {allSyntaxPresets, cyberpunk, individualThemes, sampleCode, shortCode} from './codeThemeStoryData';
import type {Fixture} from './storyCatalog';

const darkDev = defineTheme({
  name: 'dark-dev',
  syntax: dracula,
  tokens: {'--color-background-surface': '#282a36', '--color-text-primary': '#f8f8f2'},
});
const code = (value: string, title: string, hasLineNumbers = false) =>
  h(CodeBlock, {code: value, language: 'typescript', title, hasLineNumbers});
const themed = (theme: SyntaxThemeDefinition, render: () => VNodeChild, key?: string) =>
  h(SyntaxTheme, {theme, key}, {default: render});
const fixture = (name: string, render: () => VNodeChild, layout?: Fixture['layout']): Fixture => ({
  name, layout, view: defineComponent({name: `CodeThemeStory${name}`, setup: () => render}),
});


// Nested themes — code inside a nested Theme takes that Theme's colors.
const accentTheme = defineTheme({
  name: 'own-accent',
  tokens: {'--color-text-accent': 'rgb(200, 0, 100)'},
});
const accentPairTheme = defineTheme({
  name: 'own-accent-pair',
  tokens: {'--color-text-accent': ['rgb(10, 10, 10)', 'rgb(250, 200, 0)']},
});
const paletteTheme = defineTheme({
  name: 'own-palette',
  syntax: githubDark,
  tokens: {
    '--color-background-surface': '#0d1117',
    '--color-text-primary': '#e6edf3',
  },
});
const componentsOnlyTheme = defineTheme({
  name: 'components-only',
  components: {card: {base: {padding: '4px'}}},
});
const nestedCode = 'const greeting = "hello";\nreturn greeting;';
// A nested Theme draws no box of its own, so each block sits on its theme's surface.
function pane(children: VNodeChild) {
  return h('div', {
    style: {background: 'var(--color-background-surface)', padding: '12px', borderRadius: '8px'},
  }, children);
}

const stories: readonly Fixture[] = [
  ...individualThemes.map(([name, theme]) =>
    fixture(name, () => themed(theme, () => code(sampleCode, 'UserCard.tsx', true)))),
  fixture('AllThemesGallery', () => h('div', {
    style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px'},
  }, allSyntaxPresets.map(theme => themed(theme, () => code(shortCode, theme.name, true), theme.name))), 'padded'),
  fixture('NestedOverride', () => themed(nord, () => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '16px'},
  }, [
    code('// Inherits Nord from provider', 'nord (from provider)'),
    themed(dracula, () => code('// Inner provider overrides to Dracula', 'dracula (inner override)')),
  ]))),
  fixture('CustomTheme', () => themed(cyberpunk, () => code(sampleCode, 'Custom: Cyberpunk', true))),
  fixture('ThemeWithSyntaxDefaults', () => h(Theme, {theme: darkDev, mode: 'dark'}, {
    default: () => code(sampleCode, 'defineTheme with syntax: dracula', true),
  })),
  fixture('NestedThemes', () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
    pane(code(nestedCode, 'Page theme')),
    h(Theme, {theme: accentPairTheme, mode: 'dark'}, {
      default: () => pane(code(nestedCode, 'Nested dark theme with its own accent pair')),
    }),
    h(Theme, {theme: accentTheme}, {
      default: () => pane(code(nestedCode, 'Nested theme with its own accent')),
    }),
    h(Theme, {theme: paletteTheme, mode: 'dark'}, {
      default: () => pane(code(nestedCode, 'Nested theme with its own syntax palette')),
    }),
    h(Theme, {theme: paletteTheme, mode: 'dark'}, {
      default: () => h(Theme, {theme: accentTheme}, {
        default: () => pane(code(nestedCode, 'Color-setting theme inside a syntax-palette theme')),
      }),
    }),
    h(Theme, {theme: paletteTheme, mode: 'dark'}, {
      default: () => h(Theme, {theme: componentsOnlyTheme}, {
        default: () => pane(code(nestedCode, 'Components-only theme inside a syntax-palette theme')),
      }),
    }),
    h(Theme, {theme: accentTheme}, {
      default: () => h(SyntaxTheme, {theme: githubLight}, {
        default: () => pane(code(nestedCode, 'SyntaxTheme inside a theme')),
      }),
    }),
    h(SyntaxTheme, {theme: githubLight}, {
      default: () => h(Theme, {theme: accentTheme}, {
        default: () => pane(code(nestedCode, 'Theme inside a SyntaxTheme')),
      }),
    }),
  ])),
];

export default stories;
