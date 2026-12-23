// Optional integration test. Run against a local Chrome installation (see README).
import { chromium } from '../.tools/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
import { key } from '../src/storage/save.js'
process.env.PORT = '4174'
const { server } = await import('../server.js')
const browser = await chromium.launch({ channel: 'chrome' })
const url = 'http://127.0.0.1:4174/bakery/'
const errors = []
const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
const newPage = async () => {
  const p = await context.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.on('response', (r) => {
    if (!r.ok()) errors.push([r.status(), r.url()])
  })
  p.setDefaultTimeout(4500)
  await p.goto(url)
  return p
}
let page
const wait = (ms) => page.waitForTimeout(ms)
const loc = (s) => page.locator(s)
const click = (id) =>
  loc('[data-action="' + id + '"]')
    .last()
    .click()
const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
const snap = async (name) => {
  await wait(360)
  await page.screenshot({ path: '.tools/' + name + '.jpg', quality: 89 })
  assert.equal(await loc('#scene').evaluate((el) => el.scrollTop), 0)
  assert.equal(await loc('#game').evaluate((el) => el.scrollTop), 0)
}
async function circles(el, cycles) {
  const b = await el.boundingBox()
  for (let i = 0; i <= cycles * 16; i++) {
    const a = (Math.PI * i) / 8
    await page.mouse.move(
      b.x + b.width * (0.5 + Math.cos(a) * 0.27),
      b.y + b.height * (0.46 + Math.sin(a) * 0.21),
    )
    if (!(await el.count())) break
  }
}
async function startBake(poor = false, photos = false, duringMix) {
  await click('accept')
  if (photos) await snap('pour')
  await loc('.bag').hover()
  await page.mouse.down()
  await wait(poor ? 240 : 2110)
  await page.mouse.up()
  if (poor) {
    await loc('[data-action="retry"]').waitFor()
    await click('stir')
  } else {
    // A green release goes straight to the mixer, which waits for one click.
    await loc('.stirring').waitFor()
    assert.equal(await loc('[data-action="retry"]').count(), 0)
    await click('mix')
  }
  await wait(335)
  if (photos) {
    await snap('stir')
    await click('pause')
    const progress = await loc('.meter').getAttribute('style')
    await wait(350)
    assert.equal(await loc('.meter').getAttribute('style'), progress)
    await click('close')
  }
  if (duringMix) await duringMix()
  await loc('.rolling, .pan').waitFor()
  await wait(390)
  if (await loc('.rolling').count()) {
    await snap('rolling')
    const b = await loc('.rolling').boundingBox()
    for (let i = 0; i < 7; i++)
      await page.mouse.move(b.x + b.width * (i % 2 ? 0.9 : 0.1), b.y + b.height / 2, { steps: 8 })
    await wait(380)
  }
  if (photos) await snap('portions')
  const count = await loc('.slot').count()
  assert.ok(count >= 2)
  for (let i = 0; i < count; i++) {
    if (i === 0 && photos) await loc('.scoop').dragTo(loc('.slot').first())
    else {
      await loc('.scoop').click()
      await loc('.slot').nth(i).click()
    }
  }
  await click('oven')
  await click('start')
  if (photos) {
    await wait(700)
    await click('pause')
    const mark = () => loc('.meter').getAttribute('style')
    const paused = await mark()
    await wait(420)
    assert.equal(await mark(), paused)
    await click('close')
    await wait(550)
    await snap('oven')
    assert.notEqual(await mark(), paused)
  }
}

async function take(number, poor = false, photos = false) {
  if (!poor) await loc('.golden').waitFor({ timeout: 13000 })
  if (photos) await snap('golden')
  await click('take')
  await wait(370)
  console.log('Baked order', number)
}
async function prep(number, poor = false, photos = false) {
  await startBake(poor, photos)
  await take(number, poor, photos)
}
async function finish(poor = false, photos = false, late = false) {
  if (await loc('.frost').count()) {
    await snap('frost')
    for (const cake of await loc('.dessert').all()) await circles(cake, 1.25)
    assert.equal(await loc('.done').count(), await loc('.dessert').count())
    await snap('frosted')
    await click('decorate')
  }
  if (!poor) {
    const name = await loc('.ticket>div').innerText()
    await loc('.choice').filter({ hasText: name.trim() }).click()
    for (const el of await loc('.dessert').all()) await el.click()
  }
  if (photos) await snap('decorate')
  await click('serve')
  if (photos) await snap('result')
  const score = parseInt(await loc('.score').innerText())
  console.log('Score', score)
  if (late) {
    await snap('late')
    assert.equal(score, 65)
    assert.match(await loc('.penalty').innerText(), /no tip/)
    assert.match(await loc('.score .coins').innerText(), /\+0/)
  } else assert.ok(poor ? score < 70 : score >= 90)
  await click('advance')
}

