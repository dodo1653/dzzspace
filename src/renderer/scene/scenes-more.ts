// More scenes: a koi pond, the midnight zone, a kelp forest and sky lanterns.
// Same contract as scenes.ts: paint light in red and accent in green at cell
// resolution. Positions are kept in "H units" (fractions of the height) so
// shapes stay round whatever the window's aspect.

import type { SceneDef } from './scenes'
import { TAU, lum, mulberry32, angleTo } from './paint'

type Pt = { x: number; y: number }

/* ============================== Koi Pond ============================= */

// body width along the spine, head to tail
const KOI_W = [0.8, 0.96, 1, 1, 0.96, 0.88, 0.78, 0.66, 0.54, 0.43, 0.34, 0.27, 0.21, 0.17]

interface Koi {
  pts: Pt[]
  heading: number
  turn: number
  speed: number
  size: number
  /** per segment: 0 white, 1 orange, 2 black */
  coat: number[]
  phase: number
}

function koiCoat(rnd: () => number, kind: number): number[] {
  return KOI_W.map((_, i) => {
    if (kind === 1) return i < 12 ? 1 : 0 // yamabuki ogon: all gold
    if (kind === 2) return rnd() < 0.35 ? 2 : rnd() < 0.5 ? 1 : 0 // showa
    return (i > 0 && i < 4) || (i > 5 && i < 9 && rnd() < 0.8) ? 1 : 0 // kohaku
  })
}

