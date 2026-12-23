import test from 'node:test'
import assert from 'node:assert/strict'
import { modes, ovenWindow } from '../src/game/rules.js'
import {
  accept,
  advanceTime,
  createShift,
  mixSeconds,
  nextTicket,
  ovenStatus,
  pullTray,
  serve,
} from '../src/game/shift.js'

const silent = () => {}
test('first order starts the clock, other guests lose time even before acceptance', () => {
  for (const mode of Object.values(modes)) {
    const shift = createShift(1, mode, {})
    const [first, second, third] = shift.tickets
    advanceTime(shift, 60, silent)
    assert.equal(shift.elapsed, 0)
    accept(shift, second)
    assert.equal(second.step, 'order')
    accept(shift, first)
    const events = []
    advanceTime(shift, mode.interval + 1, (id) => events.push(id))
    assert.deepEqual(events, ['arrive'])
    assert.equal(first.batch.elapsed, mode.interval + 1)
    assert.equal(second.batch.elapsed, 1)
    assert.equal(third.batch.elapsed, 0)
    accept(shift, second)
    assert.equal(second.batch.elapsed, 1)
    assert.equal(second.limit, mode.patience)
  }
  assert.ok(modes.Challenging.interval < modes.Normal.interval)
  assert.ok(modes.Challenging.patience < modes.Normal.patience)
  assert.equal(modes.Normal.patience, 70)
  assert.equal(modes.Challenging.patience, 57)
  assert.equal(createShift(2, modes.Challenging, {}).tickets[0].limit, 61)
  assert.equal(createShift(3, modes.Normal, {}).tickets[0].limit, 74)
  assert.equal(createShift(2, modes.Normal, {}).tickets[0].limit, modes.Normal.patience + 4)
})

test('mixers wait for a click and finish independently on the right recipe step', () => {
  const shift = createShift(3, modes.Challenging, {})
  const [tart, cookie] = shift.tickets
  accept(shift, tart)
  tart.step = 'stir'
  advanceTime(shift, 6, silent)
  assert.equal(tart.step, 'stir')
  accept(shift, cookie)
  cookie.step = 'stir'
  tart.mixLeft = mixSeconds
  advanceTime(shift, 1, silent)
  cookie.mixLeft = mixSeconds
  advanceTime(shift, mixSeconds - 1, silent)
  assert.equal(tart.step, 'roll')
  assert.equal(cookie.mixLeft, 1)
  advanceTime(shift, 1, silent)
  assert.equal(cookie.step, 'portion')
})

test('a fast first order brings the next guest forward without ending the day', () => {
  const shift = createShift(1, modes.Relaxed, {})
  const [a, b, c] = shift.tickets
  accept(shift, a)
  advanceTime(shift, 2.3, silent)
  a.step = 'decorate'
  serve(shift, a)
  assert.equal(nextTicket(shift), b)
  assert.equal(b.arrival, shift.elapsed)
  assert.equal(c.arrival, shift.elapsed + shift.mode.interval)
})

test('two ovens can run together, ring once each and stop independently', () => {
  const shift = createShift(2, modes.Challenging, {})
  const [cake, cookie] = shift.tickets
  const sounds = []
  const tick = (dt) => advanceTime(shift, dt, (id) => sounds.push(id))
  accept(shift, cake)
  tick(6)
  accept(shift, cookie)
  for (const t of [cake, cookie]) {
    t.step = 'oven'
    t.baking = true
  }
  const width = ovenWindow(shift.mode, {})
  tick(5.9)
  assert.equal(nextTicket(shift), cookie)
  assert.equal(ovenStatus(cookie, width), 'golden')
  assert.equal(ovenStatus(cake, width), 'heating')
  pullTray(cookie)
  const baked = cookie.batch.bake
  assert.equal(cookie.step, 'decorate')
  assert.equal(nextTicket(shift), cake)
  tick(1)
  assert.equal(ovenStatus(cake, width), 'golden')
  tick(0.2)
  assert.equal(sounds.filter((s) => s === 'ding').length, 2)
  tick(20)
  assert.equal(cookie.batch.bake, baked)
  assert.equal(cookie.batch.color, 0.7)
  assert.equal(cake.batch.bake, 1)
  assert.equal(ovenStatus(cake, width), 'toasty')
  pullTray(cake)
  assert.equal(cake.step, 'frost')
})

test('serve out of order, freeze completed scores, and finish even if late', () => {
  const shift = createShift(1, modes.Challenging, {})
  const [a, b, c] = shift.tickets
  accept(shift, a)
  advanceTime(shift, a.limit, silent)
  for (const t of shift.tickets) {
    t.step = 'decorate'
    t.batch.items = Array.from({ length: t.order.quantity }, () => ({ distance: 0 }))
  }
  serve(shift, b)
  const result = b.result
  assert.ok(result.tips > 0)
  assert.equal(nextTicket(shift), c)
  serve(shift, a)
  assert.equal(a.result.late, true)
  assert.equal(a.result.tips, 0)
  advanceTime(shift, 30, silent)
  serve(shift, b)
  assert.equal(b.result, result)
  assert.equal(b.batch.elapsed, a.limit - b.arrival)
  serve(shift, c)
  assert.equal(nextTicket(shift), undefined)
  assert.ok(shift.tickets.every((t) => t.result))
})
