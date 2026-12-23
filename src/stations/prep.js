import { repeat, svg } from '../ui/art.js'
import { clamp, pourTarget, accuracy } from '../game/rules.js'
import { mixSeconds } from '../game/shift.js'
import { meter, dial } from './shared.js'

function bowl() {
  return svg(
    `<defs>
    <linearGradient id="glaze"><stop stop-color="#287879"/><stop offset=".24" stop-color="#91eed7"/><stop offset=".55" stop-color="#60d3bf"/><stop offset="1" stop-color="#238b94"/></linearGradient>
    <radialGradient id="mix"><stop stop-color="#ffe6ad"/><stop offset="1" stop-color="#d58a44"/></radialGradient>
    </defs>
    <ellipse cx="260" cy="394" rx="192" ry="22" fill="#722e2444"/>
    <g stroke="#653832" stroke-width="6">
    <rect x="169" y="357" width="185" height="40" rx="19" fill="#3c9d95"/>
    <path d="M21 171Q49 389 261 384Q463 388 499 171Z" fill="url(#glaze)"/>
    <ellipse cx="260" cy="161" rx="240" ry="145" fill="#acf4dc"/>
    <ellipse cx="260" cy="161" rx="224" ry="130" fill="#308782" stroke="#326565"/>
    <ellipse cx="260" cy="177" rx="206" ry="113" fill="#7bc8b3" stroke="none"/>
    </g>
    <ellipse id="dough" cx="260" cy="189" rx="178" ry="98" fill="url(#mix)"/>
    <g id="swirls" fill="none" stroke="#ffe8ae" stroke-width="10" transform="translate(260 189) scale(1 .55)">
    <path d="M-152 24C-172-183 135-187 132-24S-96 135-96 11S69-74 59-10Q46 57-18 28"/>
    <path d="M-135 61Q-34 231 126 92" stroke="#c67a3e"/>
    </g>
    <g id="flour" fill="ivory">${repeat(29, (i) => `<circle cx="${260 + 25 * Math.cos(i * 2.4) * Math.sqrt(i)}" cy="${182 + 13 * Math.sin(i * 2.4) * Math.sqrt(i)}" r="${22 + 10 * Math.sin(i)}" fill="${i % 3 ? '#fff9e6' : '#fffdf4'}"/>`)}</g>
    <path fill="none" d="M105 322Q246 403 404 327" stroke="#d2f6db" stroke-width="9"/>
    <path fill="#fff4db" d="M260 350Q218 328 245 319Q255 317 260 326Q272 311 282 324Q290 335 260 350"/>
    `,
    '0 0 520 420',
  )
}

const bag = svg(
  `<g stroke="#74392a" stroke-width="5">
  <path d="M25 17L154 17L163 158Q93 175 14 157Z" fill="#fff3d5"/>
  <path d="M16 131Q85 145 161 131L163 158Q93 175 14 157Z" fill="#e75e6c"/>
  <rect x="19" y="8" width="141" height="25" rx="7" fill="#ff9c95"/>
  <ellipse cx="89" cy="83" rx="56" ry="38" fill="#fc9399" stroke="#db5e68"/>
  </g><text text-anchor="middle" x="89" y="92" font-size="31" font-weight="700" fill="#642e23">Flour</text>`,
  '0 0 180 172',
)

export function pour(ctx) {
  const { batch, mode, stage, cue, next, beep } = ctx
  cue('Hold the flour bag. Release in the green zone.')
  stage.innerHTML = `<div class="bowl">${bowl()}</div>
    <div id="stream"></div><button class="bag" aria-label="Pour flour">${bag}</button>
    <div class="measure">${meter(pourTarget, mode.window)}<b id="reading">Hold to pour</b></div>`
  const btn = stage.querySelector('.bag')
  const reading = stage.querySelector('#reading')
  let pouring = false,
    chimed = false
  const inGreen = () => accuracy(batch.flour, pourTarget, mode.window) === 1
  const update = () => {
    const f = batch.flour
    stage.querySelector('#flour').style.transform = `scale(${Math.sqrt(f)})`
    dial(stage, f)
    if (!f) return
    const perfect = inGreen()
    reading.textContent = perfect ? 'Just right!' : f < pourTarget ? 'Keep pouring' : 'A bit extra!'
    if (perfect && !chimed) {
      beep('ding')
      chimed = true
    }
  }
  const stop = (event) => {
    if (!pouring) return
    pouring = false
    stage.classList.remove('pouring')
    if (event?.type === 'pointerup' && inGreen()) {
      next('stir')
      return
    }
    cue('Happy with the flour?', [
      ['retry', 'Pour again'],
      ['stir', 'Start mixing'],
    ])
  }
  btn.onpointerdown = (e) => {
    if (e.button || pouring) return
    btn.setPointerCapture(e.pointerId)
    pouring = true
    stage.classList.add('pouring')
    cue('Release in the green zone.')
  }
  btn.onpointerup = stop
  btn.onlostpointercapture = stop
  ctx.cancel = stop
  ctx.tick = (dt) => {
    if (!pouring) return
    batch.flour = clamp(batch.flour + dt / 3.25)
    update()
    if (batch.flour >= 1) stop()
  }
  ctx.action = (id) => {
    if (id === 'retry') {
      batch.flour = 0
      next('pour')
    }
    if (id === 'stir') {
      ctx.ticket.mixLeft = mixSeconds
      next('stir')
    }
  }
  update()
}

