// UI sound design — "creamy" keyboard character.
// Every sound is built from the same three ingredients as a well-tuned
// mechanical keyboard: a deep body with a fast pitch drop (the thock), a soft
// low-passed contact pop, and a short hollow case resonance. Highs are rolled
// off so nothing is clicky or bright, and nothing is melodic.
// Buffers are rendered once (mono, trimmed), replayed with slight pitch
// variation, and the audio device is suspended whenever the UI is quiet.

export type SoundName =
  | 'tap' | 'tapSoft' | 'toggle' | 'select' | 'focus' | 'place' | 'fill'
  | 'launch' | 'remove' | 'arm' | 'layout' | 'open' | 'close' | 'hover'
  | 'done' | 'bell'

const RATE = 44100

let ctx: AudioContext | null = null
let master: GainNode | null = null
const buffers = new Map<SoundName, AudioBuffer[]>()
let rendering: Promise<void> | null = null
let enabled = true
let volume = 0.7
let lastAt = 0
const lastBy = new Map<SoundName, number>()
let idleTimer: ReturnType<typeof setTimeout> | null = null

export function setSoundEnabled(on: boolean) {
  enabled = on
}

export function setSoundVolume(v: number) {
  volume = Math.max(0, Math.min(1, v))
  if (master) master.gain.value = volume * 0.9
}

function context(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' })
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 3400
    lp.Q.value = 0.5
    master = ctx.createGain()
    master.gain.value = volume * 0.9
    master.connect(lp)
    lp.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

/** release the audio device after a few quiet seconds */
function scheduleIdle() {
  if (idleTimer) clearTimeout(idleTimer)
  idleTimer = setTimeout(() => { ctx?.suspend().catch(() => {}) }, 4000)
}

// ------------------------------------------------------------------ synthesis

type Out = { ctx: OfflineAudioContext; dry: AudioNode; room: AudioNode }

function noise(c: BaseAudioContext, seconds: number): AudioBuffer {
  const b = c.createBuffer(1, Math.ceil(seconds * c.sampleRate), c.sampleRate)
  const d = b.getChannelData(0)
  // pinkish noise: smoother and rounder than white noise
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.99765 * b0 + w * 0.099046
    b1 = 0.963 * b1 + w * 0.2965164
    b2 = 0.57 * b2 + w * 1.0526913
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2
  }
  return b
}

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
}

interface ThockOpts {
  /** body pitch in Hz — lower is deeper */
  pitch?: number
  gain?: number
  /** body length in seconds */
  body?: number
  /** contact pop brightness (lowpass Hz) */
  pop?: number
  popGain?: number
  /** hollow case resonance */
  hollow?: number
  room?: number
}

/** one creamy keystroke */
function thock(o: Out, t: number, { pitch = 200, gain = 0.5, body = 0.06, pop = 1500, popGain = 0.35, hollow = 0.25, room = 0.06 }: ThockOpts = {}) {
  const { ctx: c } = o
  // deep body with a fast downward pitch drop
  const osc = c.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(pitch * 1.55, t)
  osc.frequency.exponentialRampToValueAtTime(pitch, t + 0.018)
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.88, t + body)
  const og = c.createGain()
  env(og, t, gain, 0.0025, body)
  osc.connect(og)
  og.connect(o.dry)
  osc.start(t)
  osc.stop(t + body + 0.03)

  // soft contact pop — low-passed noise, never clicky
  const src = c.createBufferSource()
  src.buffer = noise(c, 0.05)
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = pop
  lp.Q.value = 0.7
  const ng = c.createGain()
  env(ng, t, gain * popGain, 0.0015, 0.018)
  src.connect(lp).connect(ng).connect(o.dry)
  src.start(t)

  // hollow case resonance
  if (hollow > 0) {
    const r = c.createBufferSource()
    r.buffer = noise(c, 0.08)
    const bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = pitch * 2.6
    bp.Q.value = 5
    const rg = c.createGain()
    env(rg, t + 0.002, gain * hollow, 0.003, body * 0.8)
    r.connect(bp).connect(rg)
    rg.connect(o.dry)
    r.start(t)
  }

  if (room > 0) {
    const send = c.createGain()
    send.gain.value = room
    og.connect(send).connect(o.room)
  }
}

