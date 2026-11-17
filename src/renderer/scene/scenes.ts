// Scenes are painted at "cell" resolution (one canvas pixel per final
// pixel-block or dot) and then shaded by the engine. Mono scenes encode
// light in the red channel and the accent amount in the green channel, so
// the engine can map them onto each scene's palette with an ordered
// dither. Photo scenes keep their real colours.

import type { SceneEvent } from './events'
import { TAU, lum, mulberry32 } from './paint'
import { MORE_SCENES } from './scenes-more'
import { EXTRA_SCENES } from './scenes-extra'
import { FAR_SCENES } from './scenes-far'

export interface SceneInstance {
  draw(c: CanvasRenderingContext2D, W: number, H: number, t: number, dt: number): void
  event?(e: SceneEvent): void
}

export interface SceneDef {
  id: string
  label: string
  blurb: string
  /** five colours from darkest to brightest */
  ramp: [string, string, string, string, string]
  accent: string
  mode: 'mono' | 'photo'
  /** UI theme that suits the scene, applied when it is picked */
  theme?: string
  create(opts: { image?: HTMLImageElement | null }): SceneInstance
}


/* =============================== Abyss =============================== */

function drawManta(c: CanvasRenderingContext2D, x: number, y: number, S: number, heading: number, phase: number, light: number, glow: number) {
  // seen from above: broad curved wings, swept-back pointed tips; the
  // wingbeat foreshortens the span and sweeps the tips
  const span = 0.8 + 0.2 * Math.cos(phase)
  const tipX = -0.2 - 0.1 * Math.sin(phase)
  const side = (k: 1 | -1) => {
    c.bezierCurveTo(0.47, 0.44 * span * k, 0.22, 0.86 * span * k, tipX, span * k)
    c.bezierCurveTo(-0.22, 0.74 * span * k, -0.18, 0.34 * k, -0.36, 0.15 * k)
  }
  c.save()
  c.translate(x, y)
  c.rotate(heading)
  c.scale(S, S)

  c.beginPath()
  c.moveTo(0.46, 0)
  c.quadraticCurveTo(0.58, -0.03, 0.62, -0.12)
  c.lineTo(0.49, -0.16)
  side(-1)
  c.lineTo(-0.44, -0.05)
  c.lineTo(-0.44, 0.05)
  c.lineTo(-0.36, 0.15)
  // the second wing, drawn tip-inward
  c.bezierCurveTo(-0.18, 0.34, -0.22, 0.74 * span, tipX, span)
  c.bezierCurveTo(0.22, 0.86 * span, 0.47, 0.44 * span, 0.49, 0.16)
  c.lineTo(0.62, 0.12)
  c.quadraticCurveTo(0.58, 0.03, 0.46, 0)
  c.closePath()

  const g = c.createRadialGradient(0.18, 0, 0.04, 0, 0, 1)
  g.addColorStop(0, lum(0.74 * light, 0.07 * glow))
  g.addColorStop(0.45, lum(0.52 * light, 0.04 * glow))
  g.addColorStop(1, lum(0.22 * light, 0.02 * glow))
  c.fillStyle = g
  c.fill()

  // the darker spine the light from above doesn't reach
  c.save()
  c.clip()
  const spine = c.createLinearGradient(0, -0.22, 0, 0.22)
  spine.addColorStop(0, lum(0.18 * light, 0, 0))
  spine.addColorStop(0.5, lum(0.18 * light, 0, 0.5))
  spine.addColorStop(1, lum(0.18 * light, 0, 0))
  c.fillStyle = spine
  c.fillRect(-0.45, -0.22, 0.95, 0.44)
  c.restore()

  c.strokeStyle = lum(0.42 * light)
  c.lineWidth = Math.max(0.018, 0.9 / S)
  c.beginPath()
  c.moveTo(-0.44, 0)
  c.quadraticCurveTo(-0.9, 0.06 * Math.sin(phase * 0.7), -1.5, 0.03 * Math.sin(phase + 1))
  c.stroke()
  c.restore()
}

