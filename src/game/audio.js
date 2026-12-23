// Original bell melody and tiny feedback sounds made with the Web Audio API.
let audio,
  musicTimer,
  step = 0
const tune = [
  76, 79, 83, 0, 81, 79, 76, 0, 74, 76, 79, 0, 74, 0, 71, 0, 72, 76, 79, 83, 81, 79, 76, 0, 74, 71,
  69, 74, 67, 0, 0, 0,
]

function note(pitch, delay, length, level) {
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  const t = audio.currentTime + delay
  osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(level, t + 0.016)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + length)
}

export function enableAudio() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}

export function music(save, paused) {
  clearInterval(musicTimer)
  if (!audio || paused || !save.sound || !save.music) return
  musicTimer = setInterval(() => {
    if (tune[step]) note(tune[step], 0, 0.88, 0.035)
    if (step % 4 === 0) note([48, 52, 55, 50, 48, 53, 50, 55][step / 4], 0, 1.45, 0.045)
    step = (step + 1) % tune.length
  }, 355)
}
export function sound(name, enabled) {
  if (!audio || !enabled) return
  const tones = {
    tap: [72],
    pop: [74, 81],
    ding: [88, 91],
    win: [72, 76, 79, 84],
    arrive: [79, 83, 86],
    warn: [71, 66],
  }
  tones[name].forEach((p, i) =>
    note(p, i * (name === 'pop' ? 0.04 : 0.1), name === 'tap' ? 0.14 : 0.56, 0.085),
  )
}