/** muted air swell, low-passed so it reads as "felt" rather than heard */
function swell(o: Out, t: number, from: number, to: number, { gain = 0.12, dur = 0.2 } = {}) {
  const { ctx: c } = o
  const src = c.createBufferSource()
  src.buffer = noise(c, dur + 0.05)
  const bp = c.createBiquadFilter()
  bp.type = 'lowpass'
  bp.Q.value = 0.9
  bp.frequency.setValueAtTime(from, t)
  bp.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.55)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(bp).connect(g).connect(o.dry)
  src.start(t)
}

/** warm, rounded "bloop" for notifications — a sine glide, no bell partials */
function bloop(o: Out, t: number, from: number, to: number, { gain = 0.22, dur = 0.16 } = {}) {
  const { ctx: c } = o
  const osc = c.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + dur * 0.45)
  const g = c.createGain()
  env(g, t, gain, 0.008, dur)
  osc.connect(g)
  g.connect(o.dry)
  const send = c.createGain()
  send.gain.value = 0.18
  g.connect(send).connect(o.room)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

function roomImpulse(c: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.ceil(seconds * c.sampleRate)
  const b = c.createBuffer(1, len, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4)
  return b
}

// press + slightly higher, quieter release — a real switch has both
const pressRelease = (o: Out, t: number, pitch: number, gain: number) => {
  thock(o, t, { pitch, gain, body: 0.055 })
  thock(o, t + 0.06, { pitch: pitch * 1.25, gain: gain * 0.42, body: 0.035, hollow: 0.15, room: 0.03 })
}

const RECIPES: Record<SoundName, { len: number; variants?: number; build: (o: Out) => void }> = {
  tap: { len: 0.1, variants: 3, build: (o) => thock(o, 0.003, { pitch: 205, gain: 0.5 }) },
  tapSoft: { len: 0.1, variants: 2, build: (o) => thock(o, 0.003, { pitch: 175, gain: 0.42, pop: 1100 }) },
  toggle: { len: 0.14, variants: 2, build: (o) => pressRelease(o, 0.003, 225, 0.48) },
  select: { len: 0.14, variants: 2, build: (o) => pressRelease(o, 0.003, 190, 0.5) },
  focus: { len: 0.08, variants: 2, build: (o) => thock(o, 0.003, { pitch: 240, gain: 0.26, body: 0.04, popGain: 0.25 }) },
  place: { len: 0.14, variants: 3, build: (o) => thock(o, 0.003, { pitch: 132, gain: 0.66, body: 0.09, pop: 1250, popGain: 0.42, hollow: 0.32, room: 0.1 }) },
  fill: {
    len: 0.3,
    build: (o) => [0, 0.055, 0.105, 0.15].forEach((dt, i) =>
      thock(o, 0.003 + dt, { pitch: 140 + i * 9, gain: 0.5 - i * 0.04, body: 0.07 }))
  },
  launch: {
    len: 0.45,
    build: (o) => {
      swell(o, 0.0, 260, 1100, { gain: 0.07, dur: 0.22 })
      thock(o, 0.16, { pitch: 104, gain: 0.72, body: 0.13, pop: 1100, popGain: 0.45, hollow: 0.38, room: 0.16 })
      thock(o, 0.235, { pitch: 150, gain: 0.22, body: 0.05, hollow: 0.1, room: 0.05 })
    }
  },
  remove: {
    len: 0.18,
    build: (o) => {
      thock(o, 0.003, { pitch: 165, gain: 0.5, body: 0.05 })
      thock(o, 0.07, { pitch: 118, gain: 0.48, body: 0.08, pop: 900, hollow: 0.2 })
    }
  },
  arm: { len: 0.16, build: (o) => { thock(o, 0.003, { pitch: 150, gain: 0.42, body: 0.04 }); thock(o, 0.08, { pitch: 150, gain: 0.36, body: 0.04 }) } },
  layout: { len: 0.24, build: (o) => { swell(o, 0.0, 300, 1000, { gain: 0.06, dur: 0.14 }); thock(o, 0.11, { pitch: 170, gain: 0.52, body: 0.07 }) } },
  open: { len: 0.24, build: (o) => { swell(o, 0.0, 240, 1000, { gain: 0.08, dur: 0.18 }); thock(o, 0.12, { pitch: 220, gain: 0.3, body: 0.045, popGain: 0.2 }) } },
  close: { len: 0.2, build: (o) => { swell(o, 0.0, 1000, 240, { gain: 0.06, dur: 0.13 }); thock(o, 0.08, { pitch: 165, gain: 0.36, body: 0.05 }) } },
  hover: { len: 0.05, variants: 2, build: (o) => thock(o, 0.002, { pitch: 260, gain: 0.08, body: 0.025, popGain: 0.15, hollow: 0, room: 0 }) },
  done: { len: 0.42, build: (o) => { bloop(o, 0.003, 300, 392, { gain: 0.22, dur: 0.16 }); bloop(o, 0.14, 392, 523, { gain: 0.18, dur: 0.22 }) } },
  bell: { len: 0.4, build: (o) => { thock(o, 0.003, { pitch: 150, gain: 0.45, body: 0.06 }); thock(o, 0.12, { pitch: 150, gain: 0.4, body: 0.06 }); bloop(o, 0.22, 330, 440, { gain: 0.14, dur: 0.15 }) } }
}

