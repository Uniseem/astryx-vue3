// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of the TargetLabel React roots in
// apps/docsite/src/app/playground/propertyEditor/targetingOverlay.tsx.

/**
 * @file badgeRoot.ts
 * @input A label element + shared chrome state (site mode / clean source /
 *   postToParent) + the clearSelection callback
 * @output A mounted mini Vue app rendering the selection/hover badge —
 *   component name, Properties gear (opening the PropertyEditor popover),
 *   and deselect X — inside the label element
 * @position Playground preview iframe — the Vue counterpart of upstream's
 *   per-label React roots. One small app per label, all reading the same
 *   reactive chrome state so a code or mode change re-renders every badge.
 *
 * The selection tool (badges, popover, ring) is Playground chrome, not
 * preview content — it always renders on the site theme (astryx) so it
 * stays visually distinct from whatever theme the preview is showing,
 * tracking only the site color mode.
 */
import {createApp, h, reactive, ref, type App} from 'vue';
import {Theme, MediaTheme} from '@syntrofic/core/theme';
import {HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Button} from '@syntrofic/core/Button';
import {Popover} from '@syntrofic/core/Popover';
import {astryxTheme} from '../../theme';
import PropertyEditor from '../propertyEditor/PropertyEditor.vue';
import {SettingsIcon, XIcon} from '../icons';

export interface TargetLabelState {
  /** Component name shown in the badge, e.g. `Button`. */
  name: string;
  /** Full `Component#index` id of the selected instance ('' for hover). */
  id: string;
  /** Selection badges are interactive; hover badges render the name only. */
  interactive: boolean;
}

/** Chrome state shared by every live badge, mutated by the preview page. */
export const badgeChrome = reactive({
  /** The un-annotated source the popover's PropertyEditor edits against. */
  cleanSource: '',
  /** The site color mode the badges render in. */
  siteMode: 'light' as 'light' | 'dark',
  /** Channel back to the playground, set once the port handshake lands. */
  postToParent: (msg: Record<string, unknown>) => {
    void msg;
  },
  /** Clears the selection ring (set by the targeting controller). */
  clearSelection: () => {},
});

/** The site color mode the badges render in (set by the preview page). */
export function setActiveSiteMode(mode: 'light' | 'dark'): void {
  badgeChrome.siteMode = mode;
}

/** The un-annotated source the popover's PropertyEditor edits against. */
export function setCleanSource(source: string): void {
  badgeChrome.cleanSource = source;
}

/**
 * The channel back to the playground, set by the preview page once its port
 * handshake lands (see previewChannel.ts).
 */
export function setPostToParent(fn: (msg: Record<string, unknown>) => void): void {
  badgeChrome.postToParent = fn;
}

function postEditToParent(code: string): void {
  badgeChrome.postToParent({type: 'preview-edit-code', code});
}

/** Split `Component#index` into the external selection shape. */
function parseId(id: string): {component: string; instanceIndex: number} {
  const sep = id.lastIndexOf('#');
  if (sep < 0) {
    return {component: id, instanceIndex: 0};
  }
  return {
    component: id.slice(0, sep),
    instanceIndex: Number(id.slice(sep + 1)),
  };
}

function renderBadge(state: TargetLabelState, popoverOpen: {value: boolean}) {
  const nameRow = () =>
    h(
      MediaTheme,
      {mode: 'dark'},
      {
        default: () =>
          h(
            HStack,
            {gap: 2, vAlign: 'center', xstyle: {minHeight: '32px'}},
            {
              default: () => [
                h(Text, null, {default: () => state.name}),
                state.interactive
                  ? h(
                      HStack,
                      {xstyle: {marginRight: '-10px'}},
                      {
                        default: () => [
                          h(Button, {
                            label: 'Properties',
                            variant: 'ghost',
                            size: 'sm',
                            isIconOnly: true,
                            icon: h(SettingsIcon, {size: 12}),
                          }),
                          h(Button, {
                            label: 'Deselect',
                            variant: 'ghost',
                            size: 'sm',
                            isIconOnly: true,
                            icon: h(XIcon, {size: 12}),
                            onClick: () => badgeChrome.clearSelection(),
                          }),
                        ],
                      },
                    )
                  : null,
              ],
            },
          ),
      },
    );

  if (!state.interactive) {
    return nameRow();
  }

  const selection = parseId(state.id);
  return h(
    Popover,
    {
      label: 'Component properties',
      placement: 'below',
      alignment: 'start',
      width: 400,
      isOpen: popoverOpen.value,
      // `onOpenChange` is a declared PROP on the Vue Popover, which shadows the
      // `openChange` emit listener lookup — but `update:open` has no declared
      // prop counterpart, so this listener always fires. This pair is the
      // controlled-open wiring upstream gets from a single callback prop.
      'onUpdate:open': (next: boolean) => {
        popoverOpen.value = next;
      },
      xstyle: {paddingBlock: '0', paddingInline: '0'},
    },
    {
      default: nameRow,
      content: () =>
        h(PropertyEditor, {
          code: badgeChrome.cleanSource,
          onCodeChange: postEditToParent,
          externalSelection: selection,
          onApplied: () => {
            popoverOpen.value = false;
          },
        }),
    },
  );
}

/**
 * Mount the badge app into a label element. Returns an update function the
 * overlay controller calls whenever the instance identity changes, and an
 * unmount for teardown. State updates are cheap: the app re-renders only
 * when the name/id actually change.
 */
export function mountTargetLabel(
  label: HTMLDivElement,
  initial: TargetLabelState,
): {update: (next: TargetLabelState) => void; unmount: () => void} {
  const state = reactive({...initial}) as TargetLabelState;
  // Persistent per-label popover state. It must live HERE, not inside the
  // render closure — a ref created during render is recreated (and reset)
  // on every re-render, so the popover could never stay open.
  const popoverOpen = ref(false);
  let app: App | null = createApp({
    render() {
      return h(
        Theme,
        {theme: astryxTheme, mode: badgeChrome.siteMode},
        {default: () => renderBadge(state, popoverOpen)},
      );
    },
  });
  app.mount(label);
  return {
    update(next: TargetLabelState) {
      if (
        next.name !== state.name ||
        next.id !== state.id ||
        next.interactive !== state.interactive
      ) {
        state.name = next.name;
        state.id = next.id;
        state.interactive = next.interactive;
      }
    },
    unmount() {
      app?.unmount();
      app = null;
    },
  };
}
