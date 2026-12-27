import { chromium, webkit, firefox } from 'playwright'
import assert from 'node:assert/strict'
import { items } from '../src/catalog.js'
const url = process.env.SITE || 'http://127.0.0.1:4287'
const engine = process.env.ENGINE || 'chromium'
const b = await { chromium, webkit, firefox }[engine].launch()
const p = await b.newPage({
  viewport: { width: 1280, height: 920 },
  ...(engine === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}),
})
p.setDefaultTimeout(10000)
const errors = []
p.on('pageerror', (err) => errors.push([p.url(), err.message.slice(0, 180)]))
async function go(path) {
  await p.goto(url + path)
  await p.locator('main').waitFor()
  await p.waitForFunction(() => document.querySelector('#app').__vue_app__ != null)
}
async function waitFor(fn) {
  for (let i = 0; i < 30; i++) {
    if (await fn()) return
    await p.waitForTimeout(60)
  }
  throw Error('unexpected value: ' + (await p.locator('.state-bar').innerText()))
}
async function pair(name, operation, goal, back) {
  try {
    await go('/components/' + items.find((item) => item.slug === name).id + '?tab=compare')
    const vue = p.locator('.previews .demo-area'),
      react = p.frameLocator('iframe').locator('.demo-area')
    await react.waitFor()
    for (const [source, other, value] of [
      [react, vue, goal],
      [vue, react, back],
    ]) {
      await operation(source, value)
      await waitFor(async () => (await p.locator('.state-bar code').innerText()) === value)
      const valueOf = (node) =>
        node.evaluate((el) =>
          [
            el.querySelector('input,textarea') ? '' : el.innerText,
            ...Array.from(el.querySelectorAll('input,textarea,[role=slider],[aria-pressed]'), (e) => [
              e.value,
              e.checked,
              e.getAttribute('aria-valuenow'),
              e.getAttribute('aria-pressed'),
            ]),
          ]
            .join(' ')
            .replace(/\s+/g, ' ')
        )
      await waitFor(async () => (await valueOf(source)) === (await valueOf(other)))
    }
    await p.locator('.ax-compare button[aria-label="Reset"], .ax-compare .between button').first().click()
    console.log(name, 'ok')
  } catch (e) {
    errors.push([name, e.message.slice(0, 290)])
  }
}
try {
  await pair('button', (c) => c.locator('button').first().click(), '1', '2')
  await pair('togglebutton', (c) => c.locator('button').first().click(), 'false', 'true')
  for (const n of ['switch', 'checkboxinput'])
    await pair(
      n,
      (c) =>
        c
          .getByText(n === 'switch' ? 'Message notifications' : 'Save a local copy')
          .first()
          .click(),
      'false',
      'true'
    )
  await pair('slider', (c) => c.getByRole('slider').press('ArrowRight'), '61', '62')
  await pair('pagination', (c, v) => c.getByText(v, { exact: true }).first().click(), '3', '4')
  await pair('segmentedcontrol', (c, v) => c.getByText(v).first().click(), 'Month', 'Day')
  await pair('collapsible', (c) => c.locator('button').first().click(), 'false', 'true')
  for (const name of ['textinput', 'textarea'])
    await pair(name, (c, v) => c.locator('input,textarea').first().fill(v), '开源界面', '山间行程')
  await go('/components/TextInput?tab=compare')
  const text = p.frameLocator('iframe').locator('input').first()
  await text.clear()
  await text.pressSequentially('New Title 123', { delay: 15 })
  await waitFor(async () => (await p.locator('.previews input').first().inputValue()) === 'New Title 123')
  await pair(
    'numberinput',
    async (c, v) => {
      const el = c.locator('input').first()
      await el.fill(v)
      await el.press('Tab')
    },
    '7',
    '8'
  )
  await pair(
    'calendar',
    (c, v) => c.getByText(v.slice(-2), { exact: true }).first().click(),
    '2026-12-20',
    '2026-12-22'
  )
  await pair(
    'selector',
    async (c, v) => {
      await c.locator('button').first().click()
      await c.getByText(v, { exact: true }).first().click()
    },
    'Beijing',
    'Hangzhou'
  )
  await pair(
    'dateinput',
    async (c, v) => {
      await c.locator('button').first().click()
      await c.getByText(v.slice(-2), { exact: true }).first().click()
    },
    '2026-12-21',
    '2026-12-23'
  )
  await pair(
    'timeinput',
    async (c, v) => {
      const el = c.locator('input').first()
      await el.fill(v)
      await el.press('Tab')
    },
    '16:40',
    '18:00'
  )
  console.log(engine, errors)
  assert.equal(errors.length, 0)
} finally {
  await b.close()
}
