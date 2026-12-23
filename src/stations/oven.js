import { doughColor, treat } from '../ui/art.js'
import { clamp, bakeTarget, browning, ovenWindow } from '../game/rules.js'
import { meter, dial } from './shared.js'

export function oven(ctx) {
  const { batch, stage, order, mode, save, beep, cue, next } = ctx
  const width = ovenWindow(mode, save.gear)
  batch.color = 0
  const duration = order.recipe.seconds / bakeTarget
  stage.innerHTML = `<div class="oven">
    <div class="oven-panel"><i></i>${meter(bakeTarget, width)}<i></i></div>
    <button class="door" aria-label="Take out tray">
      <div class="element"></div>
      <div class="rack">${batch.items.map((item) => `<span style="translate:${item.dx * 30}px ${item.dy * 40}px">${treat(order.recipe, item, 0)}</span>`).join('')}</div>
      <div class="glass"></div>
      <div class="handle"></div>
    </button><b class="timer">Ready?</b>
  </div>`
  const door = stage.querySelector('.door')
  const oven = stage.querySelector('.oven')
  let started = false,
    rang = false
  function remove() {
    if (!started) return
    next(order.recipe.frost ? 'frost' : 'decorate')
  }
  door.onclick = () => (started ? remove() : start())
  function start() {
    started = true
    oven.classList.add('hot')
    door.setAttribute('aria-label', 'Take out tray')
    cue('Pull the tray when the marker reaches green.', [['take', 'Take out']])
  }
  door.setAttribute('aria-label', 'Start baking')
  cue('Watch the color as they bake.', [['start', 'Start baking']])
  ctx.action = (id) => (id === 'start' ? start() : remove())
  ctx.tick = (dt) => {
    if (!started) return
    batch.bake = clamp(batch.bake + dt / duration)
    const value = batch.bake
    dial(stage, value)
    oven.style.setProperty('--heat', Math.min(1, value * 1.35))
    const golden = value >= bakeTarget - width
    if (golden && !rang) {
      beep('ding')
      rang = true
    }
    const late = value > bakeTarget + width
    stage.querySelector('.timer').textContent = late
      ? 'Extra toasty!'
      : golden
        ? 'Golden!'
        : 'Baking…'
    oven.classList.toggle('golden', golden && !late)
    batch.color = browning(value, width)
    stage.querySelectorAll('.treat').forEach((t) => {
      t.querySelector('.crust').setAttribute('fill', doughColor(batch.color))
      t.style.transform = `scale(${0.68 + Math.min(0.32, value * 0.5)})`
      t.style.setProperty('--burn', 1 - Math.max(0, batch.color - 0.8) * 3.5)
    })
    if (value === 1) {
      started = false
      door.onclick = () => next(order.recipe.frost ? 'frost' : 'decorate')
      ctx.action = door.onclick
      cue('Heat off! You can still decorate this batch.', [['take', 'Take out']])
    }
  }
}