const koiPond: SceneDef = {
  id: 'koi',
  label: 'Koi Pond',
  blurb: 'Koi gliding under lily pads',
  ramp: ['#040807', '#0b1813', '#173228', '#58806b', '#f1eadf'],
  accent: '#ff8a4c',
  mode: 'mono',
  theme: 'ember',
  create() {
    const rnd = mulberry32(31)
    const kois: Koi[] = Array.from({ length: 6 }, (_, k) => {
      const x = 0.3 + rnd() * 1
      const y = 0.2 + rnd() * 0.6
      const h = rnd() * TAU
      const size = 0.75 + rnd() * 0.55
      return {
        pts: KOI_W.map((_, i) => ({ x: x - Math.cos(h) * i * 0.012 * size, y: y - Math.sin(h) * i * 0.012 * size })),
        heading: h,
        turn: 0,
        speed: 0.035 + rnd() * 0.025,
        size,
        coat: koiCoat(rnd, k % 3),
        phase: rnd() * TAU
      }
    })
    const pads = Array.from({ length: 8 }, () => ({ x: rnd(), y: 0.08 + rnd() * 0.84, r: 0.04 + rnd() * 0.05, rot: rnd() * TAU, flower: rnd() > 0.5 }))
    const petals = Array.from({ length: 14 }, () => ({ x: rnd(), y: rnd(), rot: rnd() * TAU, v: rnd() * TAU }))
    const ripples: { x: number; y: number; age: number; life: number; r: number }[] = []
    let nextRipple = 2
    let lure: Pt | null = null
    let lureAge = 0

    const ripple = (x: number, y: number, r = 0.08, life = 3) => ripples.push({ x, y, age: 0, life, r })

    return {
      draw(c, W, H, t, dt) {
        const A = W / H
        // water: lighter in the middle, caustic light drifting over the floor
        c.globalCompositeOperation = 'source-over'
        const water = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7)
        water.addColorStop(0, lum(0.13))
        water.addColorStop(1, lum(0.03))
        c.fillStyle = water
        c.fillRect(0, 0, W, H)
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 5; i++) {
          const cx = (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.03 + i * 1.9))) * W
          const cy = (0.5 + 0.4 * Math.sin(t * 0.025 + i * 2.7)) * H
          const g = c.createRadialGradient(cx, cy, 0, cx, cy, H * 0.35)
          g.addColorStop(0, lum(0.05))
          g.addColorStop(1, lum(0))
          c.fillStyle = g
          c.fillRect(cx - H * 0.35, cy - H * 0.35, H * 0.7, H * 0.7)
        }

        // the fish
        lureAge += dt
        if (lure && lureAge > 9) lure = null
        for (const k of kois) {
          k.turn += (Math.random() - 0.5) * dt * 1.4
          k.turn *= Math.pow(0.4, dt)
          const head = k.pts[0]
          const edge = head.x < 0.12 || head.x > A - 0.12 || head.y < 0.12 || head.y > 0.88
          const goal = lure ?? (edge ? { x: A / 2, y: 0.5 } : null)
          const steer = goal ? angleTo(k.heading, Math.atan2(goal.y - head.y, goal.x - head.x)) * 0.9 : 0
          k.heading += (k.turn + steer) * dt + Math.sin(t * 2.4 + k.phase) * 0.01
          const sp = k.speed * (0.75 + 0.35 * Math.sin(t * 0.37 + k.phase)) * (lure ? 1.6 : 1)
          head.x += Math.cos(k.heading) * sp * dt
          head.y += Math.sin(k.heading) * sp * dt
          const seg = 0.012 * k.size
          for (let i = 1; i < k.pts.length; i++) {
            const a = k.pts[i - 1]
            const b = k.pts[i]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const d = Math.hypot(dx, dy) || 1
            b.x = a.x + (dx / d) * seg
            b.y = a.y + (dy / d) * seg
          }
        }

        c.globalCompositeOperation = 'source-over'
        for (const k of kois) {
          const R = 0.016 * k.size * H
          // shadow on the pond floor
          c.fillStyle = 'rgba(0,0,0,0.35)'
          for (let i = 0; i < k.pts.length; i++) {
            c.beginPath()
            c.arc(k.pts[i].x * H + R * 0.9, k.pts[i].y * H + R * 1.4, KOI_W[i] * R, 0, TAU)
            c.fill()
          }
          // pectoral fins
          const p1 = k.pts[2]
          const p0 = k.pts[1]
          const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x)
          const flap = 0.5 + 0.35 * Math.sin(t * 3 + k.phase)
          c.fillStyle = lum(0.5, 0, 0.8)
          for (const s of [-1, 1]) {
            c.beginPath()
            c.ellipse(p1.x * H + Math.cos(ang + s * 1.9) * R * 1.1, p1.y * H + Math.sin(ang + s * 1.9) * R * 1.1, R * 0.95, R * 0.4, ang + s * (1.2 + flap), 0, TAU)
            c.fill()
          }
          // tail fan, swaying
          const tp = k.pts[k.pts.length - 1]
          const tq = k.pts[k.pts.length - 2]
          const ta = Math.atan2(tp.y - tq.y, tp.x - tq.x) + Math.sin(t * 4 + k.phase) * 0.35
          const tl = R * 2.4
          c.fillStyle = lum(0.62, k.coat[12] === 1 ? 0.7 : 0.15, 0.85)
          c.beginPath()
          c.moveTo(tp.x * H, tp.y * H)
          c.quadraticCurveTo(tp.x * H + Math.cos(ta - 0.5) * tl * 0.7, tp.y * H + Math.sin(ta - 0.5) * tl * 0.7, tp.x * H + Math.cos(ta - 0.55) * tl, tp.y * H + Math.sin(ta - 0.55) * tl)
          c.lineTo(tp.x * H + Math.cos(ta) * tl * 0.55, tp.y * H + Math.sin(ta) * tl * 0.55)
          c.lineTo(tp.x * H + Math.cos(ta + 0.55) * tl, tp.y * H + Math.sin(ta + 0.55) * tl)
          c.closePath()
          c.fill()
          // body, tail first so the head sits on top
          for (let i = k.pts.length - 1; i >= 0; i--) {
            const coat = k.coat[i]
            c.fillStyle = coat === 1 ? lum(0.78, 1) : coat === 2 ? lum(0.08) : lum(0.9)
            c.beginPath()
            c.arc(k.pts[i].x * H, k.pts[i].y * H, KOI_W[i] * R, 0, TAU)
            c.fill()
          }
        }

        // lily pads float above the fish
        for (const p of pads) {
          const px = p.x * W
          const py = p.y * H
          const r = p.r * H
          const rot = p.rot + Math.sin(t * 0.1 + p.x * 9) * 0.05
          c.fillStyle = 'rgba(0,0,0,0.3)'
          c.beginPath()
          c.arc(px + r * 0.15, py + r * 0.25, r, rot + 0.22, rot + TAU - 0.22)
          c.lineTo(px + r * 0.15, py + r * 0.25)
          c.fill()
          c.fillStyle = lum(0.34)
          c.beginPath()
          c.arc(px, py, r, rot + 0.22, rot + TAU - 0.22)
          c.lineTo(px, py)
          c.closePath()
          c.fill()
          c.strokeStyle = lum(0.5)
          c.lineWidth = 1
          c.stroke()
          c.strokeStyle = lum(0.24)
          c.beginPath()
          for (let v = 0; v < 6; v++) {
            const va = rot + 0.6 + v * 0.95
            c.moveTo(px, py)
            c.lineTo(px + Math.cos(va) * r * 0.85, py + Math.sin(va) * r * 0.85)
          }
          c.stroke()
          if (p.flower) {
            c.fillStyle = lum(0.92)
            for (let q = 0; q < 6; q++) {
              const qa = q * (TAU / 6) + t * 0.02
              c.beginPath()
              c.ellipse(px + Math.cos(qa) * r * 0.32, py + Math.sin(qa) * r * 0.32, r * 0.3, r * 0.13, qa, 0, TAU)
              c.fill()
            }
            c.fillStyle = lum(0.85, 0.8)
            c.beginPath()
            c.arc(px, py, r * 0.14, 0, TAU)
            c.fill()
          }
        }

        // blossom petals on the surface
        c.fillStyle = lum(0.62, 0.2)
        for (const p of petals) {
          p.x += Math.cos(p.v) * dt * 0.004
          p.y += Math.sin(p.v) * dt * 0.004
          p.v += Math.sin(t * 0.2 + p.rot) * dt * 0.2
          if (p.x < -0.02) p.x += 1.04
          if (p.x > 1.02) p.x -= 1.04
          if (p.y < -0.02) p.y += 1.04
          if (p.y > 1.02) p.y -= 1.04
          c.beginPath()
          c.ellipse(p.x * W, p.y * H, Math.max(1, H * 0.006), Math.max(0.6, H * 0.0035), p.rot + t * 0.05, 0, TAU)
          c.fill()
        }

        // ripples
        nextRipple -= dt
        if (nextRipple <= 0) { nextRipple = 2.5 + Math.random() * 4; ripple(Math.random() * A, Math.random()) }
        c.globalCompositeOperation = 'lighter'
        c.lineWidth = 1
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i]
          r.age += dt
          if (r.age > r.life) { ripples.splice(i, 1); continue }
          const f = r.age / r.life
          c.strokeStyle = lum(0.22 * (1 - f))
          for (const k of [1, 0.62]) {
            c.beginPath()
            c.ellipse(r.x * H, r.y * H, r.r * H * f * k, r.r * H * f * k * 0.92, 0, 0, TAU)
            c.stroke()
          }
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') {
          for (let i = 0; i < 6; i++) ripple(Math.random() * 1.6, Math.random(), 0.06, 2.5 + Math.random())
          return
        }
        // food: a few drops and the koi come to it
        lure = { x: 0.3 + Math.random() * 1, y: 0.25 + Math.random() * 0.5 }
        lureAge = 0
        for (let i = 0; i < 4; i++) ripple(lure.x + (Math.random() - 0.5) * 0.04, lure.y + (Math.random() - 0.5) * 0.04, 0.05, 2.2)
      }
    }
  }
}

