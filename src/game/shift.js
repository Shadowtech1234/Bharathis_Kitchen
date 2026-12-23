import {
  bakeTarget,
  browning,
  clamp,
  orderFor,
  ordersPerDay,
  ovenWindow,
  scoreBatch,
  timeLimit,
} from './rules.js'

export const mixSeconds = 3

export function createShift(day, mode, gear) {
  const tickets = Array.from({ length: ordersPerDay }, (_, index) => {
    const order = orderFor(day, index)
    return {
      index,
      order,
      arrival: index * mode.interval,
      limit: timeLimit(order, mode),
      step: 'order',
      mixLeft: 0,
      batch: { elapsed: 0, flour: 0, items: [], bake: 0, color: 0 },
      baking: false,
      result: null,
    }
  })
  return { tickets, mode, gear, elapsed: 0, started: false }
}

export function accept(shift, ticket) {
  if (ticket.arrival > shift.elapsed || ticket.step !== 'order') return
  shift.started = true
  ticket.step = 'pour'
}

export function ovenStatus(ticket, width) {
  const { bake } = ticket.batch
  if (bake > bakeTarget + width) return 'toasty'
  if (bake >= bakeTarget - width) return 'golden'
  return 'heating'
}

// The shift owns all the clocks. A station only handles the player's current gesture.
export function advanceTime(shift, dt, beep) {
  if (!shift.started) return
  const before = shift.elapsed
  shift.elapsed += dt
  const width = ovenWindow(shift.mode, shift.gear)
  for (const ticket of shift.tickets) {
    const { batch, arrival, order, limit } = ticket
    if (arrival > shift.elapsed || ticket.result) continue
    if (arrival > before) beep('arrive')
    const remaining = limit - batch.elapsed
    batch.elapsed = shift.elapsed - arrival
    if (remaining > 8 && limit - batch.elapsed <= 8) beep('warn')
    if (ticket.mixLeft > 0) {
      ticket.mixLeft = Math.max(0, ticket.mixLeft - dt)
      if (ticket.mixLeft === 0) {
        ticket.step = order.recipe.roll ? 'roll' : 'portion'
        beep('pop')
      }
    }
    if (!ticket.baking || batch.bake === 1) continue
    const wasHeating = ovenStatus(ticket, width) === 'heating'
    batch.bake = clamp(batch.bake + (dt * bakeTarget) / order.recipe.seconds)
    batch.color = browning(batch.bake, width)
    if (wasHeating && ovenStatus(ticket, width) === 'golden') beep('ding')
  }
}

export function pullTray(ticket) {
  if (!ticket.baking) return
  ticket.baking = false
  ticket.step = ticket.order.recipe.frost ? 'frost' : 'decorate'
}

export function serve(shift, ticket) {
  if (ticket.step !== 'decorate') return
  ticket.result = scoreBatch(ticket.batch, ticket.order, shift.mode, shift.gear)
  ticket.step = 'result'
  // A fast baker never has to wait at an empty counter.
  const pending = shift.tickets.filter((t) => !t.result)
  if (pending.length && pending[0].arrival > shift.elapsed) {
    pending.forEach((t, index) => {
      t.arrival = shift.elapsed + index * shift.mode.interval
    })
  }
}

export function nextTicket(shift) {
  const pending = shift.tickets.filter((t) => !t.result && t.arrival <= shift.elapsed)
  // Prioritize hot trays, then the closest deadline that can still earn a tip.
  const hot = pending.filter((t) => t.baking)
  const untilGolden = (t) => (bakeTarget - t.batch.bake) * t.order.recipe.seconds
  const remaining = (t) => t.limit - t.batch.elapsed
  return (
    hot.sort((a, b) => untilGolden(a) - untilGolden(b))[0] ??
    pending.filter((t) => remaining(t) > 0).sort((a, b) => remaining(a) - remaining(b))[0] ??
    pending[0]
  )
}
