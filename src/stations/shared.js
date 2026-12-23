export function meter(target, width) {
  return `<div class="meter"><i></i>${target ? `<span style="left:${(target - width) * 100}%;width:${width * 200}%"></span><em></em>` : ''}</div>`
}
export function dial(stage, value) {
  const bar = stage.querySelector('.meter')
  bar.style.setProperty('--value', value * 100 + '%')
}

// Angles are measured in normalized local coordinates, even on a scaled stage.
export function circleMotion(el, onTurn, center = 0.5) {
  let last
  el.onpointerleave = () => {
    last = undefined
  }
  el.onpointermove = (e) => {
    const b = el.getBoundingClientRect()
    const x = ((e.clientX - b.left) / b.width) * 2 - 1
    const y = ((e.clientY - b.top) / b.height - center) * 3
    const angle = Math.atan2(y, x)
    const diff = angle - (last ?? angle)
    const arc = Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff)))
    last = Math.hypot(x, y) > 0.16 ? angle : undefined
    onTurn(last !== undefined && arc < 1.7 ? arc : 0, x, Math.min(1, Math.max(-1, y)))
  }
}