/* ============================ Midnight Zone ========================== */

const midnight: SceneDef = {
  id: 'jelly',
  label: 'Midnight Zone',
  blurb: 'Jellyfish pulsing in the dark',
  ramp: ['#04030a', '#0e0a20', '#231b45', '#5b4ba0', '#f0e8ff'],
  accent: '#79f0ff',
  mode: 'mono',
  theme: 'amethyst',
  create() {
    const rnd = mulberry32(77)
    const jellies = Array.from({ length: 6 }, () => ({ x: rnd() * 1.6, y: 0.2 + rnd() * 1, s: 0.05 + rnd() * 0.08, phase: rnd() * TAU, drift: rnd() * TAU }))
    jellies.sort((a, b) => a.s - b.s)
    const snow = Array.from({ length: 140 }, () => ({ x: rnd(), y: rnd(), s: rnd() }))
    const schools: { x: number; y: number; dir: number; n: number; age: number }[] = []
    let nextSchool = 8
    let flash = 0

    return {
      draw(c, W, H, t, dt) {
        const A = W / H
        flash = Math.max(0, flash - dt / 2.5)

        c.globalCompositeOperation = 'source-over'
        const sea = c.createLinearGradient(0, 0, 0, H)
        sea.addColorStop(0, lum(0.1))
        sea.addColorStop(0.5, lum(0.04))
        sea.addColorStop(1, lum(0.01))
        c.fillStyle = sea
        c.fillRect(0, 0, W, H)

        c.globalCompositeOperation = 'lighter'
        for (const p of snow) {
          p.y += dt * 0.004 * (0.4 + p.s)
          if (p.y > 1) { p.y -= 1; p.x = Math.random() }
          c.fillStyle = lum(0.12 + 0.25 * p.s)
          c.fillRect(Math.floor(p.x * W), Math.floor(p.y * H), 1, 1)
        }

        for (const j of jellies) {
          const p = t * (TAU / 3.4) + j.phase
          const squeeze = 0.5 + 0.5 * Math.sin(p)
          // thrust while the bell closes, a slow sink in between
          j.y -= dt * (0.004 + 0.03 * Math.max(0, Math.cos(p))) * (j.s / 0.1)
          j.x += Math.sin(t * 0.07 + j.drift) * dt * 0.006
          if (j.y < -0.4) { j.y = 1.25; j.x = Math.random() * A }
          const cx = j.x * H
          const cy = j.y * H
          const bw = j.s * H * (1 - 0.2 * squeeze)
          const bh = j.s * H * 0.72 * (1 + 0.16 * squeeze)
          const glow = 1 + flash * 1.2

          // halo
          const halo = c.createRadialGradient(cx, cy - bh * 0.4, 0, cx, cy - bh * 0.4, bw * 2.6)
          halo.addColorStop(0, lum(0.08 * glow))
          halo.addColorStop(1, lum(0))
          c.fillStyle = halo
          c.fillRect(cx - bw * 2.6, cy - bh * 0.4 - bw * 2.6, bw * 5.2, bw * 5.2)

          // tentacles trail below and lag the pulse
          c.lineWidth = 1
          c.strokeStyle = lum(0.22, 0.14)
          c.beginPath()
          for (let k = 0; k < 9; k++) {
            const bx = cx + bw * 0.9 * ((k / 8) * 2 - 1)
            const len = j.s * H * (2.2 + (k % 3) * 0.7)
            c.moveTo(bx, cy)
            for (let s = 1; s <= 14; s++) {
              const f = s / 14
              c.lineTo(bx + Math.sin(t * 1.5 - s * 0.45 + k) * j.s * H * 0.28 * f, cy + len * f)
            }
          }
          c.stroke()
          // frilly oral arms
          c.lineWidth = Math.max(1, j.s * H * 0.06)
          c.strokeStyle = lum(0.3, 0.3)
          c.beginPath()
          for (let k = -1; k <= 1; k++) {
            c.moveTo(cx + k * bw * 0.18, cy - bh * 0.1)
            for (let s = 1; s <= 10; s++) {
              const f = s / 10
              c.lineTo(cx + k * bw * 0.18 + Math.sin(t * 1.1 - s * 0.7 + k * 2) * j.s * H * 0.16 * f, cy + j.s * H * 1.3 * f)
            }
          }
          c.stroke()

          // bell
          c.globalCompositeOperation = 'source-over'
          const bell = c.createRadialGradient(cx, cy - bh * 0.55, 0, cx, cy - bh * 0.4, bw * 1.1)
          bell.addColorStop(0, lum(0.62 * glow, 0.12))
          bell.addColorStop(0.6, lum(0.36 * glow, 0.06))
          bell.addColorStop(1, lum(0.22 * glow, 0.2))
          c.fillStyle = bell
          c.beginPath()
          c.moveTo(cx - bw, cy)
          c.bezierCurveTo(cx - bw * 1.05, cy - bh * 1.35, cx + bw * 1.05, cy - bh * 1.35, cx + bw, cy)
          for (let s = 6; s >= 0; s--) {
            const x0 = cx + bw * ((s / 6) * 2 - 1)
            c.quadraticCurveTo(x0 + bw / 6, cy - bh * 0.12, x0, cy)
          }
          c.closePath()
          c.fill()
          // four-leaf gonads inside the bell
          c.globalCompositeOperation = 'lighter'
          c.strokeStyle = lum(0.5 * glow, 0.55)
          c.lineWidth = 1
          for (let q = 0; q < 4; q++) {
            const qa = q * (TAU / 4) + 0.6
            c.beginPath()
            c.ellipse(cx + Math.cos(qa) * bw * 0.22, cy - bh * 0.55 + Math.sin(qa) * bh * 0.16, bw * 0.16, bh * 0.1, qa, 0, TAU)
            c.stroke()
          }
          // lights along the rim
          for (let s = 0; s <= 10; s++) {
            const on = 0.5 + 0.5 * Math.sin(t * 3 - s * 0.9 + j.phase)
            c.fillStyle = lum(0.5 * on * glow, on)
            c.fillRect(Math.floor(cx + bw * ((s / 10) * 2 - 1) * 0.95), Math.floor(cy - 1), 1, 1)
          }
        }

        // lanternfish crossing in small schools
        nextSchool -= dt
        if (nextSchool <= 0) {
          nextSchool = 18 + Math.random() * 20
          const dir = Math.random() < 0.5 ? 1 : -1
          schools.push({ x: dir > 0 ? -0.1 : A + 0.1, y: 0.2 + Math.random() * 0.6, dir, n: 4 + Math.floor(Math.random() * 4), age: 0 })
        }
        for (let i = schools.length - 1; i >= 0; i--) {
          const s = schools[i]
          s.age += dt
          s.x += s.dir * dt * 0.05
          if (s.x < -0.3 || s.x > A + 0.3) { schools.splice(i, 1); continue }
          for (let f = 0; f < s.n; f++) {
            const fx = (s.x - s.dir * f * 0.035 + Math.sin(f * 2.1) * 0.01) * H
            const fy = (s.y + Math.sin(f * 1.7 + t) * 0.02 + (f % 2) * 0.015) * H
            const len = H * 0.022
            c.globalCompositeOperation = 'source-over'
            c.fillStyle = lum(0.1)
            c.beginPath()
            c.ellipse(fx, fy, len * 0.5, len * 0.17, 0, 0, TAU)
            c.fill()
            c.globalCompositeOperation = 'lighter'
            c.fillStyle = lum(0.6, 1)
            for (let d = 0; d < 3; d++) c.fillRect(Math.floor(fx + s.dir * (len * 0.3 - d * len * 0.25)), Math.floor(fy + len * 0.08), 1, 1)
          }
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') {
          const dir = Math.random() < 0.5 ? 1 : -1
          schools.push({ x: dir > 0 ? -0.1 : 2, y: 0.3 + Math.random() * 0.4, dir, n: 7, age: 0 })
          return
        }
        flash = 1
      }
    }
  }
}