export function stir(ctx) {
  const { batch, stage, cue, order, ticket } = ctx
  stage.innerHTML = `<div class="bowl stirring">${bowl()}<div class="spoon">${svg(`<ellipse cx="36" cy="171" rx="31" ry="39" fill="#b96632" stroke="#6d341d" stroke-width="5"/><ellipse cx="36" cy="177" rx="20" ry="27" fill="#833915"/><rect x="24" y="5" width="24" height="155" rx="12" fill="#f5aa54" stroke="#6d341d" stroke-width="5"/><path d="M32 20V144" stroke="#ffd796" stroke-width="5"/>`, '0 0 72 215')}</div></div>
    <div class="mix-progress">Mix the ${order.recipe.mix} ${meter()}</div>`
  const flour = stage.querySelector('#flour')
  const spoon = stage.querySelector('.spoon')
  const swirls = stage.querySelector('#swirls')
  function hint() {
    if (ticket.mixLeft > 0) cue('Mixing automatically. You can switch orders!')
    else cue('Ready to mix the ' + order.recipe.mix + '?', [['mix', 'Start mixing']])
  }
  ctx.action = (id) => {
    if (id !== 'mix' || ticket.mixLeft > 0) return
    ticket.mixLeft = mixSeconds
    hint()
  }
  function draw() {
    const progress = ticket.mixLeft > 0 ? 1 - ticket.mixLeft / mixSeconds : 0
    const angle = progress * Math.PI * 8
    flour.style.opacity = 1 - progress
    flour.style.transform = `scale(${Math.sqrt(batch.flour)}) rotate(${progress * 650}deg)`
    swirls.setAttribute('transform', `translate(260 189) scale(1 .55) rotate(${progress * 900})`)
    spoon.style.transform = `translate(${Math.cos(angle) * 118}px, ${Math.sin(angle) * 63}px) rotate(${28 + Math.cos(angle) * 15}deg)`
    dial(stage, progress)
  }
  ctx.tick = () => {
    if (ticket.mixLeft > 0) draw()
  }
  hint()
  draw()
}

export function roll(ctx) {
  const { stage, cue, next, beep } = ctx
  cue('Move the pin across the pastry, left and right.')
  stage.innerHTML = `<div class="rolling"><div class="pastry"></div><div class="pin"></div></div>
    <div class="mix-progress">Roll it thin ${meter()}</div>`
  const board = stage.querySelector('.rolling')
  let last,
    progress = 0
  board.onpointermove = (e) => {
    const b = board.getBoundingClientRect()
    const x = clamp((e.clientX - b.left) / b.width)
    const before = progress
    progress = clamp(progress + Math.abs(x - (last ?? x)) / 4)
    last = x
    stage.querySelector('.pin').style.left = x * 100 + '%'
    stage.querySelector('.pastry').style.transform = `scaleX(${0.35 + progress * 0.65})`
    dial(stage, progress)
    if (Math.floor(progress * 5) !== Math.floor(before * 5)) beep('pop')
    if (progress === 1) next('portion')
  }
  board.onpointerleave = () => {
    last = undefined
  }
}

export function portion(ctx) {
  const { stage, order, batch, cue, next, beep, save } = ctx
  const count = order.quantity
  stage.innerHTML = `<button class="scoop" aria-label="Scoop ${order.recipe.mix}">${bowl()}<b>Scoop</b></button>
    <div class="pan count${count}">${repeat(count, (i) => `<button class="slot" aria-label="Portion ${i + 1}"></button>`)}</div>
    <span class="dollop cursor"></span>`
  const scoop = stage.querySelector('.scoop')
  const cursor = stage.querySelector('.cursor')
  const slots = [...stage.querySelectorAll('.slot')]
  let held = false
  function hint() {
    const ready = batch.items.length === count
    cue(
      ready
        ? 'Tray ready!'
        : held
          ? 'Aim for the center of an empty ring.'
          : 'Click the bowl to scoop, then click a ring.',
      [...(batch.items.length ? [['undo', 'Undo']] : []), ...(ready ? [['oven', 'To oven']] : [])],
    )
  }
  function move(e) {
    const b = stage.getBoundingClientRect()
    cursor.style.left = ((e.clientX - b.left) / b.width) * 100 + '%'
    cursor.style.top = ((e.clientY - b.top) / b.height) * 100 + '%'
  }
  function release(e) {
    if (!held) return
    const slot = slots.find((s) => {
      const b = s.getBoundingClientRect()
      return (
        !s.hasChildNodes() &&
        Math.hypot((e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5) <
          0.55
      )
    })
    if (!slot) return
    const b = slot.getBoundingClientRect()
    const dx = save.gear.scoop ? 0 : (e.clientX - b.left) / b.width - 0.5
    const dy = save.gear.scoop ? 0 : (e.clientY - b.top) / b.height - 0.5
    batch.items.push({
      slot: slots.indexOf(slot),
      distance: Math.hypot(dx, dy) * 1.8,
      dx,
      dy,
      frost: 0,
    })
    slot.innerHTML = `<span class="dollop" style="left:${50 + dx * 45}%;top:${50 + dy * 45}%"></span>`
    held = false
    stage.classList.remove('holding')
    beep('pop')
    hint()
  }
  stage.onpointermove = move
  scoop.onpointerdown = (e) => {
    if (batch.items.length === count || e.button) return
    held = true
    scoop.setPointerCapture(e.pointerId)
    stage.classList.add('holding')
    move(e)
    beep('tap')
    hint()
  }
  stage.onpointerup = release
  ctx.action = (id) => {
    if (id === 'undo' && batch.items.length) {
      slots[batch.items.pop().slot].innerHTML = ''
      hint()
    }
    if (id === 'oven') {
      batch.items.sort((a, b) => a.slot - b.slot)
      next('oven')
    }
  }
  hint()
}
