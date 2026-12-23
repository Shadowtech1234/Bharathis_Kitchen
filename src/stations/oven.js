import { doughColor, treat } from '../ui/art.js'
import { bakeTarget, ovenWindow } from '../game/rules.js'
import { ovenStatus } from '../game/shift.js'
import { meter, dial } from './shared.js'

export function oven(ctx) {
  const { ticket, batch, stage, order, mode, save, cue, pull, refreshHUD } = ctx
  const width = ovenWindow(mode, save.gear)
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
  door.onclick = () => (ticket.baking ? pull(ticket) : start())
  function start() {
    ticket.baking = true
    oven.classList.add('hot')
    door.setAttribute('aria-label', 'Take out tray')
    cue('Switch orders anytime. Tap Pull when this ticket turns green!', [['take', 'Take out']])
    refreshHUD()
  }
  door.setAttribute('aria-label', 'Start baking')
  cue('Watch the color as they bake.', [['start', 'Start baking']])
  ctx.action = door.onclick
  let lastValue
  ctx.tick = () => {
    const value = batch.bake
    if (!ticket.baking || value === lastValue) return
    lastValue = value
    dial(stage, value)
    oven.style.setProperty('--heat', Math.min(1, value * 1.35))
    const status = ovenStatus(ticket, width)
    const golden = status === 'golden'
    const late = status === 'toasty'
    stage.querySelector('.timer').textContent = late
      ? 'Extra toasty!'
      : golden
        ? 'Golden!'
        : 'Baking…'
    oven.classList.toggle('golden', golden)
    stage.querySelectorAll('.treat').forEach((t) => {
      t.querySelector('.crust').setAttribute('fill', doughColor(batch.color))
      t.style.transform = `scale(${0.68 + Math.min(0.32, value * 0.5)})`
      t.style.setProperty('--burn', 1 - Math.max(0, batch.color - 0.8) * 3.5)
    })
    if (value === 1) {
      cue('Heat off! You can still decorate this batch.', [['take', 'Take out']])
    }
  }
}