/* ============================= Kelp Forest =========================== */

function drawTurtle(c: CanvasRenderingContext2D, x: number, y: number, S: number, heading: number, phase: number) {
  c.save()
  c.translate(x, y)
  c.rotate(heading)
  c.scale(S, S)
  const sweep = Math.sin(phase)
  // flippers under the shell
  c.fillStyle = lum(0.5)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(0.22, s * 0.3)
    c.rotate(s * (1.1 + 0.55 * sweep))
    c.beginPath()
    c.ellipse(-0.36, 0, 0.42, 0.11, 0, 0, TAU)
    c.fill()
    c.restore()
    c.save()
    c.translate(-0.42, s * 0.22)
    c.rotate(s * (2.3 - 0.3 * sweep))
    c.beginPath()
    c.ellipse(-0.12, 0, 0.17, 0.08, 0, 0, TAU)
    c.fill()
    c.restore()
  }
  // head
  c.fillStyle = lum(0.6)
  c.beginPath()
  c.ellipse(0.66, 0, 0.17, 0.12, 0, 0, TAU)
  c.fill()
  // shell and its plates
  const g = c.createRadialGradient(0.08, -0.08, 0.05, 0, 0, 0.6)
  g.addColorStop(0, lum(0.8))
  g.addColorStop(1, lum(0.48))
  c.fillStyle = g
  c.beginPath()
  c.ellipse(0, 0, 0.56, 0.43, 0, 0, TAU)
  c.fill()
  c.strokeStyle = lum(0.22)
  c.lineWidth = Math.max(0.02, 0.8 / S)
  c.beginPath()
  for (const px of [-0.3, 0, 0.3]) {
    c.moveTo(px + 0.13, 0)
    c.ellipse(px, 0, 0.13, 0.11, 0, 0, TAU)
  }
  c.moveTo(-0.45, -0.2); c.lineTo(0.45, -0.2)
  c.moveTo(-0.45, 0.2); c.lineTo(0.45, 0.2)
  c.stroke()
  c.restore()
}

