import { modes, completeDay, buy, clamp } from './game/rules.js'
import { createShift, advanceTime, accept, pullTray, serve, nextTicket } from './game/shift.js'
import { load, fresh, persist, wipeSave } from './storage/save.js'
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
  shift,
  active,
  step,
  ctx,
  panel
// Keep unfinished gestures and selected toppings when switching tickets.
const workspaces = new Map()
const results = () => shift.tickets.map((t) => t.result).filter(Boolean)
const beep = (id) => sound(id, save.sound)
const earned = () => (shift ? results().reduce((sum, r) => sum + r.tips, 0) : 0)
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
  hud.innerHTML = ui.hud(save, day, playing() ? shift : null, active, save.coins + earned())
  if (playing()) updateTimers()
}
function updateTimers() {
  ui.updateTickets(hud, shift)
  const bar = scene.querySelector('#patience')
  if (bar) bar.style.width = clamp(1 - active.batch.elapsed / active.limit) * 100 + '%'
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
      `<h2>Wipe all save data?</h2><p>This permanently deletes your bakery’s days, coins, scores, unlocks, upgrades and settings in this browser.</p>${button('erase', 'Yes, wipe my save')}${button('settings', 'Cancel', 'plain')}`,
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

function workspace(ticket) {
  const { order, batch, index } = ticket
  const view = document.createElement('div')
  view.innerHTML = `<div class="countertop"></div>${ui.ticket(order, index, shift.mode)}<section class="stage"></section><div class="cue" role="status"></div>`
  function cue(text, actions = []) {
    view.querySelector('.cue').innerHTML = `<span>${text}</span>${actions
      .map(([id, label], i) => ui.button(id, label, i < actions.length - 1 ? 'secondary' : ''))
      .join('')}`
  }
  function next(name) {
    workspaces.delete(ticket)
    if (name === 'result') {
      serve(shift, ticket)
      if (ticket.result.score >= 85) confetti()
      beep('win')
    } else ticket.step = name
    show(ticket)
  }
  const context = {
    view,
    stage: view.querySelector('.stage'),
    ticket,
    batch,
    mode: shift.mode,
    order,
    save,
    next,
    cue,
    beep,
    pull,
    refreshHUD,
  }
  stations[ticket.step](context)
  // Mixers can finish offscreen. Rebuild their view from the ticket when returning.
  if (ticket.step !== 'stir') workspaces.set(ticket, context)
  return context
}

function pull(ticket) {
  if (!ticket.baking) return
  pullTray(ticket)
  workspaces.delete(ticket)
  if (ticket === active) show(ticket)
  else refreshHUD()
}

function show(ticket, { keepHUD = false } = {}) {
  if (!ticket || ticket.arrival > shift.elapsed) return
  ctx?.cancel?.()
  ctx = null
  active = ticket
  step = game.dataset.step = ticket.step
  scene.className = stations[step] ? 'kitchen' : 'shop'
  if (step === 'order') {
    scene.innerHTML =
      ui.counter(ticket.order) +
      `<div class="advance">${ui.button('accept', 'Take order ' + icon('arrow'))}</div>
      <div class="shift-tip">${
        shift.started
          ? 'Switch tickets anytime. Ovens keep baking!'
          : 'Click a ticket or press 1–3 to switch orders. The shift starts when you take this one.'
      }</div>`
  } else if (step === 'result') {
    scene.innerHTML = ui.receipt(ticket.order, ticket.result, !nextTicket(shift))
  } else {
    ctx = workspaces.get(ticket) ?? workspace(ticket)
    scene.replaceChildren(ctx.view)
    if (ticket.baking) ctx.tick()
  }
  if (!keepHUD) refreshHUD()
}

function switchTicket(index) {
  const ticket = shift.tickets[index]
  if (ticket === active || !ticket || ticket.arrival > shift.elapsed) return
  beep('tap')
  show(ticket)
}

function home() {
  workspaces.clear()
  ctx = active = shift = null
  day = 0
  step = game.dataset.step = 'home'
  scene.className = 'village'
  scene.innerHTML = ui.title(save)
  refreshHUD()
}

function summary() {
  save = completeDay(save, day, results())
  store()
  step = game.dataset.step = 'summary'
  scene.innerHTML = ui.summary(save, results(), warning)
  refreshHUD()
  beep('win')
  confetti()
}

game.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action]')
  if (!btn || btn.disabled) return
  const { action, id } = btn.dataset
  enableAudio()
  if (action !== 'sound' && action !== 'ticket') beep('tap')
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
      if (step === 'summary') scene.innerHTML = ui.summary(save, results(), warning)
      break
    case 'erase':
      warning = wipeSave()
      notice.textContent = warning || ''
      if (warning) break
      save = fresh()
      closePanel()
      home()
      break
    case 'home':
      closePanel()
      home()
      break
    case 'begin':
      closePanel()
      workspaces.clear()
      day = save.days + 1
      shift = createShift(day, modes[save.mode], save.gear)
      store()
      show(shift.tickets[0])
      beep('arrive')
      break
    case 'ticket':
      switchTicket(Number(id))
      break
    case 'pull':
      pull(shift.tickets[Number(id)])
      break
    case 'accept':
      accept(shift, active)
      show(active)
      break
    case 'advance': {
      const pending = nextTicket(shift)
      if (pending) show(pending)
      else summary()
      break
    }
    default:
      ctx?.action?.(action)
  }
})

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  if (playing() && !panel && /^[1-3]$/.test(e.key)) switchTicket(Number(e.key) - 1)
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
  if (playing() && !panel && !document.hidden && shift.started) {
    advanceTime(shift, dt, beep)
    // Keep the ticket buttons mounted if a mixer finishes mid-click on another tray.
    if (step !== active.step) show(active, { keepHUD: true })
    else ctx?.tick?.(dt)
    updateTimers()
  }
  requestAnimationFrame(frame)
}
notice.textContent = warning || ''
home()
requestAnimationFrame(frame)