try {
  page = await newPage()
  await snap('title')
  await click('play')
  await snap('difficulty')
  await click('begin')
  for (let n = 1; n <= 3; n++) {
    await snap('order' + n)
    await prep(n, n === 2, n === 1)
    await finish(n === 2, n === 1)
  }
  await snap('summary')
  const saved = await state()
  console.log('Day complete', saved)
  assert.equal(saved.days, 1)
  assert.ok(saved.unlocks.includes('cupcake'))
  await click('shop')
  await loc('[data-id="scoop"]').click()
  await click('close')
  await page.reload()
  assert.equal((await state()).coins, saved.coins - 30)
  await click('play')
  await loc('[data-id="Relaxed"]').click()
  await click('begin')
  await prep(4)
  await finish(false, true)
  await page.close()
  page = await newPage()
  assert.equal((await state()).mode, 'Relaxed')
  assert.equal((await state()).days, 1)
  assert.equal((await state()).coins, saved.coins - 30)
  await click('play')
  await loc('[data-id="Challenging"]').click()
  await click('begin')
  await click('accept')
  assert.equal((await state()).mode, 'Challenging')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await loc('.paper.pause').waitFor()
  await page.reload()
  await page.setViewportSize({ width: 1120, height: 650 })
  await click('play')
  await click('begin')
  // Work on cookies while the first cupcakes bake.
  const tab = (n) => loc('.tab').nth(n - 1)
  await startBake()
  await tab(2).locator('.switch').click()
  await click('pause')
  const paused = await loc('.tickets').innerText()
  await wait(540)
  await page.keyboard.press('1')
  assert.equal(await loc('.tickets').innerText(), paused)
  await click('close')
  await startBake(false, false, async () => {
    assert.match(await tab(2).innerText(), /Mixing/)
    await page.keyboard.press('1')
    await loc('.hot').waitFor()
    await snap('multitask')
    await loc('.tab[data-oven="golden"] .pull').click()
    assert.match(await tab(1).innerText(), /Frost/)
    await tab(2).getByText('Portion', { exact: true }).waitFor()
    await loc('.frost').waitFor()
    await page.keyboard.press('2')
  })
  // Frost while cookies bake, then come back through the receipt.
  await page.keyboard.press('1')
  await wait(350)
  await finish()
  await take(2)
  await page.keyboard.press('3')
  await startBake()
  await page.keyboard.press('2')
  await finish()
  await take(3)
  // Even a perfect but late order gets no tip. Review an old receipt without re-awarding.
  await tab(3).getByText('Late', { exact: true }).waitFor({ timeout: 65000 })
  const wallet = await loc('.controls .coins').innerText()
  await page.keyboard.press('1')
  await click('advance')
  assert.equal(await loc('.controls .coins').innerText(), wallet)
  await finish(false, false, true)
  assert.equal((await state()).days, 2)
  assert.match(await loc('.stats').innerText(), /2 \/ 3/)
  await snap('rush-summary')
  await click('begin')
  await prep(7)
  await finish(false, true)
  await click('pause')
  await click('quit')
  await click('home')
  await click('book')
  await snap('recipes')
  await click('close')
  await click('settings')
  const beforeWipe = await state()
  await click('reset')
  await click('settings')
  assert.deepEqual(await state(), beforeWipe)
  await click('reset')
  await click('erase')
  assert.equal(await state(), null)
  await page.reload()
  assert.equal(await state(), null)
  // All three day-one deadlines are reachable by overlapping prep and finishing.
  await click('play')
  await loc('[data-id="Challenging"]').click()
  await click('begin')
  await startBake()
  for (const number of [2, 3]) {
    await tab(number).locator('.switch').click()
    await startBake(false, false, async () => {
      await loc('.tab[data-oven="golden"] .pull').click()
    })
    await page.keyboard.press(String(number - 1))
    await finish()
  }
  await take(3)
  await finish()
  assert.match(await loc('.stats').innerText(), /3 \/ 3/)
  await snap('on-time')
  await page.evaluate((k) => localStorage.setItem(k, 'broken'), key)
  await page.reload()
  assert.match(await loc('#notice').innerText(), /Unreadable/)
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked')
      },
    }),
  )
  await page.reload()
  assert.match(await loc('#notice').innerText(), /unavailable/)
  await click('play')
  await click('begin')
  await click('accept')
  await loc('.bag').waitFor()
  // The scenery fills the browser while the playable stage stays centered.
  for (const [width, height] of [[1024, 768], [1440, 900], [1680, 720], [1920, 540]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(() => {
      const stage = document.querySelector('#scene').getBoundingClientRect()
      return Math.abs(stage.width - Math.min(innerWidth, innerHeight * 16 / 9)) < 1
    })
    const game = await loc('#game').boundingBox()
    assert.ok(Math.abs(game.width - width) < 1 && Math.abs(game.height - height) < 1)
    for (const el of await loc('.bag, .ticket, .cue, #hud button').all()) {
      const b = await el.boundingBox()
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height)
    }
    await loc('.bag').click()
    await click('retry')
  }
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} catch (e) {
  console.error(e, errors)
  if (!page?.isClosed()) await snap('failure')
  process.exitCode = 1
} finally {
  await browser.close()
  server.close()
}
