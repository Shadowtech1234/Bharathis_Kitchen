// All the art below is drawn in local SVG coordinates so it scales with the scene.
export const svg = (body, box = '0 0 100 100') =>
  `<svg aria-hidden="true" viewBox="${box}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
export const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const paths = {
  play: 'M25 14Q25 5 35 10L90 44Q98 50 90 56L35 90Q25 95 25 86Z',
  pause: 'M20 15h20v70H20z M60 15h20v70H60z',
  sound: 'M10 37H27L52 15V85L27 63H10Z M66 34Q81 50 66 66M78 20Q106 50 78 80',
  mute: 'M10 37H27L52 15V85L27 63H10Z M68 39L90 61M90 39L68 61',
  close: 'M24 24L76 76 M24 76L76 24',
  heart: 'M50 88Q-9 43 13 21Q30 5 50 26Q70 5 87 21Q109 43 50 88',
  star: 'M50 6L64 34L95 39L73 61L78 92L50 77L22 92L27 61L5 39L36 34Z',
  check: 'M13 50L40 78L87 23',
  arrow: 'M14 50H84M56 20L86 50L56 80',
  book: 'M50 25Q34 11 7 17V78Q33 71 50 85Q67 71 93 78V17Q66 11 50 25V85',
  back: 'M35 15L9 41L35 63V47H62Q84 47 83 83Q104 29 61 29H35Z',
  coin: 'M50 5a45 45 0 1 0 .01 0Z',
}
export function icon(id) {
  const line = ['check', 'close', 'arrow', 'book'].includes(id)
  let body = `<path d="${paths[id]}" fill="${line ? 'none' : id === 'coin' ? '#ffc137' : 'currentColor'}" stroke="${id === 'coin' ? '#a24d29' : 'currentColor'}" stroke-width="${line ? 11 : 7}"/>`
  if (id === 'coin')
    body +=
      '<circle cx="50" cy="50" r="34" stroke="#ffe596" fill="none" stroke-width="6"/><path d="' +
      paths.star +
      '" transform="translate(22 20) scale(.56)" fill="#fff4b4" stroke="#d78524" stroke-width="6"/>'
  if (id === 'settings')
    body = `<g fill="currentColor">${repeat(8, (i) => `<rect x="40" y="4" width="20" height="32" rx="5" transform="rotate(${i * 45} 50 50)"/>`)}<circle cx="50" cy="50" r="35"/><circle cx="50" cy="50" r="15" fill="#fff3cf"/></g>`
  return svg(body)
}

export function toppingArt(id) {
  if (id === 'berry')
    return svg(
      `<g stroke="#96282f" stroke-width="4"><path fill="#ff4858" d="M13 40C11 11 84 8 87 37S59 91 49 91S13 65 13 40"/><path fill="#77bd47" stroke="#39702e" d="M43 23Q26 7 19 19L32 26L17 37L43 32L53 46L62 30L80 31L67 22L73 12L54 19L48 6Z"/></g><path fill="none" stroke="#ffd6ac" stroke-width="5" d="M29 46l1 3M41 62l1 3M56 54l-1 3M70 43l-1 3M53 74v1"/>`,
    )
  return svg(
    repeat(id === 'sprinkles' ? 22 : 7, (i) => {
      const angle = i * 2.4,
        radius = (id === 'sprinkles' ? 8 : 14) * Math.sqrt(i)
      const item =
        id === 'chips'
          ? '<path fill="#613123" stroke="#492021" stroke-width="2" d="M-10 1Q-9-3 0-12Q17 4 6 8Q-9 13-10 1"/><path stroke="#ac7354" stroke-width="3" d="M-5 0L-2-4"/>'
          : id === 'stars'
            ? `<path d="${paths.star}" transform="scale(.25) translate(-50 -50)" fill="#ffdf4f" stroke="#dc7e20" stroke-width="7"/>`
            : `<rect width="5" height="13" rx="2.5" fill="${['#36bdb7', '#fa457a', '#ffee71', '#9351cd', '#fff9ed'][i % 5]}" />`
      return `<g transform="translate(${50 + radius * Math.cos(angle)} ${50 + radius * Math.sin(angle)}) rotate(${Math.sin(i * 8) * 90})">${item}</g>`
    }),
  )
}

// Trace one continuous spiral. The stacked strokes give it a ridge and a glossy edge.
const spiral =
  'M50 83 C5 82 3 14 48 14 C97 10 99 74 56 70 C25 70 18 34 48 31 C78 27 75 56 55 54 Q44 53 49 44'
function icing(frost) {
  const colors = ['#af3852', '#ea557e', '#ff97b1', '#ffc4cd', '#fff0db']
  return `<g class="icing">${colors
    .map(
      (color, i) => `
    <path fill="none" d="${spiral}" transform="translate(0 ${[2, 1, 0, -3, -5][i]})"
      stroke="${color}" stroke-width="${[21, 19, 16, 8, 2][i]}" pathLength="1"
      stroke-dasharray="${frost} 1" opacity="${frost ? 1 : 0}"/>`,
    )
    .join('')}</g>`
}

export function doughColor(bake) {
  const golden = Math.min(1, bake / 0.65)
  const tone = (a, b) => Math.round(a + (b - a) * golden)
  return `rgb(${tone(254, 245)},${tone(237, 168)},${tone(183, 67)})`
}
export function treat(recipe, item = {}, bake = 0.7) {
  const base = doughColor(bake)
  const tart = recipe.roll,
    cake = recipe.frost
  const frost = item.frost || 0
  return `<span class="treat" style="--burn:${1 - Math.max(0, bake - 0.8) * 3.5}">${svg(`
  <g class="baked">
  <circle cx="50" cy="53" r="44" fill="#b46133" stroke="#7e3825" stroke-width="3"/>
  <circle class="crust" cx="50" cy="48" r="44" fill="${base}" stroke="#9c4828" stroke-width="2"/>
  <circle cx="50" cy="46" r="39" fill="#fff4ba" opacity=".26"/>
  <path d="M15 39Q20 17 44 13" stroke="#fff4bc" fill="none" stroke-width="4"/>
  ${repeat(28, (i) => `<circle cx="${50 + Math.cos(i * 2.4) * Math.sqrt(i) * 7.5}" cy="${48 + Math.sin(i * 2.4) * Math.sqrt(i) * 7.5}" r="${0.7 + (i % 3) * 0.55}" fill="#9d481e" opacity=".34"/>`)}
  ${tart ? `<circle cx="50" cy="48" r="33" fill="#cc2748" stroke="#963427" stroke-width="3"/><ellipse cx="48" cy="45" rx="27" ry="24" fill="#f64860"/><path d="M28 39Q32 29 41 28" stroke="pink" stroke-width="4" fill="none"/>${repeat(22, (i) => `<path transform="rotate(${(i * 360) / 22} 50 48)" stroke="#c57839" stroke-width="2" d="M50 5v5"/>`)}` : ''}
  </g>
  ${
    cake
      ? `<circle cx="50" cy="50" r="46" fill="none" stroke="#ab365e" stroke-width="6"/>
  ${repeat(32, (i) => `<path transform="rotate(${i * 11.25} 50 50)" d="M48 3L49 7H52L53 3Z" fill="#ffa6bf" stroke="#ff8c9c" stroke-width="2"/>`)}
  ${icing(frost)}`
      : ''
  }`)}
  ${item.topping ? `<span class="garnish ${item.topping}" style="translate:${item.x || 0}% ${item.y || 0}%;rotate:${item.angle || 0}deg">${toppingArt(item.topping)}</span>` : ''}</span>`
}

export function guestArt(g, mood = 'welcome') {
  const { animal, fur, light, scarf } = g
  const happy = mood === 'happy'
  const ear =
    animal === 'cat'
      ? 'M56 148Q32 38 51 33Q77 25 145 95Z'
      : animal === 'bear'
        ? 'M115 103A46 46 0 1 0 51 143Z'
        : 'M82 155C-39 -22 77 -57 133 129Z'
  const pair = (fn) =>
    [1, -1]
      .map((x) => `<g transform="translate(${x === 1 ? 0 : 360} 0) scale(${x} 1)">${fn(x)}</g>`)
      .join('')
  return svg(
    `<defs>
    <radialGradient id="fur" cx=".42" cy=".3" r=".72"><stop stop-color="${light}"/><stop offset=".85" stop-color="${fur}"/><stop offset="1" stop-color="${fur}"/></radialGradient>
    </defs>
    <g stroke="#5a3025" stroke-width="6" fill="url(#fur)">
    <path d="M72 369Q84 227 180 229T288 369Z" />
    <path d="M130 286L124 378L174 384L182 301" fill="${scarf}"/>
    <path d="M135 343L164 347M134 356L163 360" stroke="#fff2ce" stroke-width="9"/>
    <path fill="${scarf}" d="M64 248Q180 271 297 245Q336 306 182 317T64 248"/>
    <path fill="none" stroke="#fff4cd" stroke-width="10" d="M95 277L91 294M126 284L124 301M250 289L253 301M276 278L280 291"/>
    <g class="head">
    ${pair(() => `<path d="${ear}"/><path fill="#ffafa1" stroke-width="3" d="${ear}" transform="translate(32 40) scale(.62)"/>`)}
    <path d="M37 177C43 18 320 21 324 177C352 251 277 283 180 283S7 246 37 177"/>
    <path fill="#fff4dd" stroke="none" d="M50 219Q109 220 142 201Q179 179 218 201Q254 221 310 219C283 297 72 297 50 219"/>
    ${animal === 'cat' ? `<path fill="#783a27" stroke="none" opacity=".4" d="M146 69Q157 135 168 65L186 65Q205 150 215 70M37 182L77 193L35 199M324 182L283 193L325 199"/>` : ''}
    ${pair(
      () => `<ellipse cx="86" cy="211" rx="22" ry="11" stroke="none" fill="#fa807a" opacity=".7"/>
    ${
      happy
        ? '<path d="M94 183Q111 150 127 183" fill="none" stroke-width="10"/>'
        : '<g class="blink"><ellipse cx="112" cy="177" rx="14" ry="19" fill="#392023"/><circle cx="107" cy="168" r="6" fill="#fff" stroke="none"/></g>'
    }
    ${animal === 'cat' ? '<path d="M56 214L10 203M59 227L18 235" stroke-width="4"/>' : ''}`,
    )}
    <path d="M167 197Q180 189 193 197Q180 216 167 197" fill="#7d3d3a"/>
    ${
      mood === 'oops'
        ? '<ellipse cx="180" cy="229" rx="9" ry="11" fill="#ef8f87"/>'
        : '<path d="M152 215Q169 230 180 211Q193 229 208 215" fill="none"/><path d="M165 224Q180 261 195 224L180 216Z" fill="#fc7981" stroke-width="4"/>'
    }
    <g transform="rotate(14 235 78)">
    <path d="M150 92Q143 12 226 15Q298 17 308 115Z" fill="${scarf}"/>
    <circle cx="217" cy="16" r="19" fill="#fff4dd" />
    <path d="M145 70Q219 42 310 81Q320 87 312 116Q234 80 149 103Q134 96 145 70" fill="#fff4dd"/>
    <path d="M203 37Q213 44 219 49L237 33" fill="none" stroke="#fff4dd"/>
    </g></g>
    ${pair(() => '<ellipse cx="93" cy="365" rx="39" ry="25"/><path d="M81 370v13M102 370v13" stroke-width="4"/>')}
    </g>`,
    '0 -10 360 400',
  )
}
