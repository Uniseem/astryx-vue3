// @vitest-environment node
import {afterEach, expect, it} from 'vitest';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {auditApiEntrypoints} from './audit-api-entrypoints.mjs';

const roots = [];
afterEach(() => {
  for (const dir of roots.splice(0)) rmSync(dir, {recursive: true, force: true});
});

function compare(reference, local, path = 'src/index.ts') {
  const root = mkdtempSync(join(tmpdir(), 'astryx-api-test-'));
  roots.push(root);
  for (const [name, directory, content] of [
    ['@astryxdesign/core', '.reference/node_modules/@astryxdesign/core', reference],
    ['@syntrofic/core', 'packages/core', local],
  ]) {
    const dir = join(root, directory);
    mkdirSync(join(dir, path, '..'), {recursive: true});
    writeFileSync(join(dir, 'package.json'), JSON.stringify({name, version: '0.7.36',
      exports: {'.': './' + path}, peerDependencies: name.startsWith('@astryxdesign') ? {react: '19'} : {vue: '3'}}));
    if (typeof content === 'string') writeFileSync(join(dir, path), content);
    else {
      writeFileSync(join(dir, path), `export {default as ${content.name}} from './${content.name}.vue';`);
      writeFileSync(join(dir, path, '..', content.name + '.vue'),
        `<script setup lang="ts">${content.setup}</script><template><div /></template>`);
    }
  }
  return auditApiEntrypoints(root, root, undefined, {
    nextCore: true, literals: true, records: true, signatures: true,
  }).reports[0];
}

it('keeps the topoicon byte payload distinct from number arrays', () => {
  const reference = 'export function readMaster(input: {readonly delta: Uint8Array}): number {return 0}';
  expect(compare(reference, reference).callSignatures.matched).toBe(1);
  expect(compare(reference, reference.replace('Uint8Array', 'number[]')).callSignatures.differences).toHaveLength(1);
});

it('maps rendering nodes in named rich text plugins while checking the full record', () => {
  const name = 'RichTextEditor';
  const props = '{plugins?: ReactNode | (Readonly<Record<string, ReactNode>> & {readonly table?: ReactNode})}';
  const reference = `import type {ReactNode} from 'react'; export function ${name}(props: ${props}): ReactNode {return null}`;
  const setup = `import type {VNodeChild} from 'vue'; defineProps<${props.replaceAll('ReactNode', 'VNodeChild')}>();`;
  expect(compare(reference, {name, setup}).callSignatures.vueAdaptations).toHaveLength(1);
  for (const changed of [setup.replace('table?', 'other?'), setup.replace('table?', 'table'),
    setup.replace('readonly table', 'table'), setup.replace('Record<string', 'Record<number')]) {
    expect(compare(reference, {name, setup: changed}).callSignatures.differences).toHaveLength(1);
  }
});

it('requires all props to be optional for the default link popover options', () => {
  const name = 'RichTextEditorLinkPopoverPlugin';
  const props = '{hasNewTabLinks?: boolean}';
  const reference = `import type {ReactNode} from 'react'; export function ${name}(props: ${props} = {}): ReactNode {return null}`;
  const setup = `defineProps<${props}>();`;
  expect(compare(reference, {name, setup}).callSignatures.vueAdaptations).toHaveLength(1);
  for (const changed of [setup.replace('?:', ':'), setup.replace('boolean', 'string')]) {
    expect(compare(reference, {name, setup: changed}).callSignatures.differences).toHaveLength(1);
  }
});

it('checks both exports when a runtime binding shares a type name', () => {
  const type = 'export type Step = "start" | "end";';
  const value = 'export const Step = 1;';
  expect(compare(value, type).gaps).toHaveLength(1);
  expect(compare(value, type + value).gaps).toEqual([]);
  expect(compare(type, type + value).literalTypes.matched).toBe(1);
  expect(compare(type, value).gaps).toHaveLength(1);
});

it('compares literal sets, record fields and rendering callback parameters independently', () => {
  const reference = `import type {ReactNode} from 'react';
    export type Mode = 'a' | 'b';
    export interface Item {id: string}
    export function follow(value: {render: (index: number) => ReactNode}): number {return 1}`;
  const vue = reference.replace('react', 'vue').replaceAll('ReactNode', 'VNodeChild');
  const path = 'src/marks/follow.ts';
  expect(compare(reference, vue, path).callSignatures.vueAdaptations).toHaveLength(1);
  const broken = compare(reference, vue.replace("'b'", "'c'").replace('id: string', 'id: number')
    .replace('index: number', 'index: string'), path);
  for (const check of [broken.literalTypes, broken.recordTypes, broken.callSignatures]) {
    expect(check.differences).toHaveLength(1);
  }
});

