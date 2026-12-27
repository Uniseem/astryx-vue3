import fs from 'node:fs'

// The overview and the versioned example module are loaded independently.
// A page may already contain a static copy when the browser first arrives.
export async function waitForExamples(page, path) {
  await page.locator('#app[data-v-app]').waitFor({ state: 'attached' })
  if (!path.startsWith('/components/')) return
  const name = path.slice('/components/'.length)
  const file = new URL('../../.tools/src/website/data/example-blocks/' + name + '.json', import.meta.url)
  if (!fs.existsSync(file)) return
  const { examples } = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!examples.length) return
  await page
    .locator('main.site-main .cd-example-card')
    .nth(examples.length - 1)
    .waitFor({ state: 'attached', timeout: 15000 })
}
