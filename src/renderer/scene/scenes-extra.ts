// Two more scenes: a snowed-in cabin in the pines, and a ringed planet.
// (The lighthouse and the desert caravan live in scenes-far.ts.)
// Same contract as scenes.ts: paint light in red and accent in green at cell
// resolution, positions in "H units" so shapes keep their proportions.
// Anything that doesn't move is painted once into a sprite and stamped, so
// a frame costs a drawImage plus the particles.

import type { SceneDef } from './scenes'
import { TAU, lum, mulberry32 } from './paint'

/* ============================== Snowfall ============================= */

const snowfall: SceneDef = {
  id: 'snow',
  label: 'Snowfall',
  blurb: 'A cabin in the pines, snowed in',
  ramp: ['#05070b', '#0e1522', '#223246', '#7489a3', '#eef4fc'],
  accent: '#ffb35a',
  mode: 'mono',
  theme: 'glacier',
  create() {
    const rnd = mulberry32(91)
    const flakes = Array.from({ length: 360 }, () => ({ x: rnd(), y: rnd(), z: rnd(), p: rnd() * TAU }))
    const smoke = Array.from({ length: 14 }, (_, i) => ({ age: i / 14, p: rnd() * TAU }))
    const pines = Array.from({ length: 26 }, () => ({ x: rnd(), s: 0.5 + rnd() * 0.5, far: rnd() < 0.55 }))
    pines.sort((a, b) => Number(b.far) - Number(a.far))
    let gust = 0
    let flare = 0
    let sprite: HTMLCanvasElement | null = null
    let sw = 0
    let sh = 0
    const CABIN_X = 0.64

    const ridge = (x: number, k: number) => 0.5 + k * 0.06 - 0.09 * Math.sin(x * 3.1 + k * 2) - 0.045 * Math.sin(x * 7.7 + k) - 0.02 * Math.sin(x * 19 + k * 3)
    const ground = (x: number) => 0.8 - 0.035 * Math.sin(x * 2.4 + 0.6) - 0.012 * Math.sin(x * 9)

    function pine(c: CanvasRenderingContext2D, x: number, base: number, h: number, dark: number, snow: number) {
      const tiers = 4
      for (let i = 0; i < tiers; i++) {
        const top = base - h * (0.35 + (i + 1) * 0.16)
        const bot = base - h * (0.12 + i * 0.16)
        const half = h * (0.26 - i * 0.05)
        c.fillStyle = lum(dark)
        c.beginPath()
        c.moveTo(x, top)
        c.lineTo(x + half, bot)
        c.lineTo(x - half, bot)
        c.closePath()
        c.fill()
        // snow resting on the tier's upper edges
        c.fillStyle = lum(snow)
        c.beginPath()
        c.moveTo(x, top)
        c.lineTo(x + half * 0.7, top + (bot - top) * 0.7)
        c.lineTo(x + half * 0.45, top + (bot - top) * 0.62)
        c.lineTo(x, top + (bot - top) * 0.3)
        c.lineTo(x - half * 0.45, top + (bot - top) * 0.62)
        c.lineTo(x - half * 0.7, top + (bot - top) * 0.7)
        c.closePath()
        c.fill()
      }
      c.fillStyle = lum(dark)
      c.fillRect(Math.floor(x - h * 0.03), Math.floor(base - h * 0.14), Math.max(1, h * 0.06), h * 0.14)
    }

    function paint(W: number, H: number) {
      const s = sprite ?? document.createElement('canvas')
      s.width = W
      s.height = H
      const c = s.getContext('2d')!
      c.clearRect(0, 0, W, H)

      const sky = c.createLinearGradient(0, 0, 0, H * 0.8)
      sky.addColorStop(0, lum(0.02))
      sky.addColorStop(1, lum(0.13))
      c.fillStyle = sky
      c.fillRect(0, 0, W, H)
      // a hazy moon behind the cloud
      const mx = W * 0.2
      const my = H * 0.2
      const halo = c.createRadialGradient(mx, my, 0, mx, my, H * 0.32)
      halo.addColorStop(0, lum(0.16))
      halo.addColorStop(1, lum(0, 0, 0))
      c.globalCompositeOperation = 'lighter'
      c.fillStyle = halo
      c.fillRect(0, 0, W, H)
      c.globalCompositeOperation = 'source-over'

      // two mountain ridges with snowy flanks
      for (const k of [0, 1]) {
        const g = c.createLinearGradient(0, H * 0.32, 0, H * 0.8)
        g.addColorStop(0, lum(k ? 0.26 : 0.2))
        g.addColorStop(1, lum(k ? 0.08 : 0.06))
        c.fillStyle = g
        c.beginPath()
        c.moveTo(0, H)
        for (let x = 0; x <= W; x++) c.lineTo(x, ridge(x / W, k) * H)
        c.lineTo(W, H)
        c.closePath()
        c.fill()
      }

      // far pines on the slope, then the snow field and the near pines
      for (const p of pines) {
        if (!p.far) continue
        const x = p.x * W
        pine(c, x, ridge(p.x, 1) * H + H * 0.06, H * 0.12 * p.s, 0.05, 0.16)
      }
      const field = c.createLinearGradient(0, H * 0.74, 0, H)
      field.addColorStop(0, lum(0.3))
      field.addColorStop(1, lum(0.13))
      c.fillStyle = field
      c.beginPath()
      c.moveTo(0, H)
      for (let x = 0; x <= W; x++) c.lineTo(x, ground(x / W) * H)
      c.lineTo(W, H)
      c.closePath()
      c.fill()

      // the cabin
      const u = H * 0.013
      const cx = CABIN_X * W
      const cy = ground(CABIN_X) * H + u * 0.6
      c.fillStyle = lum(0.045)
      c.fillRect(cx - u * 6, cy - u * 5, u * 12, u * 5)
      c.fillRect(cx + u * 2.6, cy - u * 10, u * 1.6, u * 4) // chimney
      c.fillStyle = lum(0.62)
      c.beginPath() // snow-laden roof
      c.moveTo(cx - u * 7.6, cy - u * 4.6)
      c.lineTo(cx, cy - u * 9.4)
      c.lineTo(cx + u * 7.6, cy - u * 4.6)
      c.lineTo(cx + u * 7, cy - u * 3.9)
      c.lineTo(cx - u * 7, cy - u * 3.9)
      c.closePath()
      c.fill()
      c.fillRect(cx + u * 2.4, cy - u * 10.6, u * 2, u * 0.8)
      c.fillStyle = lum(0.05)
      c.fillRect(cx - u * 1, cy - u * 3, u * 2, u * 3) // door
      // window light spilling on the snow (light only)
      c.globalCompositeOperation = 'lighter'
      const spill = c.createRadialGradient(cx - u * 3.5, cy + u * 1.5, 0, cx - u * 3.5, cy + u * 1.5, u * 9)
      spill.addColorStop(0, lum(0.22))
      spill.addColorStop(1, lum(0, 0, 0))
      c.fillStyle = spill
      c.fillRect(cx - u * 14, cy - u * 6, u * 22, u * 16)
      c.globalCompositeOperation = 'source-over'

      for (const p of pines) {
        if (p.far) continue
        if (Math.abs(p.x - CABIN_X) < 0.07) continue
        pine(c, p.x * W, ground(p.x) * H + H * 0.03, H * 0.3 * p.s, 0.035, 0.42)
      }
      sprite = s
      sw = W
      sh = H
    }

    return {
      draw(c, W, H, t, dt) {
        if (!sprite || sw !== W || sh !== H) paint(W, H)
        gust = Math.max(0, gust - dt / 4)
        flare = Math.max(0, flare - dt / 2.5)
        c.globalCompositeOperation = 'source-over'
        c.drawImage(sprite!, 0, 0)

        const u = H * 0.013
        const cx = CABIN_X * W
        const cy = ground(CABIN_X) * H + u * 0.6
        // the lit window, flickering like a fire inside
        const f = 0.82 + 0.1 * Math.sin(t * 5.3) + 0.06 * Math.sin(t * 11.7) + flare * 0.3
        c.fillStyle = lum(f, 1)
        c.fillRect(Math.floor(cx - u * 4.6), Math.floor(cy - u * 3.4), Math.max(1, Math.round(u * 2.2)), Math.max(1, Math.round(u * 1.8)))

        // chimney smoke
        c.globalCompositeOperation = 'lighter'
        const wind = 0.25 + 0.2 * Math.sin(t * 0.13) + gust * 1.6
        for (const s of smoke) {
          s.age += dt / 9
          if (s.age > 1) s.age -= 1
          const a = s.age
          const x = cx + u * 3.4 + a * u * 14 * wind + Math.sin(t * 0.8 + s.p) * u * a * 1.5
          const y = cy - u * 10.6 - a * u * 16
          const r = u * (0.8 + a * 3.2)
          c.fillStyle = lum(0.07 * (1 - a))
          c.beginPath()
          c.arc(x, y, r, 0, TAU)
          c.fill()
        }

        // snow in three depths
        for (const fl of flakes) {
          const depth = 0.35 + fl.z * 0.65
          fl.y += dt * (0.02 + 0.045 * depth)
          fl.x += dt * (0.006 * Math.sin(t * 0.7 + fl.p) + 0.03 * wind * depth)
          if (fl.y > 1.02) { fl.y -= 1.04; fl.x = Math.random() }
          if (fl.x > 1.02) fl.x -= 1.04
          if (fl.x < -0.02) fl.x += 1.04
          const size = fl.z > 0.85 ? 2 : 1
          c.fillStyle = lum(0.18 + 0.55 * depth * depth)
          c.fillRect(Math.floor(fl.x * W), Math.floor(fl.y * H), size, size)
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') flare = 1
        else gust = 1
      }
    }
  }
}

/* =============================== Orbit =============================== */

const orbit: SceneDef = {
  id: 'orbit',
  label: 'Orbit',
  blurb: 'A ringed world and its moon',
  ramp: ['#040309', '#0e0b1c', '#271e40', '#7b6ba3', '#f6efff'],
  accent: '#ffcf7a',
  mode: 'mono',
  theme: 'amethyst',
  create() {
    const rnd = mulberry32(17)
    const stars = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd(), z: rnd(), p: rnd() * TAU }))
    const TILT = -0.32
    let sky: HTMLCanvasElement | null = null
    let world: HTMLCanvasElement | null = null
    let sw = 0
    let sh = 0
    let moonA = 2.2
    let streak: { x: number; y: number; vx: number; vy: number; life: number } | null = null
    let nextStreak = 6

    const geo = (W: number, H: number) => {
      const R = H * 0.34
      return { R, cx: W - Math.min(W * 0.3, H * 0.78), cy: H * 0.66, rx: R * 2.15, ry: R * 0.44 }
    }

    // light of the rings by radius (in planet radii), with the dark gap
    const ringL = (r: number) => {
      if (r < 1.32 || r > 2.15) return 0
      if (r > 1.72 && r < 1.79) return 0.03
      const band = 0.5 + 0.5 * Math.sin(r * 41)
      const body = r < 1.72 ? 0.5 + 0.16 * band : 0.34 + 0.1 * band
      return body * (r > 2.0 ? (2.15 - r) / 0.15 : 1)
    }

    function rings(c: CanvasRenderingContext2D, g: ReturnType<typeof geo>, front: boolean) {
      c.save()
      c.translate(g.cx, g.cy)
      c.rotate(TILT)
      c.scale(1, g.ry / g.rx)
      const steps = Math.max(12, Math.round(g.R * 0.9))
      for (let i = 0; i < steps; i++) {
        const r = 1.3 + (i / steps) * 0.88
        const l = ringL(r)
        if (l <= 0) continue
        c.strokeStyle = lum(l)
        c.lineWidth = ((0.88 / steps) * g.R * 1.3)
        c.beginPath()
        if (front) c.arc(0, 0, r * g.R, 0, Math.PI)
        else c.arc(0, 0, r * g.R, Math.PI, TAU)
        c.stroke()
      }
      c.restore()
    }

    function paint(W: number, H: number) {
      const g = geo(W, H)
      // backdrop: deep gradient and two soft nebula clouds
      const s = sky ?? document.createElement('canvas')
      s.width = W
      s.height = H
      let c = s.getContext('2d')!
      const bg = c.createLinearGradient(0, 0, W, H)
      bg.addColorStop(0, lum(0.025))
      bg.addColorStop(1, lum(0.06))
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.globalCompositeOperation = 'lighter'
      for (const [x, y, r, l] of [[0.22, 0.3, 0.55, 0.1], [0.45, 0.12, 0.35, 0.07], [0.1, 0.75, 0.4, 0.06]]) {
        const n = c.createRadialGradient(W * x, H * y, 0, W * x, H * y, H * r)
        n.addColorStop(0, lum(l))
        n.addColorStop(1, lum(0, 0, 0))
        c.fillStyle = n
        c.fillRect(0, 0, W, H)
      }
      c.globalCompositeOperation = 'source-over'
      sky = s

      // the planet between the back and front halves of its rings
      const w = world ?? document.createElement('canvas')
      w.width = W
      w.height = H
      c = w.getContext('2d')!
      c.clearRect(0, 0, W, H)
      rings(c, g, false)
      c.save()
      c.beginPath()
      c.arc(g.cx, g.cy, g.R, 0, TAU)
      c.clip()
      c.fillStyle = lum(0.22)
      c.fillRect(g.cx - g.R, g.cy - g.R, g.R * 2, g.R * 2)
      // cloud bands, tilted with the rings
      c.translate(g.cx, g.cy)
      c.rotate(TILT)
      const bands = 14
      for (let i = 0; i < bands; i++) {
        const y = -g.R + (i / bands) * g.R * 2
        const l = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(i * 2.7 + 1)) + (i % 3 === 0 ? 0.08 : 0)
        c.fillStyle = lum(l)
        c.fillRect(-g.R * 1.2, y, g.R * 2.4, (g.R * 2) / bands + 0.5)
      }
      c.rotate(-TILT)
      c.translate(-g.cx, -g.cy)
      // sunlit from the upper left, night side falling to black
      c.globalCompositeOperation = 'lighter'
      const lit = c.createRadialGradient(g.cx - g.R * 0.5, g.cy - g.R * 0.55, 0, g.cx - g.R * 0.5, g.cy - g.R * 0.55, g.R * 1.3)
      lit.addColorStop(0, lum(0.42))
      lit.addColorStop(1, lum(0, 0, 0))
      c.fillStyle = lit
      c.fillRect(g.cx - g.R, g.cy - g.R, g.R * 2, g.R * 2)
      c.globalCompositeOperation = 'source-over'
      const night = c.createLinearGradient(g.cx - g.R * 0.7, g.cy - g.R * 0.7, g.cx + g.R * 0.6, g.cy + g.R * 0.6)
      night.addColorStop(0, 'rgba(0,0,0,0)')
      night.addColorStop(0.55, 'rgba(0,0,0,0.25)')
      night.addColorStop(0.82, 'rgba(0,0,0,0.85)')
      night.addColorStop(1, 'rgba(0,0,0,0.97)')
      c.fillStyle = night
      c.fillRect(g.cx - g.R, g.cy - g.R, g.R * 2, g.R * 2)
      // the rings' shadow across the globe
      c.translate(g.cx, g.cy)
      c.rotate(TILT)
      c.fillStyle = 'rgba(0,0,0,0.55)'
      c.fillRect(-g.R * 1.2, -g.R * 0.22, g.R * 2.4, g.R * 0.1)
      c.restore()
      // thin bright limb on the day side
      c.strokeStyle = lum(0.7)
      c.lineWidth = 1
      c.beginPath()
      c.arc(g.cx, g.cy, g.R - 0.5, Math.PI * 0.95, Math.PI * 1.62)
      c.stroke()
      rings(c, g, true)
      world = w
      sw = W
      sh = H
    }

    function moon(c: CanvasRenderingContext2D, g: ReturnType<typeof geo>) {
      const ox = Math.cos(moonA) * g.R * 2.7
      const oy = Math.sin(moonA) * g.R * 0.62
      const x = g.cx + ox * Math.cos(TILT) - oy * Math.sin(TILT)
      const y = g.cy + ox * Math.sin(TILT) + oy * Math.cos(TILT)
      const r = Math.max(2, g.R * 0.09)
      c.fillStyle = lum(0.1)
      c.beginPath()
      c.arc(x, y, r, 0, TAU)
      c.fill()
      c.fillStyle = lum(0.78)
      c.beginPath() // lit crescent, facing the sun
      c.arc(x, y, r, Math.PI * 0.7, Math.PI * 1.8)
      c.arc(x + r * 0.35, y + r * 0.3, r * 0.85, Math.PI * 1.8, Math.PI * 0.7, true)
      c.fill()
    }

    return {
      draw(c, W, H, t, dt) {
        if (!sky || sw !== W || sh !== H) paint(W, H)
        const g = geo(W, H)
        c.globalCompositeOperation = 'source-over'
        c.drawImage(sky!, 0, 0)

        // stars drifting with a little parallax
        c.globalCompositeOperation = 'lighter'
        for (const s of stars) {
          s.x -= dt * 0.0012 * (0.3 + s.z)
          if (s.x < 0) s.x += 1
          const b = (0.12 + 0.5 * s.z * s.z) * (0.75 + 0.25 * Math.sin(t * (1 + s.z * 2) + s.p))
          c.fillStyle = lum(b)
          c.fillRect(Math.floor(s.x * W), Math.floor(s.y * H), 1, 1)
        }
        c.globalCompositeOperation = 'source-over'

        moonA += dt * 0.035
        const behind = Math.sin(moonA) < 0
        if (behind) moon(c, g)
        c.drawImage(world!, 0, 0)
        if (!behind) moon(c, g)

        // now and then a shooting star
        nextStreak -= dt
        if (!streak && nextStreak <= 0) {
          streak = { x: 0.1 + Math.random() * 0.5, y: Math.random() * 0.3, vx: 0.32, vy: 0.12, life: 1 }
          nextStreak = 10 + Math.random() * 14
        }
        if (streak) {
          streak.x += streak.vx * dt
          streak.y += streak.vy * dt
          streak.life -= dt * 0.9
          if (streak.life <= 0) streak = null
          else {
            const hx = streak.x * W
            const hy = streak.y * H
            c.globalCompositeOperation = 'lighter'
            for (let i = 1; i < 18; i++) {
              c.fillStyle = lum(0.5 * streak.life * (1 - i / 18))
              c.fillRect(Math.floor(hx - i * streak.vx * 6), Math.floor(hy - i * streak.vy * 6), 1, 1)
            }
            c.globalCompositeOperation = 'source-over'
            c.fillStyle = lum(streak.life, 1)
            c.fillRect(Math.floor(hx), Math.floor(hy), 1, 1)
          }
        }
      },
      event() {
        nextStreak = 0
        streak = null
      }
    }
  }
}

export const EXTRA_SCENES: SceneDef[] = [snowfall, orbit]