/** position of a manta on its slow crossing; null while it is off screen */
function mantaPath(t: number, cycle: number, cross: number, seed: number) {
  const k = Math.floor(t / cycle)
  const u = (t - k * cycle) / cross
  if (u > 1) return null
  const dir = (k + seed) % 2 === 0 ? 1 : -1
  const at = (v: number) => {
    const x = dir > 0 ? -0.3 + 1.6 * v : 1.3 - 1.6 * v
    const y = 0.56 + 0.16 * Math.sin(k * 2.39 + seed) + 0.06 * Math.sin(v * TAU + k)
    return [x, y] as const
  }
  const [x, y] = at(u)
  const [x2, y2] = at(u + 0.002)
  return { x, y, dx: x2 - x, dy: y2 - y }
}

const abyss: SceneDef = {
  id: 'abyss',
  label: 'Abyss',
  blurb: 'A manta drifts through the deep',
  ramp: ['#04060b', '#0a1523', '#13304a', '#2c6b86', '#a3dde6'],
  accent: '#79f2da',
  mode: 'mono',
  theme: 'glacier',
  create() {
    const rnd = mulberry32(11)
    const snow = Array.from({ length: 160 }, () => ({ x: rnd(), y: rnd(), s: 0.25 + rnd() * 0.75, p: rnd() * TAU }))
    const bubbles: { x: number; y: number; v: number; p: number }[] = []
    let bell = 0
    const t0 = 16

    return {
      draw(c, W, H, tt, dt) {
        const t = tt + t0
        bell = Math.max(0, bell - dt / 3)

        c.globalCompositeOperation = 'source-over'
        const water = c.createLinearGradient(0, 0, 0, H)
        water.addColorStop(0, lum(0.3))
        water.addColorStop(0.4, lum(0.12))
        water.addColorStop(1, lum(0.015))
        c.fillStyle = water
        c.fillRect(0, 0, W, H)

        // light shafts from the surface, swaying slowly
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 5; i++) {
          const x0 = W * (0.08 + i * 0.2) + Math.sin(t * 0.06 + i * 1.7) * W * 0.04
          const w = W * (0.03 + 0.018 * (1 + Math.sin(i * 2.1 + t * 0.05)))
          const slant = W * 0.16
          const sg = c.createLinearGradient(0, 0, 0, H * 0.92)
          sg.addColorStop(0, lum(0.11 + 0.05 * Math.sin(t * 0.27 + i), 0.3 * bell))
          sg.addColorStop(1, lum(0))
          c.fillStyle = sg
          c.beginPath()
          c.moveTo(x0, 0)
          c.lineTo(x0 + w, 0)
          c.lineTo(x0 + w * 2.6 + slant, H * 0.92)
          c.lineTo(x0 + slant, H * 0.92)
          c.closePath()
          c.fill()
        }

        // a distant manta first, then the near one
        c.globalCompositeOperation = 'source-over'
        const far = mantaPath(t, 97, 74, 1)
        if (far) drawManta(c, far.x * W, far.y * H * 0.8, H * 0.1, Math.atan2(far.dy * H, far.dx * W), t * 1.3, 0.45, 0)
        const near = mantaPath(t, 78, 56, 0)
        if (near) drawManta(c, near.x * W, near.y * H, H * 0.19, Math.atan2(near.dy * H, near.dx * W), t * 1.05, 1, 1)

        // marine snow
        c.globalCompositeOperation = 'lighter'
        for (const p of snow) {
          p.y += dt * 0.007 * p.s
          p.x += Math.sin(t * 0.4 + p.p) * dt * 0.0012
          if (p.y > 1) { p.y -= 1; p.x = rnd() }
          if (p.x < 0) p.x += 1
          if (p.x > 1) p.x -= 1
          c.fillStyle = lum(0.18 + 0.32 * p.s)
          c.fillRect(Math.floor(p.x * W), Math.floor(p.y * H), 1, 1)
        }

        // bubbles from a finished agent
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i]
          b.y -= dt * b.v
          const bx = b.x + Math.sin(t * 2.2 + b.p) * 0.006
          if (b.y < 0.12) { bubbles.splice(i, 1); continue }
          const fade = Math.min(1, (b.y - 0.12) * 4)
          c.fillStyle = lum(0.4 * fade, 0.95 * fade)
          c.fillRect(Math.floor(bx * W), Math.floor(b.y * H), 1, 1)
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') { bell = 1; return }
        const x0 = 0.15 + rnd() * 0.7
        for (let i = 0; i < 16; i++) {
          bubbles.push({ x: x0 + (rnd() - 0.5) * 0.05, y: 1.02 + rnd() * 0.25, v: 0.05 + rnd() * 0.05, p: rnd() * TAU })
        }
      }
    }
  }
}

