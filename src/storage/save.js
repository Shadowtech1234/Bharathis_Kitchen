import { modes } from '../game/rules.js'
import { recipes } from '../data/menu.js'

export const key = 'bharathis-bakery:save:v1'
export const fresh = () => ({
  days: 0,
  coins: 0,
  earned: 0,
  best: 0,
  mode: 'Normal',
  sound: true,
  music: true,
  unlocks: ['cookie'],
  gear: { scoop: false, oven: false },
})

function valid(data) {
  return (
    data &&
    [data.days, data.coins, data.earned, data.best].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) &&
    data.best <= 100 &&
    data.coins <= data.earned &&
    typeof data.mode === 'string' &&
    Object.hasOwn(modes, data.mode) &&
    [data.sound, data.music, data.gear?.scoop, data.gear?.oven].every(
      (v) => typeof v === 'boolean',
    ) &&
    Array.isArray(data.unlocks) &&
    JSON.stringify(data.unlocks) ===
      JSON.stringify(recipes.filter((r) => r.day <= data.days + 1).map((r) => r.id))
  )
}

const unavailable = 'Browser storage unavailable. Progress lasts until you leave.'
export function load(storage) {
  let raw
  try {
    raw = (storage ?? window.localStorage).getItem(key)
  } catch {
    return { save: fresh(), warning: unavailable }
  }
  if (raw === null) return { save: fresh() }
  try {
    const save = JSON.parse(raw)
    if (valid(save)) return { save }
  } catch {
    /* show the same warning for malformed JSON and invalid fields */
  }
  return {
    save: fresh(),
    warning: 'Unreadable save. Starting fresh. Your next save will replace it.',
  }
}
export function persist(save, storage) {
  try {
    ;(storage ?? window.localStorage).setItem(key, JSON.stringify(save))
  } catch {
    return unavailable
  }
}

export function wipeSave(storage) {
  try {
    ;(storage ?? window.localStorage).removeItem(key)
  } catch {
    return 'Could not wipe your save. Browser storage is unavailable.'
  }
}
