import { segments, wide } from './catalog.js'

// Vue slots and React children use different calling conventions.
export function sample(create, kit, item, values, update, vue) {
  const { id, model, event, content } = item
  const props = { ...values }
  let children = content
  if (model) props[event] = (next) => update(model === 'count' ? values.count + 1 : next)
  if (id === 'Button') {
    if (values.count) props.label += ' ' + values.count
    delete props.count
  }
  if (id === 'SegmentedControl')
    children = segments.map((label) =>
      create(kit.SegmentedControlItem, { label, value: label, key: label })
    )
  if (id === 'Tooltip') children = create(kit.Button, { label: 'Autosave' })
  const node = create(kit[id], props, vue && children ? { default: () => children } : children)
  return create('div', { class: 'demo-content' + (wide.includes(id) ? ' stretch' : '') }, [node])
}
const literal = (value) =>
  value === undefined
    ? 'undefined'
    : JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e')
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export function makeCode(item, values, vue = true) {
  const { id, model, event, content } = item
  const extra = id === 'SegmentedControl' ? ', SegmentedControlItem' : id === 'Tooltip' ? ', Button' : ''
  const imports = `import { ${id}${extra} } from '${vue ? '@syntrofic' : '@astryxdesign'}/core'`
  const attrs = []
  for (const [key, v] of Object.entries(values)) {
    if (key === model) continue
    if (id === 'Button' && key === 'label') {
      attrs.push(
        vue
          ? `:label="${escape(literal(v))} + (state ? ' ' + state : '')"`
          : `label={${literal(v)} + (state ? ' ' + state : '')}`
      )
    } else if (typeof v === 'string') attrs.push(`${key}="${escape(v)}"`)
    else if (v === true) attrs.push(key)
    else attrs.push(vue ? `:${key}="${escape(literal(v))}"` : `${key}={${literal(v)}}`)
  }
  if (model && model !== 'count') attrs.push(vue ? `:${model}="state"` : `${model}={state}`)
  if (model)
    attrs.push(
      vue
        ? `@${event[2].toLowerCase() + event.slice(3)}="${
            model === 'count' ? 'state++' : 'state = $event'
          }"`
        : `${event}={${model === 'count' ? '() => setState(state + 1)' : 'setState'}}`
    )
  let inside = content
  if (id === 'SegmentedControl')
    inside = segments.map((s) => `<SegmentedControlItem value="${s}" label="${s}" />`).join('\n')
  if (id === 'Tooltip') inside = '<Button label="Autosave" />'
  let element = `<${id}\n  ${attrs.join('\n  ')}`
  element += inside ? `\n>\n  ${inside.replaceAll('\n', '\n  ')}\n</${id}>` : '\n/>'
  const indent = (spaces) =>
    element
      .split('\n')
      .map((s) => ' '.repeat(spaces) + s)
      .join('\n')
  const initial = literal(values[model])
  if (vue)
    return `<script setup>
${model ? "import { ref } from 'vue'\n" : ''}${imports}${
      model ? '\n\nconst state = ref(' + initial + ')' : ''
    }
</script>

<template>
${indent(2)}
</template>`
  return `${model ? "import { useState } from 'react'\n" : ''}${imports}

export default function Example() {${
    model ? '\n  const [state, setState] = useState(' + initial + ')' : ''
  }
  return (
${indent(4)}
  )
}`
}