/* ============================== Nocturne ============================= */

const farRidge = (x: number) => 0.665 + 0.045 * Math.sin(x * 6.1 + 0.7) + 0.022 * Math.sin(x * 15.3 + 2.1) + 0.008 * Math.sin(x * 41)
const nearRidge = (x: number) => 0.8 + 0.05 * Math.sin(x * 3.7 + 2.4) + 0.02 * Math.sin(x * 11.9 + 0.3)

const nocturne: SceneDef = {
  id: 'nocturne',
  label: 'Nocturne',
  blurb: 'Moonlight, cloud and fireflies',
  ramp: ['#060509', '#15122a', '#2d2847', '#615a80', '#e6dff0'],
  accent: '#f2d07a',
  mode: 'mono',
  theme: 'amethyst',
  create() {
    const rnd = mulberry32(7)
    const stars = Array.from({ length: 130 }, () => ({ x: rnd(), y: rnd() * 0.6, b: 0.2 + rnd() * 0.6, s: 0.4 + rnd() * 2.2, p: rnd() * TAU }))
    const clouds = Array.from({ length: 6 }, () => {
      const w = 0.16 + rnd() * 0.22
      return {
        x: rnd(),
        y: 0.08 + rnd() * 0.34,
        w,
        v: 0.0025 + rnd() * 0.004,
        puffs: Array.from({ length: 5 }, (_, i) => ({ dx: (i / 4 - 0.5) * w, dy: (rnd() - 0.5) * 0.02, r: 0.25 + rnd() * 0.35 }))
      }
    })
    const trees = Array.from({ length: 170 }, (_, i) => ({ x: i / 170 + rnd() * 0.004, h: rnd(), on: rnd() > 0.3 }))
    const flies = Array.from({ length: 30 }, () => ({ x: rnd(), y: 0.8 + rnd() * 0.18, p: rnd() * TAU, s: 0.6 + rnd() * 1.2 }))
    const shooting: { x: number; y: number; age: number }[] = []
    let swarm = 0

    return {
      draw(c, W, H, t, dt) {
        swarm = Math.max(0, swarm - dt / 3.5)

        c.globalCompositeOperation = 'source-over'
        const sky = c.createLinearGradient(0, 0, 0, H * 0.72)
        sky.addColorStop(0, lum(0.05))
        sky.addColorStop(1, lum(0.27))
        c.fillStyle = sky
        c.fillRect(0, 0, W, H)

        c.globalCompositeOperation = 'lighter'
        for (const s of stars) {
          const tw = 0.55 + 0.45 * Math.sin(t * s.s + s.p)
          c.fillStyle = lum(s.b * tw)
          c.fillRect(Math.floor(s.x * W), Math.floor(s.y * H), 1, 1)
        }

        // moon, its halo, and the dark limb
        const mx = W * 0.8
        const my = H * 0.22
        const mr = Math.max(3, H * 0.075)
        const halo = c.createRadialGradient(mx, my, mr, mx, my, mr * 4.8)
        halo.addColorStop(0, lum(0.24))
        halo.addColorStop(1, lum(0))
        c.fillStyle = halo
        c.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10)
        c.globalCompositeOperation = 'source-over'
        c.save()
        c.beginPath()
        c.arc(mx, my, mr, 0, TAU)
        c.clip()
        c.fillStyle = lum(0.94)
        c.fillRect(mx - mr, my - mr, mr * 2, mr * 2)
        c.fillStyle = lum(0.74)
        for (const [ox, oy, r] of [[-0.3, -0.2, 0.22], [0.15, 0.3, 0.16], [-0.05, 0.05, 0.1]]) {
          c.beginPath()
          c.arc(mx + ox * mr, my + oy * mr, r * mr, 0, TAU)
          c.fill()
        }
        c.fillStyle = lum(0.2, 0, 0.88)
        c.beginPath()
        c.arc(mx + mr * 0.62, my - mr * 0.12, mr * 1.02, 0, TAU)
        c.fill()
        c.restore()

        // clouds, lit when they pass the moon
        for (const cl of clouds) {
          cl.x += cl.v * dt
          if (cl.x - cl.w > 1.1) cl.x = -cl.w - 0.1
          const near = Math.max(0, 1 - Math.hypot(cl.x - 0.8, (cl.y - 0.22) * 1.6) / 0.35)
          c.fillStyle = lum(0.17 + 0.24 * near, 0, 0.9)
          for (const p of cl.puffs) {
            c.beginPath()
            c.ellipse((cl.x + p.dx) * W, (cl.y + p.dy) * H, p.r * cl.w * W * 0.55, p.r * cl.w * H * 0.42, 0, 0, TAU)
            c.fill()
          }
        }

        // shooting stars (an agent finished)
        c.globalCompositeOperation = 'lighter'
        c.lineCap = 'round'
        for (let i = shooting.length - 1; i >= 0; i--) {
          const s = shooting[i]
          s.age += dt
          if (s.age > 1.4) { shooting.splice(i, 1); continue }
          const hx = (s.x + s.age * 0.45) * W
          const hy = (s.y + s.age * 0.16) * H
          const tail = 0.14 * W
          const fade = 1 - s.age / 1.4
          const g = c.createLinearGradient(hx, hy, hx - tail, hy - tail * 0.36)
          g.addColorStop(0, lum(0.95 * fade, 0.3 * fade))
          g.addColorStop(1, lum(0))
          c.strokeStyle = g
          c.lineWidth = 1
          c.beginPath()
          c.moveTo(hx, hy)
          c.lineTo(hx - tail, hy - tail * 0.36)
          c.stroke()
        }

        // far hills, the mist between, the tree line
        c.globalCompositeOperation = 'source-over'
        c.fillStyle = lum(0.14)
        c.beginPath()
        c.moveTo(0, H)
        for (let x = 0; x <= W; x += 1) c.lineTo(x, farRidge(x / W) * H)
        c.lineTo(W, H)
        c.closePath()
        c.fill()

        c.globalCompositeOperation = 'lighter'
        const mist = c.createLinearGradient(0, H * 0.68, 0, H * 0.86)
        mist.addColorStop(0, lum(0))
        mist.addColorStop(0.6, lum(0.11))
        mist.addColorStop(1, lum(0))
        c.fillStyle = mist
        c.fillRect(0, H * 0.68, W, H * 0.2)

        c.globalCompositeOperation = 'source-over'
        c.fillStyle = lum(0.028)
        c.beginPath()
        c.moveTo(0, H)
        for (let x = 0; x <= W; x += 1) c.lineTo(x, nearRidge(x / W) * H)
        c.lineTo(W, H)
        c.closePath()
        c.fill()
        for (const tr of trees) {
          if (!tr.on) continue
          const base = nearRidge(tr.x) * H + 1
          const h = (0.018 + 0.05 * tr.h) * H
          const w = Math.max(1.5, h * 0.36)
          c.beginPath()
          c.moveTo(tr.x * W - w / 2, base)
          c.lineTo(tr.x * W, base - h)
          c.lineTo(tr.x * W + w / 2, base)
          c.closePath()
          c.fill()
        }

        // fireflies over the dark field
        c.globalCompositeOperation = 'lighter'
        for (const f of flies) {
          const blink = swarm > 0 ? Math.max(swarm, Math.pow(Math.max(0, Math.sin(t * f.s + f.p)), 3)) : Math.pow(Math.max(0, Math.sin(t * f.s + f.p)), 3)
          if (blink < 0.04) continue
          const x = f.x + 0.02 * Math.sin(t * 0.21 + f.p)
          const y = f.y + 0.012 * Math.sin(t * 0.33 + f.p * 1.3)
          c.fillStyle = lum(0.5 * blink, blink)
          c.fillRect(Math.floor(x * W), Math.floor(y * H), 1, 1)
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') { swarm = 1; return }
        shooting.push({ x: 0.08 + rnd() * 0.45, y: 0.04 + rnd() * 0.2, age: 0 })
      }
    }
  }
}

