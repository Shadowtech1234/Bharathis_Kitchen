import { toppingArt, treat } from '../ui/art.js'
import { clamp } from '../game/rules.js'
import { circleMotion } from './shared.js'

function plate(ctx) {
  const { stage, order, batch } = ctx
  stage.innerHTML = `<div class="plate count${order.quantity}">${batch.items
    .map(
      (item, i) =>
        `<button class="dessert" aria-label="${order.recipe.name} ${i + 1}">${treat(order.recipe, item, batch.color)}</button>`,
    )
    .join('')}</div>`
  return [...stage.querySelectorAll('.dessert')]
}
export function frost(ctx) {
  const { batch, order, stage, cue, beep, next } = ctx
  const cakes = plate(ctx)
  stage.classList.add('frost')
  const guide = () => {
    const ready = batch.items.every((item) => item.frost === 1)
    cue(
      ready ? 'Beautiful swirls!' : 'Circle each cupcake to pipe pink frosting. No click needed.',
      [['decorate', ready ? 'Add toppings' : 'Finish piping']],
    )
  }
  guide()
  cakes.forEach((el, i) => {
    const item = batch.items[i]
    circleMotion(el, (delta) => {
      if (item.frost === 1 || !delta) return
      const before = item.frost
      item.frost = clamp(item.frost + delta / 6)
      if (Math.floor(before * 3) !== Math.floor(item.frost * 3)) beep('pop')
      el.querySelectorAll('.icing path').forEach((path) => {
        path.style.strokeDasharray = item.frost + ' 1'
        path.style.opacity = 1
      })
      if (item.frost === 1) {
        el.classList.add('done')
        guide()
      }
    })
  })
  ctx.action = () => next('decorate')
}
export function decorate(ctx) {
  const { stage, batch, order, cue, beep, next } = ctx
  const desserts = plate(ctx)
  let selected
  stage.insertAdjacentHTML(
    'beforeend',
    `<div class="choices">${order.choices
      .map(
        (t) =>
          `<button class="choice" data-topping="${t.id}">${toppingArt(t.id)}<b>${t.name}</b></button>`,
      )
      .join('')}</div>`,
  )
  function hint() {
    const finished = batch.items.every((item) => item.topping)
    cue(
      finished
        ? 'Ready to serve? You can still swap toppings.'
        : selected
          ? 'Click each treat to add ' + selected.name.toLowerCase() + '.'
          : 'Choose a topping, then click each treat.',
      [['serve', 'Serve']],
    )
  }
  stage.querySelectorAll('.choice').forEach((btn, i) => {
    btn.onclick = () => {
      selected = order.choices[i]
      stage.querySelector('.selected')?.classList.remove('selected')
      btn.classList.add('selected')
      beep('tap')
      hint()
    }
  })
  desserts.forEach((el, i) => {
    el.onclick = (e) => {
      if (!selected) {
        stage
          .querySelector('.choices')
          .animate([{ translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 200)
        return
      }
      const item = batch.items[i]
      item.topping = selected.id
      const rect = el.getBoundingClientRect()
      item.x = ((e.clientX - rect.left) / rect.width - 0.5) * 30
      item.y = ((e.clientY - rect.top) / rect.height - 0.5) * 30
      item.angle = selected.id === 'berry' ? item.x * 1.5 : item.x * 7 + item.y * 3
      el.innerHTML = treat(order.recipe, item, batch.color)
      beep('pop')
      hint()
    }
  })
  ctx.action = () => next('result')
  hint()
}