it('requires the same table window keys and imperative method types on inferred returns', () => {
  const code = `export function useTableInfinityVirtualization<T>(options: T) {
    const tableProps = {rowCount: 1 + 1, dividers: 'none'} satisfies Partial<TableProps<T>>;
    return {tableProps, scrollToCell(row: number, column: number) {}};
  }`;
  const vue = code.replace('return {tableProps,', 'return {get tableProps() {return tableProps.value},');
  expect(compare(code, vue).callSignatures.matched).toBe(1);
  for (const changed of [vue.replace('column: number', 'column: string'), vue.replace("dividers: 'none'", ''),
    vue.replace("dividers: 'none'", "dividers: 'all'")]) {
    expect(compare(code, changed).callSignatures.differences).toHaveLength(1);
  }
  expect(compare(code.replace(' satisfies Partial<TableProps<T>>', ''), vue)
    .callSignatures.unresolvedUpstream).toHaveLength(1);
});


it('recognises only invocations of the actual default slot returned by useSlotChecker', () => {
  const reference = "import type {ReactNode} from 'react'; export function SelectableCard(p: {children: ReactNode}): ReactNode {return null}";
  const setup = "import {useSlotChecker} from '../../composables/useSlotChecker'; defineProps<{}>(); const slots = useSlotChecker(); const Body = () => slots.get('default')?.();";
  const check = source => compare(reference, {name: 'SelectableCard', setup: source}, 'src/components/SelectableCard/index.ts').callSignatures;
  expect(check(setup).vueAdaptations).toHaveLength(1);
  for (const broken of [setup.replace('default', 'indicator'), setup.replace('?.()', ''),
    setup.replace('slots.get', 'other.get'), setup.replace('composables/', 'other/')]) {
    expect(check(broken).differences).toHaveLength(1);
  }
});

it('checks the combobox listbox name and its reactive string input', () => {
  const result = "{getListboxProps: () => {'aria-label'?: string}}";
  const reference = 'export declare function useCombobox(p: {selectableItems: string[], label?: string}): ' + result;
  const vue = "import type {MaybeRefOrGetter} from 'vue'; export declare function useCombobox(p: " +
    '{selectableItems: string[], label?: MaybeRefOrGetter<string | undefined>} | ' +
    '{getIsOpen(): boolean, getSelectableItems(): string[], getValue(): string}): ' + result;
  const check = source => compare(reference, source, 'src/components/Selector/hooks.ts').callSignatures;
  expect(check(vue).vueAdaptations).toHaveLength(1);
  for (const broken of [vue.replace('string | undefined', 'number | undefined'),
    vue.replace('label?:', 'label:'), vue.replace('aria-label', 'aria-labelledby')]) {
    expect(check(broken).differences).toHaveLength(1);
  }
});

it('maps both control styles and rejects unrelated fields or incorrect style values', () => {
  const reference = "import type {CSSProperties} from 'react'; import type {StyleXStyles} from '@stylexjs/stylex'; " +
    'export declare function useFieldInputStyling(name: string, attrs: object, props: {controlStyle?: CSSProperties, controlXstyle?: StyleXStyles}): void';
  const vue = "import type {CSSProperties} from 'vue'; type StyleXStyles = CSSProperties | CSSProperties[] | null | undefined; " +
    reference.slice(reference.indexOf('export declare'));
  const check = source => compare(reference, source, 'src/components/Field/fieldParts.ts').callSignatures;
  expect(check(vue).vueAdaptations).toHaveLength(1);
  for (const broken of [vue.replace('controlStyle?', 'otherStyle?'), vue.replace('controlStyle?: CSSProperties', 'controlStyle?: number'),
    vue.replace('CSSProperties[]', 'string[]')]) expect(check(broken).differences).toHaveLength(1);
});

it('checks the full ref callback and state of a custom Selector trigger', () => {
  const reference = "import type {ReactNode, HTMLAttributes} from 'react'; " +
    'interface Base extends HTMLAttributes<HTMLElement> {xstyle?: unknown} ' +
    'interface Parts {containerClassName?: string; containerStyle?: object; containerXstyle?: object; controlClassName?: string; controlStyle?: object; controlXstyle?: object} ' +
    "interface Trigger extends Omit<Omit<Base, 'className' | 'style' | 'xstyle'> & Parts, keyof Parts | 'aria-expanded'> {ref: (el: HTMLElement | null) => void; 'aria-expanded': boolean} " +
    'export declare function Selector(p: {renderTrigger?: (props: Trigger) => ReactNode}): ReactNode';
  const setup = "import type {ComponentPublicInstance, VNodeChild} from 'vue'; " +
    "defineProps<{renderTrigger?: (props: {ref: (el: Element | ComponentPublicInstance | null) => void; 'aria-expanded': boolean}) => VNodeChild}>();";
  const check = source => compare(reference, {name: 'Selector', setup: source}, 'src/components/Selector/index.ts').callSignatures;
  expect(check(setup).vueAdaptations).toHaveLength(1);
  for (const broken of [setup.replace('Element |', 'number |'), setup.replace(' | null', ''), setup.replace('boolean', 'string')]) {
    expect(check(broken).differences).toHaveLength(1);
  }
});