/* =============================== Rain =============================== */

const rainCity: SceneDef = {
  id: 'rain',
  label: 'Nightfall',
  blurb: 'Rain over a sleeping city',
  ramp: ['#05060a', '#0f131c', '#212a38', '#4f5d73', '#d6dde8'],
  accent: '#f4b860',
  mode: 'mono',
  theme: 'graphite',
  create() {
    const rnd = mulberry32(21)
    // two rows of towers across the width, far and near
    const towers = (count: number, minH: number, maxH: number) => {
      const out: { x: number; w: number; h: number; seed: number }[] = []
      let x = -0.02
      while (x < 1.02 && out.length < count) {
        const w = 0.03 + rnd() * 0.06
        out.push({ x, w, h: minH + rnd() * (maxH - minH), seed: Math.floor(rnd() * 1e6) })
        x += w + rnd() * 0.012
      }
      return out
    }
    const far = towers(40, 0.18, 0.42)
    const near = towers(30, 0.12, 0.34)
    const drops = Array.from({ length: 240 }, () => ({ x: rnd(), y: rnd(), l: 0.02 + rnd() * 0.035, v: 0.9 + rnd() * 0.6 }))
    let flash = 0
    let flicker = 0

    // the skyline with its lit windows changes only every few seconds, so it
    // is painted once into its own canvas and reused frame to frame
    const city = document.createElement('canvas')
    const cc = city.getContext('2d')!
    let cityKey = ''
    const hash = (a: number, b: number) => {
      let h = (a * 374761393 + b * 668265263) | 0
      h = Math.imul(h ^ (h >>> 13), 1274126177)
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296
    }
    const paintCity = (W: number, H: number, phase: number) => {
      city.width = W
      city.height = H
      cc.clearRect(0, 0, W, H)
      const layer = (list: typeof far, base: number, body: number, lit: number, litA: number, odds: number) => {
        for (const b of list) {
          const x0 = Math.round(b.x * W)
          const w = Math.max(2, Math.round(b.w * W))
          const top = Math.round(H * (base - b.h))
          cc.fillStyle = lum(body)
          cc.fillRect(x0, top, w, H - top)
          let k = 0
          for (let y = top + 2; y < H * base - 2; y += 3) {
            for (let x = x0 + 1; x < x0 + w - 1; x += 2) {
              k++
              const on = hash(b.seed, k) > odds
              const toggles = hash(b.seed + 7, k) > 0.94
              if (on !== (toggles && (phase + k) % 2 === 1)) {
                cc.fillStyle = lum(lit, litA)
                cc.fillRect(x, y, 1, 1)
              }
            }
          }
        }
      }
      layer(far, 0.9, 0.09, 0.26, 0.45, 0.72)
      layer(near, 1.0, 0.035, 0.42, 0.9, 0.78)
    }

    return {
      draw(c, W, H, t, dt) {
        flash = Math.max(0, flash - dt * 1.6)
        flicker = Math.max(0, flicker - dt / 3)

        c.globalCompositeOperation = 'source-over'
        const sky = c.createLinearGradient(0, 0, 0, H)
        sky.addColorStop(0, lum(0.05 + flash * 0.5))
        sky.addColorStop(0.75, lum(0.2 + flash * 0.3))
        sky.addColorStop(1, lum(0.12))
        c.fillStyle = sky
        c.fillRect(0, 0, W, H)

        const phase = Math.floor(t / 5) + (flicker > 0 ? Math.floor(t * 6) : 0)
        const key = `${W}x${H}:${phase}`
        if (key !== cityKey) { paintCity(W, H, phase); cityKey = key }
        c.drawImage(city, 0, 0)

        // rain: one stroked path for every streak
        c.globalCompositeOperation = 'lighter'
        c.strokeStyle = lum(0.2)
        c.lineWidth = 1
        c.beginPath()
        for (const d of drops) {
          d.y += dt * 0.55 * d.v
          d.x -= dt * 0.08 * d.v
          if (d.y > 1.05) { d.y = -0.05; d.x = rnd() * 1.1 }
          if (d.x < -0.05) d.x += 1.1
          const x = d.x * W
          const y = d.y * H
          c.moveTo(x, y)
          c.lineTo(x + d.l * H * 0.15, y - d.l * H)
        }
        c.stroke()
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') { flicker = 1; return }
        flash = 1
      }
    }
  }
}