async function renderOne(r: { len: number; build: (o: Out) => void }): Promise<AudioBuffer> {
  const tail = 0.12
  const c = new OfflineAudioContext(1, Math.ceil((r.len + tail) * RATE), RATE)
  const dry = c.createGain()
  dry.connect(c.destination)
  const verb = c.createConvolver()
  verb.buffer = roomImpulse(c, tail)
  const room = c.createGain()
  room.connect(verb).connect(c.destination)
  r.build({ ctx: c, dry, room })
  return c.startRendering()
}

async function renderAll() {
  for (const name of Object.keys(RECIPES) as SoundName[]) {
    const r = RECIPES[name]
    const list: AudioBuffer[] = []
    for (let i = 0; i < (r.variants ?? 1); i++) list.push(await renderOne(r))
    buffers.set(name, list)
  }
}

export function preloadSounds(): Promise<void> {
  if (!rendering) rendering = renderAll().catch(() => {})
  return rendering
}

// ------------------------------------------------------------------ playback

export function playSound(name: SoundName, { gain = 1 } = {}) {
  if (!enabled || volume <= 0) return
  const now = performance.now()
  lastAt = now
  if (now - (lastBy.get(name) ?? 0) < 28) return
  lastBy.set(name, now)
  const list = buffers.get(name)
  if (!list?.length) { preloadSounds(); return }
  try {
    const c = context()
    const src = c.createBufferSource()
    src.buffer = list[Math.floor(Math.random() * list.length)]
    src.playbackRate.value = name === 'done' || name === 'bell' ? 1 : 1 + (Math.random() - 0.5) * 0.06
    const g = c.createGain()
    g.gain.value = gain
    src.connect(g).connect(master!)
    src.start()
    scheduleIdle()
  } catch {}
}

/** Every button gets a sound: semantic sounds come from handlers or data-sound,
 *  anything else falls back to a soft tap. Listens in the capture phase (so
 *  stopPropagation can't hide a click) but decides after the handlers have run,
 *  so a sound a handler already played is never doubled. */
export function installClickSounds() {
  preloadSounds()
  window.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('button, [role="button"], [data-sound]')
    if (!el || (el as HTMLButtonElement).disabled) return
    const name = el.dataset.sound
    if (name === 'none') return
    const clickedAt = performance.now()
    setTimeout(() => {
      if (lastAt >= clickedAt) return
      playSound((name as SoundName) || 'tap')
    }, 0)
  }, true)
}

// ------------------------------------------------------------------ legacy names

export const playClick = () => playSound('tap')
export const playHover = () => playSound('hover')
export const playSwitch = () => playSound('select')
export const playCreate = () => playSound('launch')
export const playDelete = () => playSound('remove')
export const playLayoutChange = () => playSound('layout')
export const playWindowClose = () => playSound('close')
export const playLandingClick = () => playSound('tapSoft')
export const playLandingHover = () => playSound('hover')
export const playLandingSwitch = () => playSound('select')
export const playLandingCreate = () => playSound('launch')
export const playLandingDelete = () => playSound('remove')
