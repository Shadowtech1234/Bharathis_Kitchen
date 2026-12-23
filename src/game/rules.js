import { guests, recipes, toppings } from '../data/menu.js'

export const modes = {
  Relaxed: { window: 0.2, patience: Infinity, interval: 10, targets: 'Wide' },
  Normal: { window: 0.12, patience: 70, interval: 8, targets: 'Medium' },
  Challenging: { window: 0.065, patience: 57, interval: 5, targets: 'Narrow' },
}
export const extraSeconds = 4
export const timeLimit = (order, mode) =>
  mode.patience + (order.recipe.frost || order.recipe.roll ? extraSeconds : 0)
export const upgrades = {
  scoop: { name: 'Magic scoop', price: 30, detail: 'Centers every portion on the tray.' },
  oven: { name: 'Deluxe oven', price: 55, detail: 'Keeps treats golden for 50% longer.' },
}
export const clamp = (n) => Math.min(1, Math.max(0, n))
export const ordersPerDay = 3

export function orderFor(day, index) {
  const available = recipes.filter((r) => r.day <= day)
  const choices = toppings.filter((t) => t.day <= day)
  const recipe = available[(day - 1 + index) % available.length]
  const topping = choices[(day + index - 1) % choices.length]
  const guest = guests[((day - 1) * 3 + index + Math.floor((day - 1) / 2)) % guests.length]
  const quantity = 2 + ((index + day - 1 + Math.floor((day - 1) / 3)) % 3)
  return { recipe, topping, guest, quantity, choices }
}

export const pourTarget = 0.68
export const bakeTarget = 0.7
export const ovenWindow = (mode, gear) => mode.window * (gear.oven ? 1.5 : 1)

// Keep the tray golden through the whole green zone, including with the upgraded oven.
export function browning(value, width) {
  const start = bakeTarget - width,
    end = bakeTarget + width
  if (value < start) return (0.65 * value) / start
  if (value <= end) return 0.7
  return 0.8 + (0.2 * (value - end)) / (1 - end)
}
export function accuracy(value, target, width) {
  return clamp(1 - Math.max(0, Math.abs(value - target) - width) * 3.6)
}

export function scoreBatch(batch, order, mode, gear) {
  const { quantity, recipe, topping } = order
  const mean = (fn) => batch.items.reduce((sum, item) => sum + fn(item), 0) / quantity
  const measure = accuracy(batch.flour, pourTarget, mode.window)
  const placement = mean((item) => clamp(1 - Math.max(0, item.distance - 0.22)))
  const timing = accuracy(batch.bake, bakeTarget, ovenWindow(mode, gear))
  const finish = mean(
    (item) =>
      (item.topping === topping.id ? 1 : 0) * (recipe.frost ? 0.5 : 1) +
      (recipe.frost ? 0.5 * item.frost : 0),
  )
  const limit = timeLimit(order, mode)
  const late = batch.elapsed >= limit
  const patience = clamp(1 - batch.elapsed / limit)
  const parts = [
    ['Flour', measure, 20, batch.flour < pourTarget ? 'Add more flour' : 'Use less flour'],
    ['Portions', placement, 15, 'Aim for the centers'],
    [
      'Baking',
      timing,
      25,
      batch.bake < bakeTarget ? 'Bake a little longer' : 'Pull the tray earlier',
    ],
    ['Decoration', finish, 30, recipe.frost ? 'Frost and match each cake' : 'Match every topping'],
    ['Patience', Math.min(1, patience * 3), 10, late ? 'Time ran out' : 'Serve a little sooner'],
  ].map(([label, value, max, hint]) => ({ label, points: Math.round(max * value), max, hint }))
  const subtotal = parts.reduce((n, p) => n + p.points, 0)
  const penalty = late ? Math.min(25, subtotal) : 0
  const score = subtotal - penalty
  return {
    parts,
    score,
    late,
    penalty,
    tips: late ? 0 : Math.round(score / 10) + quantity,
    items: batch.items,
    bake: batch.color,
  }
}

export function completeDay(save, day, results) {
  if (save.days !== day - 1 || results.length !== ordersPerDay) return save
  const earned = results.reduce((n, r) => n + r.tips, 0)
  return {
    ...save,
    days: day,
    coins: save.coins + earned,
    earned: save.earned + earned,
    best: Math.max(
      save.best,
      Math.round(results.reduce((s, r) => s + r.score, 0) / results.length),
    ),
    unlocks: recipes.filter((r) => r.day <= day + 1).map((r) => r.id),
  }
}

export function buy(save, id) {
  if (!Object.hasOwn(upgrades, id) || save.gear[id] || save.coins < upgrades[id].price) return save
  return { ...save, coins: save.coins - upgrades[id].price, gear: { ...save.gear, [id]: true } }
}
