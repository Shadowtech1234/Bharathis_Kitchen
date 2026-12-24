import { icon, repeat, guestArt, treat, toppingArt } from './art.js'
import {
  bakeTarget,
  extraSeconds,
  modes,
  upgrades,
  ordersPerDay,
  ovenWindow,
} from '../game/rules.js'
import { ovenStatus } from '../game/shift.js'
import { recipes, toppings } from '../data/menu.js'

export const button = (id, label, style = '') =>
  `<button class="btn ${style}" data-action="${id}">${label}</button>`
export const round = (id, label, image) =>
  `<button class="round" aria-label="${label}" title="${label}" data-action="${id}">${icon(image)}</button>`
export const coins = (n) => `<span class="coins">${icon('coin')} ${n}</span>`
const preview = (r) =>
  treat(r, { topping: toppings.find((t) => t.day === r.day)?.id ?? toppings[0].id, frost: 1 })
const developerCredit = 'Developed by Theenash Muneeswaran'

export function title(save) {
  return `<div class="snow">${repeat(68, (i) => `<i style="left:${(i * 73) % 101}%;animation-duration:${7 + (i % 11)}s;animation-delay:-${i * 2.37}s;width:${3 + (i % 6)}px"></i>`)}</div>
    <img id="logo" draggable="false" alt="Bharathi's Bakery" src="./assets/logo.webp">
    <div class="sparkles">${repeat(10, (i) => `<i style="left:${[26, 34, 72, 60, 69, 28, 46, 37, 64, 80][i]}%;top:${[40, 15, 28, 8, 50, 51, 8, 60, 62, 66][i]}%;animation-delay:-${i * 0.53}s"></i>`)}</div>
    <div class="start">${button('play', icon('play') + (save.days ? 'Continue' : 'Play'), 'play')}
    ${save.days ? `<b>Day ${save.days + 1} · ${save.mode}</b>` : ''}</div>
    <button class="book-link" data-action="book">${icon('book')} Recipe Book</button>
    <footer class="developer-credit home-credit">${developerCredit}</footer>`
}
export function difficulties(save) {
  return `<h2>Choose your pace</h2><div class="modes">${Object.entries(modes)
    .map(
      ([id, m]) =>
        `<button data-action="mode" data-id="${id}" class="option ${save.mode === id ? 'selected' : ''}">${icon('heart')}<span><strong>${id}</strong>${m.patience === Infinity ? 'No deadline' : m.patience + 's per order'} · Guests every ${m.interval}s · ${m.targets} targets</span>${save.mode === id ? icon('check') : ''}</button>`,
    )
    .join('')}</div>
    <p>Timers start on arrival. Cupcakes and tarts get ${extraSeconds}s extra.<br>Late orders lose 25 points and earn no tips.</p>
    ${button('begin', `Open day ${save.days + 1} ${icon('arrow')}`)}`
}

export function book(save) {
  return `<h2>Recipe Book</h2><div class="recipes">${recipes
    .map((r) => {
      const unlocked = save.unlocks.includes(r.id)
      return `<article class="${unlocked ? '' : 'locked'}">${preview(r)}<h3>${r.name}</h3>${unlocked ? r.tip : 'Unlocks on day ' + r.day}</article>`
    })
    .join('')}</div><p>Best day · ${save.best}% &nbsp; Lifetime tips · ${coins(save.earned)}</p>
  ${button('shop', 'Kitchen upgrades')}`
}
export function shop(save) {
  return `<h2>Kitchen upgrades</h2><p>You have ${coins(save.coins)}</p>
    ${Object.entries(upgrades)
      .map(
        ([
          id,
          g,
        ]) => `<button class="option" data-action="buy" data-id="${id}" ${save.gear[id] || save.coins < g.price ? 'disabled' : ''}>
    <span><strong>${g.name}</strong>${g.detail}</span>${save.gear[id] ? 'Owned' : coins(g.price)}</button>`,
      )
      .join('')}
    <p>Earn coins by serving orders.</p>${button('close', 'Done')}`
}
export function settings(save, paused) {
  return `<h2>${paused ? 'Paused' : 'Settings'}</h2>
    ${['sound', 'music'].map((id, i) => `<button class="option" data-action="${id}"><strong>${i ? 'Music' : 'Master sound'}</strong><b>${save[id] ? 'On' : 'Off'}</b></button>`).join('')}
    <p>After each day, progress saves in this browser.</p>
    ${paused ? button('close', 'Resume') + button('quit', 'Leave day', 'plain') : button('close', 'Done') + button('reset', 'Wipe all save data', 'wipe')}
    <footer class="developer-credit settings-credit">${developerCredit}</footer>`
}