/* ============================== Aurora =============================== */

const aurora: SceneDef = {
  id: 'aurora',
  label: 'Aurora',
  blurb: 'Northern lights over the peaks',
  ramp: ['#03070a', '#0a1b20', '#123b3b', '#3f8a74', '#cdf5df'],
  accent: '#7dffb2',
  mode: 'mono',
  theme: 'moss',
  create() {
    const rnd = mulberry32(5)
    const stars = Array.from({ length: 110 }, () => ({ x: rnd(), y: rnd() * 0.55, b: 0.2 + rnd() * 0.5, s: 0.5 + rnd() * 2, p: rnd() * TAU }))
    const shooting: { x: number; y: number; age: number }[] = []
    let surge = 0
    const ridgeA = (x: number) => 0.62 + 0.09 * Math.abs(Math.sin(x * 4.1 + 0.6)) + 0.03 * Math.sin(x * 13.1)
    const ridgeB = (x: number) => 0.78 + 0.07 * Math.abs(Math.sin(x * 2.7 + 2.1)) + 0.02 * Math.sin(x * 17.3)

    return {
      draw(c, W, H, t, dt) {
        surge = Math.max(0, surge - dt / 4)

        c.globalCompositeOperation = 'source-over'
        const sky = c.createLinearGradient(0, 0, 0, H * 0.75)
        sky.addColorStop(0, lum(0.03))
        sky.addColorStop(1, lum(0.14))
        c.fillStyle = sky
        c.fillRect(0, 0, W, H)

        c.globalCompositeOperation = 'lighter'
        for (const s of stars) {
          c.fillStyle = lum(s.b * (0.55 + 0.45 * Math.sin(t * s.s + s.p)))
          c.fillRect(Math.floor(s.x * W), Math.floor(s.y * H), 1, 1)
        }

        // three curtains of light, drawn as thin vertical rays
        const boost = 1 + surge * 0.9
        c.fillStyle = lum(0.32, 0.7)
        for (let k = 0; k < 3; k++) {
          for (let x = 0; x < W; x += 2) {
            const u = x / W
            const base = H * (0.36 + 0.09 * Math.sin(u * 2.6 + t * 0.05 + k * 1.3) + 0.025 * Math.sin(u * 9 - t * 0.11 + k) + k * 0.05)
            const h = H * (0.1 + 0.12 * Math.pow(0.5 + 0.5 * Math.sin(u * 5.3 - t * 0.07 + k * 2), 1.5))
            const I = Math.pow(0.5 + 0.5 * Math.sin(u * 13 + t * 0.3 + k * 2.4), 3) * (0.6 - k * 0.14) * boost
            if (I < 0.04) continue
            // four bands, dimmer as the ray climbs (one colour, varying alpha)
            for (let b = 0; b < 4; b++) {
              const f = 1 - b / 4
              c.globalAlpha = Math.min(1, I * f * f)
              c.fillRect(x, base - h * ((b + 1) / 4), 2, h / 4 + 0.5)
            }
          }
        }

        c.globalAlpha = 1
        for (let i = shooting.length - 1; i >= 0; i--) {
          const s = shooting[i]
          s.age += dt
          if (s.age > 1.3) { shooting.splice(i, 1); continue }
          const hx = (s.x + s.age * 0.4) * W
          const hy = (s.y + s.age * 0.14) * H
          const g = c.createLinearGradient(hx, hy, hx - W * 0.12, hy - W * 0.04)
          g.addColorStop(0, lum(0.9 * (1 - s.age / 1.3)))
          g.addColorStop(1, lum(0))
          c.strokeStyle = g
          c.lineWidth = 1
          c.beginPath()
          c.moveTo(hx, hy)
          c.lineTo(hx - W * 0.12, hy - W * 0.04)
          c.stroke()
        }

        // snow-lit far peaks, dark near range
        c.globalCompositeOperation = 'source-over'
        c.fillStyle = lum(0.17)
        c.beginPath()
        c.moveTo(0, H)
        for (let x = 0; x <= W; x++) c.lineTo(x, ridgeA(x / W) * H)
        c.lineTo(W, H)
        c.closePath()
        c.fill()
        c.fillStyle = lum(0.03)
        c.beginPath()
        c.moveTo(0, H)
        for (let x = 0; x <= W; x++) c.lineTo(x, ridgeB(x / W) * H)
        c.lineTo(W, H)
        c.closePath()
        c.fill()
      },
      event(e) {
        if (e === 'bell') { shooting.push({ x: 0.05 + rnd() * 0.5, y: 0.04 + rnd() * 0.2, age: 0 }); return }
        surge = 1
      }
    }
  }
}

