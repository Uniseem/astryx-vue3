import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Theme, InternationalizationProvider, kit, messages, palettes } from './reactKit.js'
import { items } from './catalog.js'
import { sample } from './sample.js'
import './demo.css'

// Controlled text inputs must receive the new value in the same React event.
// Keep local edits until Vue acknowledges them, even during fast typing.
let sequence = 0
function Demo({ snapshot, item }) {
  const [pending, setPending] = useState(null)
  const { slug, values, revision, ack } = snapshot
  function change(value) {
    const edit = { type: 'change', slug, value, revision, sequence: ++sequence }
    setPending(edit)
    parent.postMessage(edit, location.origin)
  }
  const live = pending && pending.sequence > ack ? { ...values, [item.model]: pending.value } : values
  return h('div', { className: 'demo-area' }, sample(h, kit, item, live, change, false))
}
const root = createRoot(document.querySelector('#preview'))
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== parent || e.data?.type !== 'render') return
  const { slug, theme, mode, revision } = e.data
  const item = items.find((i) => i.slug === slug)
  if (!item || !Object.hasOwn(palettes, theme)) return
  root.render(
    h(
      InternationalizationProvider,
      { locale: e.data.locale || 'en', messages },
      h(Theme, { theme: palettes[theme], mode }, h(Demo, { key: slug + revision, snapshot: e.data, item }))
    )
  )
})