const stationNames = {
  order: 'Take order',
  pour: 'Pour flour',
  stir: 'Start mixing',
  roll: 'Roll pastry',
  portion: 'Portion',
  oven: 'Start oven',
  frost: 'Frost',
  decorate: 'Decorate',
}
function ticketTab(ticket, active) {
  const { index, order, step, result, baking } = ticket
  const detail = result ? `Served · ${result.score}%` : stationNames[step]
  return `<div class="tab ${ticket === active ? 'current' : ''} ${result ? 'served-tab' : ''}">
    <button class="switch" data-action="ticket" data-id="${index}" aria-pressed="${ticket === active}">
      <span class="number">${index + 1}</span>
      <strong>${order.guest.name}</strong><b class="remaining"></b>
      <span class="task">${detail}</span>
    </button>
    ${baking ? `<button class="pull" data-action="pull" data-id="${index}" aria-label="Pull tray ${index + 1}">Pull</button>` : ''}
  </div>`
}

export function hud(save, day, shift, active, total) {
  const served = shift?.tickets.filter((t) => t.result).length
  return `${
    shift
      ? `<div class="day">Day ${day} <span>${served} / ${ordersPerDay} served</span></div>
    <nav class="tickets" aria-label="Switch orders">${shift.tickets.map((t) => ticketTab(t, active)).join('')}</nav>`
      : ''
  }
    <div class="controls">${shift ? coins(total) : ''}
    ${round('sound', save.sound ? 'Mute sound' : 'Enable sound', save.sound ? 'sound' : 'mute')}
    ${shift ? round('pause', 'Pause', 'pause') : round('settings', 'Settings', 'settings')}</div>`
}

function setText(node, value) {
  if (node.textContent !== value) node.textContent = value
}

// Only change the labels, so the player can keep clicking as the clocks tick.
export function updateTickets(hud, shift) {
  const width = ovenWindow(shift.mode, shift.gear)
  hud.querySelectorAll('.tab').forEach((el, index) => {
    const ticket = shift.tickets[index]
    if (ticket.result) return
    const { arrival, batch, limit, order } = ticket
    const wait = arrival - shift.elapsed
    const button = el.querySelector('.switch')
    const task = el.querySelector('.task')
    if (wait > 0) {
      if (!button.disabled) button.disabled = true
      setText(task, `Arrives in ${Math.ceil(wait)}s`)
      return
    }
    if (button.disabled) {
      button.disabled = false
      setText(task, stationNames.order)
    }
    const left = limit - batch.elapsed
    el.classList.toggle('urgent', left <= 8)
    setText(
      el.querySelector('.remaining'),
      left === Infinity ? '∞' : left <= 0 ? 'Late' : Math.ceil(left) + 's',
    )
    if (!ticket.baking) {
      setText(
        task,
        ticket.mixLeft > 0 ? `Mixing · ${Math.ceil(ticket.mixLeft)}s` : stationNames[ticket.step],
      )
      return
    }
    const status = ovenStatus(ticket, width)
    const seconds = ((bakeTarget - width - batch.bake) * order.recipe.seconds) / bakeTarget
    if (el.dataset.oven !== status) el.dataset.oven = status
    setText(
      task,
      status === 'golden'
        ? 'Golden!'
        : status === 'toasty'
          ? 'Toasty!'
          : `Bake · ${(Math.ceil(seconds * 10) / 10).toFixed(1)}s`,
    )
  })
}