/* =============================== Ember =============================== */

const ember: SceneDef = {
  id: 'ember',
  label: 'Ember',
  blurb: 'A campfire deep in the pines',
  ramp: ['#070504', '#22130b', '#4d2814', '#9a5226', '#ffd9a0'],
  accent: '#ffb347',
  mode: 'mono',
  theme: 'ember',
  create() {
    const rnd = mulberry32(13)
    const pines = Array.from({ length: 60 }, (_, i) => ({ x: i / 60 + rnd() * 0.012, h: 0.25 + rnd() * 0.35, w: 0.025 + rnd() * 0.02 }))
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; age: number }[] = []
    let spawn = 0
    let flare = 0
    const FX = 0.5
    const FY = 0.86

    const emit = (n: number, power: number) => {
      for (let i = 0; i < n; i++) {
        sparks.push({ x: FX + (rnd() - 0.5) * 0.03, y: FY - 0.02, vx: (rnd() - 0.5) * 0.04, vy: -(0.08 + rnd() * 0.1) * power, life: 1.8 + rnd() * 2.2, age: 0 })
      }
    }

    return {
      draw(c, W, H, t, dt) {
        flare = Math.max(0, flare - dt / 2.5)
        const flick = 0.85 + 0.1 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 23.7)
        const glowL = (0.34 + flare * 0.25) * flick

        c.globalCompositeOperation = 'source-over'
        const night = c.createLinearGradient(0, 0, 0, H)
        night.addColorStop(0, lum(0.02))
        night.addColorStop(1, lum(0.06))
        c.fillStyle = night
        c.fillRect(0, 0, W, H)

        // the fire lights the air behind the trees...
        c.globalCompositeOperation = 'lighter'
        const glow = c.createRadialGradient(FX * W, FY * H, 0, FX * W, FY * H, H * 0.7)
        glow.addColorStop(0, lum(glowL * 1.7))
        glow.addColorStop(0.3, lum(glowL * 0.75))
        glow.addColorStop(0.75, lum(glowL * 0.15))
        glow.addColorStop(1, lum(0))
        c.fillStyle = glow
        c.fillRect(0, 0, W, H)

        // ...so the pines stand dark against it
        c.globalCompositeOperation = 'source-over'
        c.fillStyle = lum(0.01)
        for (const p of pines) {
          const bx = p.x * W
          const h = p.h * H
          const w = p.w * W
          const base = H * 0.9
          c.beginPath()
          c.moveTo(bx - w / 2, base)
          c.lineTo(bx, base - h)
          c.lineTo(bx + w / 2, base)
          c.closePath()
          c.fill()
        }
        c.fillRect(0, H * 0.9, W, H * 0.1)

        // the clearing floor catches a little of the light
        c.globalCompositeOperation = 'lighter'
        const floor = c.createRadialGradient(FX * W, FY * H, 0, FX * W, FY * H, H * 0.3)
        floor.addColorStop(0, lum(glowL * 0.6))
        floor.addColorStop(1, lum(0))
        c.fillStyle = floor
        c.fillRect(0, H * 0.84, W, H * 0.16)

        // logs and the flames
        c.globalCompositeOperation = 'source-over'
        c.fillStyle = lum(0.06)
        c.fillRect(FX * W - H * 0.05, FY * H + 1, H * 0.1, Math.max(1, H * 0.012))
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 4; i++) {
          const s = 1 + 0.18 * Math.sin(t * (7 + i * 2.3) + i)
          const fh = H * (0.05 + 0.012 * i) * s * (1 + flare * 0.4)
          const fw = H * (0.022 - i * 0.003)
          const fx = FX * W + Math.sin(t * 5 + i * 1.7) * H * 0.006 + (i - 1.5) * H * 0.01
          c.fillStyle = lum(0.5 - i * 0.06, 0.55)
          c.beginPath()
          c.ellipse(fx, FY * H - fh * 0.45, fw, fh * 0.55, 0, 0, TAU)
          c.fill()
        }

        // sparks drifting up
        spawn += dt * (14 + flare * 30)
        while (spawn > 1) { spawn -= 1; emit(1, 1) }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const p = sparks[i]
          p.age += dt
          if (p.age > p.life) { sparks.splice(i, 1); continue }
          p.vx += Math.sin(t * 1.3 + i) * dt * 0.01
          p.x += p.vx * dt
          p.y += p.vy * dt
          const fade = 1 - p.age / p.life
          c.fillStyle = lum(0.55 * fade, fade)
          c.fillRect(Math.floor(p.x * W), Math.floor(p.y * H), 1, 1)
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') { flare = 1; return }
        emit(40, 1.5)
      }
    }
  }
}