const kelpForest: SceneDef = {
  id: 'kelp',
  label: 'Kelp Forest',
  blurb: 'A school turning in the sun',
  ramp: ['#03080a', '#0a1b1c', '#173c37', '#538e72', '#e9f4da'],
  accent: '#ffd66b',
  mode: 'mono',
  theme: 'moss',
  create() {
    const rnd = mulberry32(53)
    const strand = (far: boolean) => ({ x: rnd(), h: (far ? 0.55 : 0.7) + rnd() * 0.3, phase: rnd() * TAU, far })
    const kelp = [...Array.from({ length: 9 }, () => strand(true)), ...Array.from({ length: 7 }, () => strand(false))]
    const fish = Array.from({ length: 70 }, () => ({ r: Math.sqrt(rnd()), a: rnd() * TAU, spin: (rnd() - 0.5) * 0.6, gold: rnd() < 0.14, size: 0.7 + rnd() * 0.5 }))
    const bubbles: { x: number; y: number; v: number; p: number }[] = []
    const rocks = Array.from({ length: 14 }, (_, i) => ({ x: i / 13 + (rnd() - 0.5) * 0.05, w: 0.06 + rnd() * 0.08, h: 0.03 + rnd() * 0.05 }))
    let scatter = 0
    let nextBubbles = 4

    const kelpPoint = (k: (typeof kelp)[number], f: number, t: number, W: number, H: number): Pt => ({
      x: k.x * W + (Math.sin(t * 0.55 + k.phase + f * 2.2) * 0.04 * f + Math.sin(t * 1.3 + k.phase * 2 + f * 5) * 0.008 * f) * H,
      y: H * (1.02 - f * k.h)
    })

    const drawKelp = (c2: CanvasRenderingContext2D, k: (typeof kelp)[number], t: number, W: number, H: number) => {
      c2.strokeStyle = c2.fillStyle = lum(k.far ? 0.09 : 0.03)
      c2.lineWidth = Math.max(1, H * (k.far ? 0.005 : 0.009))
      c2.lineCap = 'butt'
      c2.beginPath()
      for (let s = 0; s <= 24; s++) {
        const p = kelpPoint(k, s / 24, t, W, H)
        if (s === 0) c2.moveTo(p.x, p.y)
        else c2.lineTo(p.x, p.y)
      }
      c2.stroke()
      // long ribbon blades streaming up and along the current
      c2.lineCap = 'round'
      const current = Math.sin(t * 0.35 + k.phase) * 0.6
      for (let s = 2; s <= 23; s += k.far ? 2 : 1) {
        const f = s / 24
        const p = kelpPoint(k, f, t, W, H)
        const side = s % 2 === 0 ? 1 : -1
        const len = H * (k.far ? 0.06 : 0.1) * (1 - f * 0.45)
        const ex = p.x + (side * 0.35 + current) * len
        const ey = p.y - len * 0.85
        c2.lineWidth = Math.max(1, H * (k.far ? 0.006 : 0.011) * (1 - f * 0.3))
        c2.beginPath()
        c2.moveTo(p.x, p.y)
        c2.quadraticCurveTo(p.x + side * len * 0.55, p.y - len * 0.3, ex, ey)
        c2.stroke()
      }
      // gas floats near the top
      const top = kelpPoint(k, 1, t, W, H)
      c2.beginPath()
      c2.arc(top.x, top.y, Math.max(1, H * (k.far ? 0.006 : 0.01)), 0, TAU)
      c2.fill()
    }

    return {
      draw(c, W, H, t, dt) {
        const A = W / H
        scatter = Math.max(0, scatter - dt / 3)

        c.globalCompositeOperation = 'source-over'
        const sea = c.createLinearGradient(0, 0, 0, H)
        sea.addColorStop(0, lum(0.4))
        sea.addColorStop(0.35, lum(0.17))
        sea.addColorStop(1, lum(0.04))
        c.fillStyle = sea
        c.fillRect(0, 0, W, H)

        // the surface shimmer and sun rays
        c.globalCompositeOperation = 'lighter'
        for (let x = 0; x < W; x += 2) {
          const y = H * (0.02 + 0.012 * Math.sin(x * 0.11 + t * 1.2) + 0.006 * Math.sin(x * 0.37 - t * 2))
          c.fillStyle = lum(0.25)
          c.fillRect(x, Math.floor(y), 2, 1)
        }
        for (let i = 0; i < 6; i++) {
          const x0 = W * (0.05 + i * 0.17) + Math.sin(t * 0.08 + i * 1.3) * W * 0.03
          const w = W * 0.035
          const ray = c.createLinearGradient(0, 0, 0, H * 0.85)
          ray.addColorStop(0, lum(0.08 + 0.03 * Math.sin(t * 0.4 + i)))
          ray.addColorStop(1, lum(0))
          c.fillStyle = ray
          c.beginPath()
          c.moveTo(x0, 0)
          c.lineTo(x0 + w, 0)
          c.lineTo(x0 + w * 2.2 - W * 0.12, H * 0.85)
          c.lineTo(x0 - W * 0.12, H * 0.85)
          c.closePath()
          c.fill()
        }

        c.globalCompositeOperation = 'source-over'
        for (const k of kelp) if (k.far) drawKelp(c, k, t, W, H)

        // sea turtle on a long slow crossing
        const cycle = 64
        const cross = 46
        const n = Math.floor((t + 20) / cycle)
        const u = ((t + 20) - n * cycle) / cross
        if (u <= 1) {
          const dir = n % 2 === 0 ? 1 : -1
          const at = (v: number) => ({ x: (dir > 0 ? -0.15 + 1.3 * v : 1.15 - 1.3 * v) * W, y: H * (0.42 + 0.12 * Math.sin(n * 1.7) + 0.04 * Math.sin(v * TAU)) })
          const p = at(u)
          const q = at(u + 0.002)
          drawTurtle(c, p.x, p.y, H * 0.15, Math.atan2(q.y - p.y, q.x - p.x), t * 1.4)
        }

        // the school wheels around a slowly wandering centre
        const fcx = A * (0.5 + 0.3 * Math.sin(t * 0.06))
        const fcy = 0.45 + 0.12 * Math.sin(t * 0.09 + 1)
        const vx = 0.3 * A * 0.06 * Math.cos(t * 0.06)
        const vy = 0.12 * 0.09 * Math.cos(t * 0.09 + 1)
        const head = Math.atan2(vy, vx)
        const spread = 0.13 * (1 + scatter * 1.8)
        for (let i = 0; i < fish.length; i++) {
          const f = fish[i]
          f.a += f.spin * dt * 0.3
          const ox = Math.cos(f.a) * f.r * spread * 1.6
          const oy = Math.sin(f.a) * f.r * spread * 0.6
          const ch = Math.cos(head)
          const sh = Math.sin(head)
          const fx = (fcx + ox * ch - oy * sh) * H
          const fy = (fcy + ox * sh + oy * ch) * H
          const ang = head + Math.sin(t * 1.7 + i) * 0.15
          const len = H * 0.016 * f.size
          c.fillStyle = f.gold ? lum(0.75, 1) : lum(0.72)
          c.beginPath()
          c.ellipse(fx, fy, len * 0.55, len * 0.2, ang, 0, TAU)
          c.fill()
          c.beginPath()
          c.moveTo(fx - Math.cos(ang) * len * 0.45, fy - Math.sin(ang) * len * 0.45)
          c.lineTo(fx - Math.cos(ang - 0.5) * len * 0.85, fy - Math.sin(ang - 0.5) * len * 0.85)
          c.lineTo(fx - Math.cos(ang + 0.5) * len * 0.85, fy - Math.sin(ang + 0.5) * len * 0.85)
          c.closePath()
          c.fill()
        }

        for (const k of kelp) if (!k.far) drawKelp(c, k, t, W, H)

        // rocks on the floor
        c.fillStyle = lum(0.025)
        for (const r of rocks) {
          c.beginPath()
          c.ellipse(r.x * W, H, r.w * W * 0.6, r.h * H * 1.6, 0, Math.PI, TAU)
          c.fill()
        }

        // bubbles
        nextBubbles -= dt
        if (nextBubbles <= 0) {
          nextBubbles = 6 + Math.random() * 8
          const x0 = Math.random()
          for (let i = 0; i < 6; i++) bubbles.push({ x: x0 + (Math.random() - 0.5) * 0.01, y: 1 + Math.random() * 0.1, v: 0.05 + Math.random() * 0.05, p: Math.random() * TAU })
        }
        c.globalCompositeOperation = 'lighter'
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i]
          b.y -= dt * b.v
          if (b.y < 0.05) { bubbles.splice(i, 1); continue }
          c.fillStyle = lum(0.4)
          c.fillRect(Math.floor((b.x + Math.sin(t * 2 + b.p) * 0.004) * W), Math.floor(b.y * H), 1, 1)
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') {
          const x0 = Math.random()
          for (let i = 0; i < 14; i++) bubbles.push({ x: x0 + (Math.random() - 0.5) * 0.03, y: 1 + Math.random() * 0.2, v: 0.06 + Math.random() * 0.05, p: Math.random() * TAU })
          return
        }
        scatter = 1
      }
    }
  }
}

