import test from 'node:test'
import assert from 'node:assert/strict'
import {
  orderFor,
  scoreBatch,
  buy,
  modes,
  completeDay,
  accuracy,
  pourTarget,
  bakeTarget,
} from '../src/game/rules.js'
import { fresh, persist, load, key } from '../src/storage/save.js'
import { browning, ovenWindow } from '../src/game/rules.js'

test('browning stays golden over the full target, even with the deluxe oven', () => {
  for (const mode of Object.values(modes)) {
    for (const oven of [true, false]) {
      const width = ovenWindow(mode, { oven })
      assert.equal(browning(0, width), 0)
      assert.equal(browning(bakeTarget - width, width), 0.7)
      assert.equal(browning(bakeTarget + width, width), 0.7)
      assert.ok(browning(1, width) <= 1)
    }
  }
})

const results = Array.from({ length: 3 }, () => ({ score: 90, tips: 12 }))
const first = completeDay(fresh(), 1, results)
const second = completeDay(first, 2, results)

test('days unlock a new recipe first and award tips once', () => {
  assert.deepEqual(first.unlocks, ['cookie', 'cupcake'])
  assert.equal(second.coins, 72)
  assert.equal(second.best, 90)
  assert.deepEqual(second.unlocks, ['cookie', 'cupcake', 'tart'])
  assert.equal(completeDay(second, 2, results), second)
  assert.equal(completeDay(second, 3, results.slice(1)), second)
  assert.equal(orderFor(2, 0).recipe.frost, true)
  assert.equal(orderFor(3, 0).recipe.roll, true)
  for (let day = 1; day < 50; day++) {
    for (let i = 0; i < 3; i++) {
      const order = orderFor(day, i)
      assert.ok(order.choices.includes(order.topping))
      assert.ok(order.topping.day <= day && order.recipe.day <= day)
      assert.ok(order.quantity >= 2 && order.quantity <= 4)
    }
  }
})

test('gear cannot be purchased twice or without coins', () => {
  assert.equal(buy(first, 'oven'), first)
  const upgraded = buy(first, 'scoop')
  assert.equal(upgraded.coins, 6)
  assert.equal(upgraded.earned, 36)
  assert.equal(buy(upgraded, 'scoop'), upgraded)
  assert.equal(buy(upgraded, 'unknown'), upgraded)
})
test('accurate work scores perfectly, mistakes are recoverable', () => {
  for (let day = 1; day <= 3; day++) {
    const order = orderFor(day, 0)
    const batch = {
      flour: pourTarget,
      bake: bakeTarget,
      elapsed: 15,
      items: Array.from({ length: order.quantity }, () => ({
        topping: order.topping.id,
        frost: 1,
        distance: 0,
      })),
    }
    for (const mode of Object.values(modes)) {
      assert.equal(scoreBatch(batch, order, mode, {}).score, 100)
    }
    batch.elapsed = 360
    assert.equal(scoreBatch(batch, order, modes.Relaxed, {}).score, 100)
    const late = scoreBatch(batch, order, modes.Normal, {})
    assert.equal(late.score, 65)
    assert.equal(late.tips, 0)
    assert.equal(late.penalty, 25)
    assert.equal(scoreBatch({ ...batch, bake: 1, flour: 0 }, order, modes.Normal, {}).score, 29)
    batch.items[0].topping = null
    assert.ok(scoreBatch(batch, order, modes.Relaxed, {}).score < 100)
    batch.bake = 0.85
    assert.ok(
      scoreBatch(batch, order, modes.Normal, { oven: true }).score >
        scoreBatch(batch, order, modes.Normal, {}).score,
    )
  }
  assert.ok(accuracy(0.8, pourTarget, modes.Challenging.window) < 1)
})
test('storage round trip, missing, corrupt, blocked and full', () => {
  const store = new Map()
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  assert.deepEqual(load(storage), { save: fresh() })
  const saved = { ...buy(second, 'oven'), sound: false, mode: 'Challenging' }
  assert.equal(persist(saved, storage), undefined)
  assert.deepEqual(load(storage), { save: saved })
  for (const raw of [
    '{',
    'null',
    '[]',
    JSON.stringify({ ...saved, mode: 'invalid' }),
    JSON.stringify({ ...saved, days: -1 }),
    JSON.stringify({ ...saved, coins: 1e16 }),
    JSON.stringify({ ...saved, unlocks: [] }),
  ]) {
    store.set(key, raw)
    assert.match(load(storage).warning, /Unreadable/)
    assert.deepEqual(load(storage).save, fresh())
  }
  const blocked = () => {
    throw new Error('blocked')
  }
  assert.match(load({ getItem: blocked }).warning, /unavailable/)
  assert.match(persist(saved, { setItem: blocked }), /unavailable/)
})
