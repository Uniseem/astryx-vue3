# Playground (interactive) — Vue replication of the upstream docsite playground

Replication of `apps/docsite/src/app/playground/` from the pinned upstream
(`astryx-pinned-0b48882`). The shell UX mirrors upstream; the compilation
target is the **one deliberate divergence**: upstream compiles React TSX
against `@astryxdesign/core`, this replication compiles **Vue SFCs** against
`@syntrofic/core` in the browser.

## Architecture

| Piece | File | Mirrors |
|---|---|---|
| Shell page | `../pages/PlaygroundPage.vue` | `PlaygroundClient.tsx` |
| Trust protocol | `previewChannel.ts` | `previewChannel.ts` (ported) |
| Frame lifecycle | `usePreviewFrame.ts` | `usePreviewFrame.tsx` |
| Preview document | `preview/` + `playground-preview.html`; canonical `/playground/preview` in production | the preview route |
| SFC compile+evaluate | `vueRunner.ts`, `previewScope.ts` | `runner.ts` (target diverges) |
| Share URLs | `compress.ts` | `lib/compress.ts` (fflate, byte-compatible; lz-string legacy decode intentionally omitted) |
| Editor | `MonacoEditor.vue`, `monacoSetup.ts` | Monaco 0.55.1, self-hosted workers via vite `?worker`, github-light/dark themes vendored verbatim in `codeEditorThemes/` |
| Theme seeds | `previewThemes.ts` | `previewThemes.ts` — six upstream themes; `chocolate` deliberately excluded |
| Theme editor | `themeEditor/` (`ThemeEditor.vue`, `BaseStylesPanel.vue`, `ComponentTokensPanel.vue`, `RawTokensPanel.vue`, `ColorSwatch.vue`, `TokenRow.vue`, `ScaleControl.vue`, `constants.ts`, `helpers.ts`, `icons.ts`, `useLiveNumberInput.ts`) | `themeEditor/` — the v0.7.29 unified editor: UNIFIED_PRESETS, type/radius/spacing/size/duration scale generators with token-match/unset reflection, concentricity warnings, Base Styles/Components/Advanced panels, verbatim |
| Element targeting | `preview/targetingOverlay.ts` + `preview/badgeRoot.ts` | `propertyEditor/targetingOverlay.tsx` — hover/selection overlays keying on `data-pg-id`, badge chrome on the astryx site theme |
| Property editor | `propertyEditor/` (`PropertyEditor.vue`, `vueInstances.ts`, `parsePropType.ts`, `componentLookup.ts`, `isSupportedProp.ts`) | `propertyEditor/PropertyEditor.tsx` + `componentInstances.ts` — see below |

## Instance targeting + property editor

Mirrors upstream's architecture with the Vue compile target accounted for:

- `vueInstances.ts` parses the SFC template with `@vue/compiler-sfc`
  (replacing upstream's `@babel/parser` JSX analysis) — same contract:
  per-instance attribute offsets, source-range `setAttribute`/`removeAttribute`
  splices that preserve formatting, and `annotateInstanceIds` inserting
  `data-pg-id="Component#index"` markers on the copy sent to the preview
  (never in user-visible code). Markers ride Vue's fallthrough-attribute
  mechanism onto each component's root element — the exact runtime position
  upstream's JSX spread relies on.
- The shell posts `{code: annotated, source: clean}`; the preview keeps the
  clean source for the badge popover's edits (`preview-edit-code` writes the
  applied result back into Monaco, the share URL, and the re-render).
- Attr spelling: edits preserve the user's kebab/camel spelling; inserted
  attributes are kebab-case (the in-template Vue idiom). Literal mapping:
  bare attr ↔ JSX boolean shorthand, static `name="v"` ↔ string,
  `:name="123"` ↔ numeric literal. Expression bindings render read-only
  ("set in code") exactly like upstream.
- Edits buffer in a draft inside `PropertyEditor.vue` and only write back on
  Apply; closing the popover discards them (verified end-to-end: enum /
  boolean / string / number roundtrips, multi-edit buffering, cancel).

Known divergences from upstream here:

- Instances inside multi-file template `files` (nested virtual `.vue`
  modules) are not annotated — the annotation pass runs on the main module
  only. Single-file editing (upstream's own scope) is unaffected.
- `v-for`-rendered instances share one id; selection targets the first DOM
  match, while edits still land on the template instance in source order.
- Vue component re-renders recreate DOM nodes, so the selection ring
  re-tracks by id each frame (upstream behaves the same through its own
  re-render cycle).

## Trust protocol (as upstream)

Random nonce in the iframe URL fragment → preview posts `astryx-preview-hello`
→ shell validates window+nonce (once only) → transfers a MessageChannel port
in `astryx-preview-connect` → all traffic over the port. A second iframe `load`
means the previewed code navigated away: port+nonce discarded, fresh iframe
generation issued. 30s startup timeout surfaces a terminal error with Rebuild.
The iframe is `sandbox="allow-scripts"` everywhere (dev adds `allow-same-origin`
so vite dev assets resolve).

Path adaptation: development navigates the frame to the live Vite input
`/playground-preview.html`; production uses upstream's canonical
`/playground/preview`, emitted by the build as `dist/playground/preview/index.html`.
The dev server also answers `/playground/preview` for machine/route-contract
clients. Exact endpoint semantics and static-host limitations live in
`../ARCHITECTURE-NOTES.md`.

## Verified behavior (`apps/playground/scripts/playground-smoke.mjs`, 17/17)

End-to-end SFC compile+render, theme switching, template seeding (58 entries),
share-URL hash writes, error banner with real compiler messages + Rebuild,
recovery, phone viewport (402px), panel resize with
`astryx-playground-left-width` autosave (440 default, 340–760 clamp),
export popover, theme editor presets + token rows.

## Documented gaps / v2 remainders

1. **Editor language intelligence**: upstream registers TypeScript typedefs
   for `@astryxdesign/core` and formats with Prettier. This replication
   highlights Vue SFCs with Monaco's HTML mode (embedded script/style blocks
   highlight correctly); a Vue grammar + type-acquisition pipeline is v2.
   The Format button invokes Monaco's built-in HTML formatter.
2. **Theme editor chrome details**: the full v0.7.29 editor is ported
   (scale generators, component tokens, custom overrides, raw tokens). Minor
   remainders: fonts load via a document-level `<link>` instead of the
   upstream inline `@import` style tag (same document-wide effect); the
   export popover content renders inside the shell's menu chrome rather than
   a core `Popover`.
3. **Phone viewport height**: exactly 402px wide; height is 874px capped to
   the stage (`max-height: 100%`) rather than scaling.
4. **Multi-file templates**: `preview-code` carries a `files` map through the
   pipeline (virtual FS in `vueRunner`), but no multi-file templates ship in
   the registry yet.
5. **lz-string legacy share URLs** are intentionally unsupported (no legacy
   URLs exist for this product).
6. Chrome controls (menus, segmented control, status dot) are token-styled
   native elements rather than core `DropdownMenu`/`SegmentedControl`
   components — visual parity is approximate, behavior parity is complete.