/* ============================== Your image ============================ */

const photo: SceneDef = {
  id: 'photo',
  label: 'Your image',
  blurb: 'Any picture, as a halftone',
  ramp: ['#050506', '#141416', '#2e2e31', '#6a696d', '#ebe7df'],
  accent: '#ffffff',
  mode: 'photo',
  create({ image }) {
    let glow = 0
    return {
      draw(c, W, H, t, dt) {
        glow = Math.max(0, glow - dt / 2.5)
        c.globalCompositeOperation = 'source-over'
        c.fillStyle = '#000'
        c.fillRect(0, 0, W, H)
        if (!image || !image.naturalWidth) return
        // slow drift so the dots keep shifting
        const scale = 1.07 + 0.03 * Math.sin(t * 0.021)
        const cover = Math.max(W / image.naturalWidth, H / image.naturalHeight) * scale
        const iw = image.naturalWidth * cover
        const ih = image.naturalHeight * cover
        const ox = (W - iw) / 2 + Math.sin(t * 0.017) * W * 0.02
        const oy = (H - ih) / 2 + Math.cos(t * 0.013) * H * 0.015
        c.imageSmoothingEnabled = true
        c.imageSmoothingQuality = 'high'
        c.drawImage(image, ox, oy, iw, ih)
        if (glow > 0) {
          c.globalCompositeOperation = 'lighter'
          c.fillStyle = `rgba(255,255,255,${0.12 * glow})`
          c.fillRect(0, 0, W, H)
          c.globalCompositeOperation = 'source-over'
        }
      },
      event() { glow = 1 }
    }
  }
}

export const SCENES: SceneDef[] = [abyss, ...MORE_SCENES, ...EXTRA_SCENES, ...FAR_SCENES, nocturne, rainCity, aurora, ember, photo]
export const QUIET = 'quiet'

export function sceneById(id: string): SceneDef | null {
  return SCENES.find((s) => s.id === id) ?? null
}
