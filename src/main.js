import { modes, ordersPerDay, orderFor, scoreBatch, completeDay, buy, clamp } from './game/rules.js'
import { load, fresh, persist } from './storage/save.js'
import { enableAudio, sound, music } from './game/audio.js'
import { pour, stir, roll, portion } from './stations/prep.js'
import { oven } from './stations/oven.js'
import { decorate, frost } from './stations/finish.js'
import { icon } from './ui/art.js'
import * as ui from './ui/screens.js'

const game = document.querySelector('#game')
const scene = document.querySelector('#scene')
const hud = document.querySelector('#hud')
const modal = document.querySelector('#modal')
const notice = document.querySelector('#notice')
const effects = document.querySelector('#effects')
const stations = { pour, stir, portion, roll, oven, frost, decorate }
let { save, warning } = load()
let day = 0,
  index = 0,
  results = [],
  order,
  batch,
  step,
  ctx,
  panel
const beep = (id) => sound(id, save.sound)
const earned = () => results.reduce((sum, r) => sum + r.tips, 0)
const playing = () => day > 0 && step !== 'summary'

function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720)
  game.style.setProperty('--scale', scale)
}
window.addEventListener('resize', fit)
fit()

function store() {
  warning = persist(save)
  notice.textContent = warning || ''
}
function refreshHUD() {
  hud.innerHTML = ui.hud(save, day, index, step, save.coins + earned())
}
function cue(text, actions = []) {
  scene.querySelector('.cue').innerHTML = `<span>${text}</span>${actions
    .map(([id, label], i) => ui.button(id, label, i < actions.length - 1 ? 'secondary' : ''))
    .join('')}`
}

function openPanel(id) {
  ctx?.cancel?.()
  panel = id
  scene.inert = hud.inert = true
  game.classList.add('paused')
  music(save, playing())
  const { button } = ui
  const screens = {
    play: () => ui.difficulties(save),
    book: () => ui.book(save),
    shop: () => ui.shop(save),
    settings: () => ui.settings(save, false),
    pause: () => ui.settings(save, true),
    reset: () =>
      `<h2>Reset progress?</h2><p>This clears all days, upgrades and settings in this browser.</p>${button('erase', 'Reset everything')}${button('settings', 'Cancel', 'plain')}`,
    quit: () =>
      `<h2>Leave day ${day}?</h2><p>This day’s orders and tips will be lost. Completed days stay saved.</p>${button('home', 'Leave day')}${button('close', 'Resume', 'plain')}`,
  }
  modal.innerHTML = `<div class="paper ${id}">${ui.round('close', 'Close', 'close')}${screens[id]()}</div>`
  if (!modal.open) modal.show()
}
function closePanel() {
  panel = null
  modal.close()
  modal.innerHTML = ''
  game.classList.remove('paused')
  scene.inert = hud.inert = false
  music(save, false)
}

function confetti() {
  effects.replaceChildren()
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement('i')
    bit.style.left = Math.random() * 100 + '%'
    bit.style.background = ['#ffc631', '#ff659a', '#50d4b1', '#fffad3'][i % 4]
    bit.style.animationDelay = Math.random() * 0.65 + 's'
    bit.onanimationend = () => bit.remove()
    effects.append(bit)
  }
}

function next(name) {
  ctx = null
  step = name
  game.dataset.step = name
  scene.className = name === 'home' ? 'village' : stations[name] ? 'kitchen' : 'shop'
  if (name === 'home') {
    day = 0
    results = []
    scene.innerHTML = ui.title(save)
  } else if (name === 'order') {
    index = results.length
    order = orderFor(day, index)
    batch = { flour: 0, items: [], elapsed: 0, bake: 0 }
    scene.innerHTML =
      ui.counter(order) +
      `<div class="advance">${ui.button('accept', 'Take order ' + icon('arrow'))}</div>`
    beep('arrive')
  } else if (name === 'result') {
    const result = scoreBatch(batch, order, modes[save.mode], save.gear)
    results.push(result)
    scene.innerHTML = ui.receipt(order, result, results.length === ordersPerDay)
    if (result.score >= 85) confetti()
    beep('win')
  } else if (name === 'summary') {
    save = completeDay(save, day, results)
    store()
    scene.innerHTML = ui.summary(save, results, warning)
    beep('win')
    confetti()
  } else {
    const mode = modes[save.mode]
    scene.innerHTML = `<div class="countertop"></div>${ui.ticket(order, index, mode)}<section class="stage"></section><div class="cue" role="status"></div>`
    ctx = { stage: scene.querySelector('.stage'), batch, mode, order, save, next, cue, beep }
    stations[name](ctx)
  }
  refreshHUD()
}

game.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action]')
  if (!btn || btn.disabled) return
  const { action, id } = btn.dataset
  enableAudio()
  if (action !== 'sound') beep('tap')
  switch (action) {
    case 'settings':
    case 'play':
    case 'reset':
    case 'pause':
    case 'quit':
    case 'shop':
    case 'book':
      openPanel(action)
      break
    case 'close':
      closePanel()
      break
    case 'sound':
    case 'music':
      save[action] = !save[action]
      store()
      refreshHUD()
      if (panel) openPanel(panel)
      else music(save, false)
      break
    case 'mode':
      save.mode = id
      store()
      openPanel('play')
      break
    case 'buy':
      save = buy(save, id)
      store()
      beep('ding')
      openPanel('shop')
      if (step === 'summary') scene.innerHTML = ui.summary(save, results, warning)
      break
    case 'erase':
      save = fresh()
      store()
      closePanel()
      next('home')
      break
    case 'home':
      closePanel()
      next('home')
      break
    case 'begin':
      closePanel()
      results = []
      day = save.days + 1
      store()
      next('order')
      break
    case 'accept':
      next('pour')
      break
    case 'advance':
      next(results.length === ordersPerDay ? 'summary' : 'order')
      break
    default:
      ctx?.action?.(action)
  }
})

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  if (panel) closePanel()
  else if (playing()) openPanel('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing() && !panel) openPanel('pause')
  music(save, document.hidden || Boolean(panel && playing()))
})

let last = performance.now()
function frame(now) {
  const dt = Math.max(0, Math.min(0.15, (now - last) / 1000))
  last = now
  if (ctx && !panel && !document.hidden) {
    batch.elapsed += dt
    const bar = document.querySelector('#patience')
    if (bar) bar.style.width = clamp(1 - batch.elapsed / ctx.mode.patience) * 100 + '%'
    ctx.tick?.(dt)
  }
  requestAnimationFrame(frame)
}
notice.textContent = warning || ''
next('home')
requestAnimationFrame(frame)
