import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Exercise all detached examples in their actual documentation layouts.
const host = process.env.SITE || 'http://127.0.0.1:4287'
const browser = await chromium.launch()
const errors = []
let passed = 0
const routes = {
  ListInput: 4,
  CommentPin: 2,
  SelectableCardGroup: 2,
  CommandPalette: 3,
  useCollapsible: 1,
  useIndicatorFocusRing: 1,
}
try {
  for (const [name, count] of Object.entries(routes)) {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(host.startsWith('https:') ? 35000 : 8500)
    p.on('pageerror', (e) => errors.push([name, e.message]))
    try {
      const response = await p.goto(host + '/components/' + name, { waitUntil: 'domcontentloaded' })
      assert.equal(response.status(), 200)
      const all = p.locator('#app[data-v-app] [data-official-example]')
      const example = (slug) => p.locator(`#app[data-v-app] [data-official-example$="/${slug}"]`)
      await all
        .nth(count - 1)
        .locator('button,input')
        .first()
        .waitFor({ state: 'attached' })
      assert.equal(await all.count(), count)
      assert.equal(await p.locator('html').getAttribute('data-astryx-theme'), 'astryx')
      if (name === 'ListInput') {
        for (const [slug, label] of Object.entries({
          'tag-options': 'tag',
          'mailing-list': 'subscriber',
          'budget-allocation': 'allocation',
          'family-member-declaration': 'family member',
        })) {
          const area = example(slug)
          const inputs = area.locator('input:not([type="hidden"])')
          const previous = await inputs.count()
          await area.getByRole('button', { name: 'Add ' + label, exact: true }).click()
          await inputs.nth(previous).waitFor({ state: 'attached' })
        }
      } else if (name === 'CommentPin') {
        assert.ok(
          await p
            .locator('.cd-showcase-stage')
            .evaluate(
              (el) => el.querySelector('h3').getBoundingClientRect().top >= el.getBoundingClientRect().top
            )
        )
        for (const [label, content] of [
          ['Nam', 'Nam: crop the right edge'],
          ['Maya Chen', 'Can we keep the old plans'],
        ]) {
          await all.getByRole('button', { name: 'Open comment from ' + label }).click()
          await p.getByText(content, { exact: false }).first().waitFor()
          await p.keyboard.press('Escape')
        }
      } else if (name === 'SelectableCardGroup') {
        for (const text of ['Basic', 'Express']) {
          await all.getByText(text, { exact: true }).click()
          assert.ok(await all.getByRole('radio', { name: text }).isChecked())
        }
      } else if (name === 'CommandPalette') {
        for (const slug of ['ask', 'drill-in', 'filter-chips']) {
          const area = example(slug)
          await area.locator('input').first().fill('nocompatiblejobs')
          await area
            .getByText(slug === 'ask' ? 'nocompatiblejobs' : 'Nothing matches', { exact: false })
            .first()
            .waitFor()
        }
      } else if (name === 'useCollapsible') {
        await all.getByRole('button', { name: 'Filters' }).click()
        await p.getByText('Only late orders', { exact: true }).first().waitFor()
        await p.keyboard.press('Escape')
      } else {
        await all.getByText('Auto-save drafts').click()
        await all.getByText('Unchecked.', { exact: false }).waitFor()
      }
      await p.setViewportSize({ width: 375, height: 812 })
      await all
        .nth(count - 1)
        .locator('button,input')
        .first()
        .waitFor({ state: 'attached' })
      await p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      )
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      console.log('OK', name, count)
      passed += count
    } catch (e) {
      errors.push([name, e.message.slice(0, 380)])
      console.log('FAIL', errors.at(-1))
    } finally {
      await p.close()
    }
  }
} finally {
  await browser.close()
}
console.log({ passed, errors })
assert.equal(errors.length, 0)
assert.equal(passed, 13)