export function ticket(order, index, mode) {
  return `<aside class="ticket"><h3>Order #${index + 1}</h3>
    ${treat(order.recipe, { frost: 1, topping: order.topping.id })}
    <strong>${order.quantity} × ${order.recipe.name}</strong>
    <div>${toppingArt(order.topping.id)} ${order.topping.name}</div>
    <footer>${icon('heart')}${mode.patience === Infinity ? 'No rush' : '<span><i id="patience"></i></span>'}</footer>
    </aside>`
}
export function counter(order, result) {
  const { guest, quantity, recipe, topping } = order
  const mood = result?.late
    ? 'oops'
    : !result
      ? 'welcome'
      : result.score >= 85
        ? 'happy'
        : result.score >= 60
          ? 'welcome'
          : 'oops'
  const dialogue = !result
    ? `${guest.hi} Could I get <b>${quantity} ${recipe.name.toLowerCase()}</b> with <b>${topping.name.toLowerCase()}</b>?`
    : result.late
      ? 'I was waiting quite a while!'
      : mood === 'happy'
        ? 'These are delightful!'
        : mood === 'oops'
          ? 'Oh! A little different today.'
          : 'Thanks for the treats!'
  return `<div class="customer ${mood}">${guestArt(guest, mood)}</div>
    <div class="speech"><strong>${guest.name}</strong>${dialogue}</div>`
}
export function receipt(order, r, last) {
  return `${counter(order, r)}
    <div class="receipt"><h2>${r.late ? 'Late delivery' : r.score >= 95 ? 'Baked to perfection!' : r.score >= 80 ? 'Lovely batch!' : 'Order served!'} </h2>
    <div class="score">${r.score}% ${coins('+' + r.tips)}</div>
    ${r.parts.map((p) => `<div class="part"><span>${p.label}</span><small>${p.points === p.max ? icon('check') : p.hint}</small><b>${p.points}/${p.max}</b></div>`).join('')}
    ${r.late ? `<div class="part penalty"><span>Late · no tip</span><b>−${r.penalty}</b></div>` : ''}</div>
    <div class="served">${r.items.map((item) => treat(order.recipe, item, r.bake)).join('')}</div>
    <div class="advance">${button('advance', (last ? 'Close bakery' : 'Back to work') + icon('arrow'))}</div>`
}
export function summary(save, results, warning) {
  const unlocked = recipes.find((r) => r.day === save.days + 1)
  const topping = toppings.find((t) => t.day === save.days + 1)
  const avg = Math.round(results.reduce((n, r) => n + r.score, 0) / results.length)
  return `<section class="paper summary">
    <h2>Day ${save.days} complete!</h2>
    <div class="stars">${repeat(3, (i) => `<span class="${avg >= [0, 70, 90][i] ? 'lit' : ''}">${icon('star')}</span>`)}</div>
    <div class="stats">
      <span>Today's score<strong>${avg}%</strong></span>
      ${modes[save.mode].patience === Infinity ? '' : `<span>On time<strong>${results.filter((r) => !r.late).length} / ${ordersPerDay}</strong></span>`}
      <span>Tips earned<strong>${coins('+' + results.reduce((n, r) => n + r.tips, 0))}</strong></span>
      <span>Wallet<strong>${coins(save.coins)}</strong></span>
    </div>
    ${
      unlocked
        ? `<div class="unlock">${preview(unlocked)}<div><strong>New for tomorrow!</strong>${unlocked.name}${topping ? ' &amp; ' + topping.name : ''}</div></div>`
        : `<p>Personal best · ${save.best}%</p>`
    }
    <p>${warning ? 'Progress kept in memory only.' : 'Progress saved in this browser.'}</p>
    ${button('shop', 'Upgrades', 'mint')}${button('begin', 'Start day ' + (save.days + 1) + icon('arrow'))}
    ${button('home', 'Main menu', 'plain')}
    </section>`
}