/* ============================== Lanterns ============================= */

const lanterns: SceneDef = {
  id: 'lanterns',
  label: 'Lanterns',
  blurb: 'Sky lanterns rising over a lake',
  ramp: ['#050407', '#140d16', '#2d1d2b', '#7d4b3a', '#ffe3b4'],
  accent: '#ffae55',
  mode: 'mono',
  theme: 'rose',
  create() {
    const rnd = mulberry32(64)
    const HZ = 0.64
    const spawn = (y?: number) => ({ x: rnd(), y: y ?? HZ - 0.02 - rnd() * 0.02, z: 0.35 + rnd() * 0.65, ph: rnd() * TAU, v: 0.6 + rnd() * 0.6 })
    const lamps = Array.from({ length: 34 }, () => spawn(rnd() * HZ))
    const stars = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd() * 0.45, b: 0.15 + rnd() * 0.4, p: rnd() * TAU }))
    let boost = 0
    // one soft glow, painted once and stamped for every lantern
    const glowSprite = document.createElement('canvas')
    glowSprite.width = glowSprite.height = 64
    const gs = glowSprite.getContext('2d')!
    const gg = gs.createRadialGradient(32, 32, 3, 32, 32, 32)
    gg.addColorStop(0, 'rgba(255,0,0,1)')
    gg.addColorStop(0.4, 'rgba(255,0,0,0.35)')
    gg.addColorStop(1, 'rgba(255,0,0,0)')
    gs.fillStyle = gg
    gs.fillRect(0, 0, 64, 64)
    const hill = (x: number) => HZ - 0.035 - 0.03 * Math.sin(x * 5.3 + 1) - 0.02 * Math.sin(x * 13)

    return {
      draw(c, W, H, t, dt) {
        boost = Math.max(0, boost - dt / 3)

        c.globalCompositeOperation = 'source-over'
        const sky = c.createLinearGradient(0, 0, 0, HZ * H)
        sky.addColorStop(0, lum(0.03))
        sky.addColorStop(1, lum(0.17))
        c.fillStyle = sky
        c.fillRect(0, 0, W, HZ * H)
        const lake = c.createLinearGradient(0, HZ * H, 0, H)
        lake.addColorStop(0, lum(0.09))
        lake.addColorStop(1, lum(0.015))
        c.fillStyle = lake
        c.fillRect(0, HZ * H, W, H - HZ * H)

        c.globalCompositeOperation = 'lighter'
        for (const s of stars) {
          c.fillStyle = lum(s.b * (0.6 + 0.4 * Math.sin(t * 1.3 + s.p)))
          c.fillRect(Math.floor(s.x * W), Math.floor(s.y * H), 1, 1)
        }

        // far shore and a small temple with one lit window
        c.globalCompositeOperation = 'source-over'
        c.fillStyle = lum(0.05)
        c.beginPath()
        c.moveTo(0, HZ * H)
        for (let x = 0; x <= W; x++) c.lineTo(x, hill(x / W) * H)
        c.lineTo(W, HZ * H)
        c.closePath()
        c.fill()
        const tx = W * 0.72
        const ty = hill(0.72) * H
        const u = H * 0.012
        c.beginPath()
        c.moveTo(tx - u * 4, ty - u * 2); c.lineTo(tx + u * 4, ty - u * 2); c.lineTo(tx + u * 2.5, ty - u * 3.4); c.lineTo(tx - u * 2.5, ty - u * 3.4); c.closePath()
        c.moveTo(tx - u * 3, ty - u * 3.4); c.lineTo(tx + u * 3, ty - u * 3.4); c.lineTo(tx + u * 1.6, ty - u * 4.8); c.lineTo(tx - u * 1.6, ty - u * 4.8); c.closePath()
        c.fill()
        c.fillRect(tx - u * 2.2, ty - u * 2, u * 4.4, u * 2)
        c.fillStyle = lum(0.6, 1)
        c.fillRect(Math.floor(tx - u * 0.5), Math.floor(ty - u * 1.4), Math.max(1, u), Math.max(1, u * 0.9))

        // lanterns, far ones first
        lamps.sort((a, b) => a.z - b.z)
        for (let i = 0; i < lamps.length; i++) {
          const l = lamps[i]
          l.y -= dt * 0.011 * l.z * l.v
          l.x += Math.sin(t * 0.25 + l.ph) * dt * 0.002
          if (l.y < -0.06) Object.assign(l, spawn())
          const flick = (0.85 + 0.15 * Math.sin(t * 7 + l.ph * 5)) * (1 + boost * 0.6)
          const s = H * (0.012 + 0.032 * l.z)
          const x = l.x * W
          const y = l.y * H
          c.globalCompositeOperation = 'lighter'
          c.globalAlpha = Math.min(1, 0.34 * l.z * flick)
          c.drawImage(glowSprite, x - s * 3.2, y - s * 3.2, s * 6.4, s * 6.4)
          c.globalAlpha = 1
          c.globalCompositeOperation = 'source-over'
          c.fillStyle = lum((0.45 + 0.4 * l.z) * flick, 0.85)
          c.beginPath()
          c.moveTo(x - s * 0.42, y - s * 0.65)
          c.lineTo(x + s * 0.42, y - s * 0.65)
          c.quadraticCurveTo(x + s * 0.5, y, x + s * 0.32, y + s * 0.6)
          c.lineTo(x - s * 0.32, y + s * 0.6)
          c.quadraticCurveTo(x - s * 0.5, y, x - s * 0.42, y - s * 0.65)
          c.closePath()
          c.fill()
          c.fillStyle = lum(0.3 * flick, 0.4)
          c.fillRect(x - s * 0.42, y - s * 0.65, s * 0.84, Math.max(1, s * 0.14))
          c.fillStyle = lum(0.95 * flick, 1)
          c.fillRect(Math.floor(x - s * 0.2), Math.floor(y + s * 0.45), Math.max(1, s * 0.4), 1)

          // its broken reflection on the lake
          const ry = HZ * H + (HZ * H - y) * 0.5
          if (ry < H) {
            c.globalCompositeOperation = 'lighter'
            c.fillStyle = lum(0.3 * l.z * flick, 0.6)
            for (let d = 0; d < 3; d++) {
              const jitter = Math.sin(t * 2.6 + d * 1.7 + l.ph) * s * 0.5
              c.fillRect(Math.floor(x - s * 0.5 + jitter), Math.floor(ry + d * Math.max(1, s * 0.5)), Math.max(1, s * (1 - d * 0.25)), 1)
            }
          }
        }

        // a few long glints on the water
        c.globalCompositeOperation = 'lighter'
        c.fillStyle = lum(0.06)
        for (let i = 0; i < 12; i++) {
          const y = (HZ + 0.03 + i * 0.028) * H
          const x = ((Math.sin(i * 7.3 + t * 0.05) * 0.5 + 0.5) * W) | 0
          c.fillRect(x, Math.floor(y), Math.floor(W * 0.08), 1)
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') { boost = 1; return }
        const x0 = 0.15 + Math.random() * 0.7
        for (let i = 0; i < 8; i++) {
          const l = lamps[Math.floor(Math.random() * lamps.length)]
          Object.assign(l, { x: x0 + (Math.random() - 0.5) * 0.08, y: HZ - 0.03 - Math.random() * 0.05, z: 0.6 + Math.random() * 0.4 })
        }
      }
    }
  }
}

export const MORE_SCENES: SceneDef[] = [koiPond, midnight, kelpForest, lanterns]
