// Two far-off places: a lighthouse on a sea cliff and a desert caravan.
// Same contract as scenes.ts: paint light in red and accent in green at cell
// resolution, positions in "H units". Static parts are painted once into a
// sprite; a frame is a drawImage plus whatever moves.

import type { SceneDef } from './scenes'
import { TAU, lum, mulberry32 } from './paint'

/* ============================= Lighthouse ============================ */

const lighthouse: SceneDef = {
  id: 'lighthouse',
  label: 'Lighthouse',
  blurb: 'A beam sweeping a night sea',
  ramp: ['#04060a', '#0b1219', '#1b2a36', '#6c8592', '#f1f5f2'],
  accent: '#ffd27a',
  mode: 'mono',
  theme: 'glacier',
  create() {
    const rnd = mulberry32(5)
    const HZ = 0.6
    const stars = Array.from({ length: 120 }, () => ({ x: rnd(), y: rnd() * HZ * 0.8, b: 0.1 + rnd() * 0.35, p: rnd() * TAU }))
    const glints = Array.from({ length: 160 }, () => ({ x: rnd(), y: HZ + rnd() * (1 - HZ), w: 2 + rnd() * 6, p: rnd() * TAU, v: 0.3 + rnd() * 0.7 }))
    const foam = Array.from({ length: 60 }, () => ({ a: rnd(), p: rnd() * TAU }))
    let sprite: HTMLCanvasElement | null = null
    let sw = 0
    let sh = 0
    let flare = 0
    let beamSpeed = 1
    let ang = 0.6
    const LX = 0.15 // lighthouse x, fraction of the width
    const MOON = 0.74 // moon x, fraction of the width
    const TOP = 0.22 // top of the tower, fraction of the height
    const BASE = 0.36 // cliff top
    // the cliff's right edge (in px) at a height fraction y
    const cliffX = (W: number, H: number, y: number) =>
      Math.min(W * 0.5, H * (0.36 + 0.22 * Math.max(0, y - BASE) + 0.035 * Math.sin(y * 17) + 0.012 * Math.sin(y * 61)))

    function paint(W: number, H: number) {
      const s = sprite ?? document.createElement('canvas')
      s.width = W
      s.height = H
      const c = s.getContext('2d')!
      const sky = c.createLinearGradient(0, 0, 0, HZ * H)
      sky.addColorStop(0, lum(0.04))
      sky.addColorStop(1, lum(0.2))
      c.fillStyle = sky
      c.fillRect(0, 0, W, HZ * H)
      c.globalCompositeOperation = 'lighter'
      // a veiled moon, and the cloud banks it lights from behind
      const mx = W * MOON
      const my = H * 0.17
      const halo = c.createRadialGradient(mx, my, 0, mx, my, H * 0.35)
      halo.addColorStop(0, lum(0.22))
      halo.addColorStop(1, lum(0, 0, 0))
      c.fillStyle = halo
      c.fillRect(0, 0, W, HZ * H)
      for (let i = 0; i < 5; i++) {
        const y = H * (0.1 + i * 0.085)
        const band = c.createLinearGradient(mx - W * 0.5, 0, mx + W * 0.5, 0)
        band.addColorStop(0, lum(0.02))
        band.addColorStop(0.5, lum(0.09 - i * 0.012))
        band.addColorStop(1, lum(0.02))
        c.fillStyle = band
        c.fillRect(0, Math.floor(y), W, Math.max(1, Math.floor(H * (0.02 + 0.006 * Math.sin(i * 3)))))
      }
      c.globalCompositeOperation = 'source-over'
      c.fillStyle = lum(0.8)
      c.beginPath()
      c.arc(mx, my, H * 0.035, 0, TAU)
      c.fill()
      const sea = c.createLinearGradient(0, HZ * H, 0, H)
      sea.addColorStop(0, lum(0.24))
      sea.addColorStop(1, lum(0.06))
      c.fillStyle = sea
      c.fillRect(0, HZ * H, W, H - HZ * H)

      c.fillStyle = lum(0.045) // the cliff
      c.beginPath()
      c.moveTo(0, H)
      for (let y = H; y >= H * BASE; y--) c.lineTo(cliffX(W, H, y / H), y)
      c.lineTo(0, H * BASE)
      c.closePath()
      c.fill()
      c.fillStyle = lum(0.3) // its seaward face catching the moon
      for (let y = Math.ceil(H * BASE); y < H; y++) {
        const x = cliffX(W, H, y / H)
        c.fillRect(Math.floor(x - 2), y, 2, 1)
      }
      c.fillStyle = lum(0.14) // grass lip catching a little light
      c.fillRect(0, Math.floor(H * BASE), Math.floor(cliffX(W, H, BASE)), Math.max(1, Math.round(H * 0.006)))

      // the tower: tapering, banded
      const u = H * 0.01
      const bx = LX * W
      const t0 = H * TOP
      const baseY = H * BASE
      for (let y = Math.floor(t0); y < baseY; y++) {
        const f = (y - t0) / (baseY - t0)
        c.fillStyle = lum(Math.floor(f * 5) % 2 === 1 ? 0.36 : 0.72)
        const h = u * (2.2 + 1.4 * f)
        c.fillRect(Math.floor(bx - h), y, Math.ceil(h * 2), 1)
      }
      c.fillStyle = lum(0.4) // gallery, lantern room roof
      c.fillRect(Math.floor(bx - u * 3.2), Math.floor(t0 - u * 0.8), Math.ceil(u * 6.4), Math.ceil(u * 0.8))
      c.fillRect(Math.floor(bx - u * 1.9), Math.floor(t0 - u * 4.2), Math.ceil(u * 3.8), Math.ceil(u * 0.6))
      c.beginPath()
      c.moveTo(bx - u * 2.2, t0 - u * 4.2)
      c.lineTo(bx, t0 - u * 6.2)
      c.lineTo(bx + u * 2.2, t0 - u * 4.2)
      c.closePath()
      c.fill()
      c.fillStyle = lum(0.16) // keeper's cottage
      c.fillRect(Math.floor(bx + u * 4), Math.floor(baseY - u * 3.5), Math.ceil(u * 7), Math.ceil(u * 3.5))
      c.beginPath()
      c.moveTo(bx + u * 3.4, baseY - u * 3.5)
      c.lineTo(bx + u * 7.5, baseY - u * 6)
      c.lineTo(bx + u * 11.6, baseY - u * 3.5)
      c.closePath()
      c.fill()
      sprite = s
      sw = W
      sh = H
    }

    return {
      draw(c, W, H, t, dt) {
        if (!sprite || sw !== W || sh !== H) paint(W, H)
        flare = Math.max(0, flare - dt / 2)
        beamSpeed += (1 - beamSpeed) * Math.min(1, dt * 0.4)
        ang += dt * 0.55 * beamSpeed
        c.globalCompositeOperation = 'source-over'
        c.drawImage(sprite!, 0, 0)
        const u = H * 0.01
        const lx = LX * W
        const ly = H * TOP - u * 2.4

        c.globalCompositeOperation = 'lighter'
        for (const s of stars) {
          c.fillStyle = lum(s.b * (0.6 + 0.4 * Math.sin(t * 1.1 + s.p)))
          c.fillRect(Math.floor(s.x * W), Math.floor(s.y * H), 1, 1)
        }

        // the beam: a wedge whose reach follows how far it has turned
        const side = Math.cos(ang)
        const toward = Math.sin(ang)
        const reach = W * (0.15 + 0.85 * Math.abs(side))
        const dir = side >= 0 ? 1 : -1
        const spread = H * (0.07 + 0.1 * (1 - Math.abs(side)))
        const strength = (0.16 + 0.2 * Math.max(0, toward) + 0.08 * Math.abs(side)) * (1 + flare)
        // nested wedges, brightest along the axis, fading with distance
        const ex = lx + dir * reach
        const steps = 6
        for (let j = 1; j <= steps; j++) {
          const w = j / steps
          const g = c.createLinearGradient(lx, ly, ex, ly)
          g.addColorStop(0, lum((strength / steps) * 3))
          g.addColorStop(1, lum(0, 0, 0))
          c.fillStyle = g
          c.beginPath()
          c.moveTo(lx, ly)
          c.lineTo(ex, ly - spread * w * 0.7)
          c.lineTo(ex, ly + spread * w)
          c.closePath()
          c.fill()
        }
        const seaY = HZ * H // its path on the water
        const wx = lx + dir * reach * 0.75
        for (let i = 0; i < 6; i++) {
          c.fillStyle = lum(strength * 0.5 * (1 - i / 6))
          c.fillRect(Math.floor(wx - reach * 0.12 * (1 + i * 0.3)), Math.floor(seaY + i * 2 + 1), Math.floor(reach * 0.24 * (1 + i * 0.3)), 1)
        }
        const face = Math.max(0, toward) ** 6 // lamp glow when it faces us
        if (face > 0.02) {
          const g = c.createRadialGradient(lx, ly, 0, lx, ly, H * 0.2)
          g.addColorStop(0, lum(0.5 * face))
          g.addColorStop(1, lum(0, 0, 0))
          c.fillStyle = g
          c.fillRect(lx - H * 0.2, ly - H * 0.2, H * 0.4, H * 0.4)
        }

        for (const g of glints) { // glints riding the swell
          g.x -= dt * 0.004 * g.v
          if (g.x < -0.02) g.x += 1.04
          const depth = (g.y - HZ) / (1 - HZ)
          const path = Math.max(0, 1 - Math.abs(g.x - MOON) * 6) // the moon's road on the water
          c.fillStyle = lum(0.08 + (0.2 * depth + 0.45 * path) * (0.5 + 0.5 * Math.sin(t * 1.4 * g.v + g.p)))
          c.fillRect(Math.floor(g.x * W), Math.floor(g.y * H), Math.max(1, Math.floor(g.w * (0.5 + depth))), 1)
        }
        for (const f of foam) { // surf at the cliff foot
          const y = HZ + f.a * (1 - HZ)
          const x = cliffX(W, H, y) + Math.sin(t * 1.6 + f.p) * u * 1.4 + u
          c.fillStyle = lum(0.12 + 0.2 * Math.max(0, Math.sin(t * 0.9 + f.p)))
          c.fillRect(Math.floor(x), Math.floor(y * H), 2, 1)
        }

        c.globalCompositeOperation = 'source-over' // the lamp
        c.fillStyle = lum(0.75 + 0.25 * face + flare * 0.2, 1)
        c.fillRect(Math.floor(lx - u * 1.3), Math.floor(ly - u * 0.9), Math.max(1, Math.round(u * 2.6)), Math.max(1, Math.round(u * 1.8)))
      },
      event(e) {
        if (e === 'bell') flare = 1
        else beamSpeed = 3.5
      }
    }
  }
}

/* ================================ Dunes ============================== */

const dunes: SceneDef = {
  id: 'dunes',
  label: 'Dunes',
  blurb: 'A caravan crossing under the moon',
  ramp: ['#070506', '#1a1210', '#3b291e', '#a27c57', '#f7e8ca'],
  accent: '#ffb85a',
  mode: 'mono',
  theme: 'ember',
  create() {
    const rnd = mulberry32(33)
    const stars = Array.from({ length: 200 }, () => ({ x: rnd(), y: rnd() * 0.6, b: 0.08 + rnd() * 0.4, p: rnd() * TAU }))
    const sand = Array.from({ length: 140 }, () => ({ x: rnd(), y: 0.6 + rnd() * 0.4, v: 0.5 + rnd(), p: rnd() * TAU }))
    let sprite: HTMLCanvasElement | null = null
    let sw = 0
    let sh = 0
    let pos = 0.15
    let gust = 0
    let streak: { x: number; y: number; life: number } | null = null
    // the ridge the caravan walks along
    const ridgeY = (x: number) => 0.7 - 0.05 * Math.sin(x * 3.2 + 0.4) - 0.02 * Math.sin(x * 8.1)
    const far = [
      { y: 0.58, a: 0.04, f: 2.1, o: 1, l: 0.13 },
      { y: 0.64, a: 0.05, f: 3.7, o: 2.5, l: 0.19 }
    ]

    // a dune: shaded body, with the moonlit face picked out along the crest
    function dune(c: CanvasRenderingContext2D, W: number, H: number, yf: (x: number) => number, lit: number, shade: number) {
      c.fillStyle = lum(shade)
      c.beginPath()
      c.moveTo(0, H)
      for (let x = 0; x <= W; x++) c.lineTo(x, yf(x / W) * H)
      c.lineTo(W, H)
      c.closePath()
      c.fill()
      c.fillStyle = lum(lit)
      for (let x = 0; x <= W; x++) {
        const y = yf(x / W) * H
        const slope = yf((x + 1) / W) * H - y
        if (slope > 0) c.fillRect(x, Math.floor(y), 1, Math.max(1, Math.floor(H * 0.06 * Math.min(1, slope * 2))))
      }
    }

    function paint(W: number, H: number) {
      const s = sprite ?? document.createElement('canvas')
      s.width = W
      s.height = H
      const c = s.getContext('2d')!
      const sky = c.createLinearGradient(0, 0, 0, H * 0.7)
      sky.addColorStop(0, lum(0.03))
      sky.addColorStop(1, lum(0.2))
      c.fillStyle = sky
      c.fillRect(0, 0, W, H)
      const mx = W * 0.68 // a big low moon
      const my = H * 0.36
      const mr = H * 0.09
      c.globalCompositeOperation = 'lighter'
      const halo = c.createRadialGradient(mx, my, mr, mx, my, mr * 4)
      halo.addColorStop(0, lum(0.2))
      halo.addColorStop(1, lum(0, 0, 0))
      c.fillStyle = halo
      c.fillRect(0, 0, W, H)
      c.globalCompositeOperation = 'source-over'
      c.fillStyle = lum(0.78)
      c.beginPath()
      c.arc(mx, my, mr, 0, TAU)
      c.fill()
      for (const L of far) dune(c, W, H, (x) => L.y - L.a * Math.sin(x * L.f + L.o) - 0.015 * Math.sin(x * 11 + L.o), L.l + 0.14, L.l)
      dune(c, W, H, ridgeY, 0.52, 0.27)
      dune(c, W, H, (x) => 0.86 - 0.04 * Math.sin(x * 2.3 + 2) - 0.012 * Math.sin(x * 9), 0.4, 0.15)
      sprite = s
      sw = W
      sh = H
    }

    function camel(c: CanvasRenderingContext2D, x: number, y: number, u: number, step: number, lantern: number) {
      c.fillStyle = lum(0.03)
      const leg = (dx: number, ph: number) => {
        const swing = Math.sin(step + ph) * u * 0.9
        c.fillRect(Math.floor(x + dx * u + swing), Math.floor(y - u * 3), Math.max(1, Math.round(u * 0.45)), Math.ceil(u * 3))
      }
      leg(-2.2, 0)
      leg(-1.5, Math.PI)
      leg(1.5, Math.PI * 0.5)
      leg(2.2, Math.PI * 1.5)
      c.beginPath() // body and hump
      c.ellipse(x, y - u * 3.6, u * 3, u * 1.2, 0, 0, TAU)
      c.fill()
      c.beginPath()
      c.ellipse(x - u * 0.2, y - u * 4.6, u * 1.6, u * 1.1, 0, 0, TAU)
      c.fill()
      const bob = Math.sin(step * 2) * u * 0.25 // neck and head
      c.beginPath()
      c.moveTo(x + u * 2.4, y - u * 4)
      c.lineTo(x + u * 3.8, y - u * 6 + bob)
      c.lineTo(x + u * 5, y - u * 6 + bob)
      c.lineTo(x + u * 5, y - u * 5.3 + bob)
      c.lineTo(x + u * 3.9, y - u * 5.2 + bob)
      c.lineTo(x + u * 3, y - u * 3.2)
      c.closePath()
      c.fill()
      c.fillRect(Math.floor(x - u * 0.6), Math.floor(y - u * 7.2), Math.ceil(u * 1.2), Math.ceil(u * 1.8)) // rider
      c.beginPath()
      c.arc(x, y - u * 7.7, u * 0.6, 0, TAU)
      c.fill()
      if (lantern > 0) {
        c.fillStyle = lum(lantern, 1)
        c.fillRect(Math.floor(x + u * 1), Math.floor(y - u * 6.4), Math.max(1, Math.round(u * 0.6)), Math.max(1, Math.round(u * 0.8)))
      }
    }

    return {
      draw(c, W, H, t, dt) {
        if (!sprite || sw !== W || sh !== H) paint(W, H)
        gust = Math.max(0, gust - dt / 4)
        c.globalCompositeOperation = 'source-over'
        c.drawImage(sprite!, 0, 0)

        c.globalCompositeOperation = 'lighter'
        for (const s of stars) {
          c.fillStyle = lum(s.b * (0.6 + 0.4 * Math.sin(t * 1.2 + s.p)))
          c.fillRect(Math.floor(s.x * W), Math.floor(s.y * H), 1, 1)
        }
        c.globalCompositeOperation = 'source-over'

        // the caravan walks the ridge, left to right, and comes round again
        pos += dt * 0.006
        if (pos > 1.25) pos = -0.25
        const u = Math.max(1, H * 0.011)
        for (let i = 0; i < 4; i++) {
          const xf = pos - (i * u * 11) / W
          if (xf < -0.05 || xf > 1.05) continue
          camel(c, xf * W, ridgeY(xf) * H + u * 0.4, u, t * 2.6 + i * 1.3, i === 0 ? 0.85 + 0.15 * Math.sin(t * 6) : 0)
        }

        // wind lifting sand off the crests
        c.globalCompositeOperation = 'lighter'
        const wind = 0.3 + 0.15 * Math.sin(t * 0.2) + gust * 1.5
        for (const g of sand) {
          g.x += dt * 0.03 * wind * g.v
          if (g.x > 1.02) { g.x -= 1.04; g.y = 0.6 + Math.random() * 0.4 }
          c.fillStyle = lum(0.05 + 0.08 * g.v * (0.5 + 0.5 * Math.sin(t * 3 + g.p)))
          c.fillRect(Math.floor(g.x * W), Math.floor(g.y * H + Math.sin(t * 2 + g.p) * 1.5), Math.max(1, Math.round(2 * wind * g.v)), 1)
        }

        if (streak) { // a shooting star
          streak.x += dt * 0.3
          streak.y += dt * 0.1
          streak.life -= dt * 0.9
          if (streak.life <= 0) streak = null
          else {
            for (let i = 0; i < 16; i++) {
              c.fillStyle = lum(0.45 * streak.life * (1 - i / 16))
              c.fillRect(Math.floor(streak.x * W - i * 2), Math.floor(streak.y * H - i * 0.7), 1, 1)
            }
          }
        }
        c.globalCompositeOperation = 'source-over'
      },
      event(e) {
        if (e === 'bell') streak = { x: 0.1 + Math.random() * 0.4, y: 0.05 + Math.random() * 0.15, life: 1 }
        else gust = 1
      }
    }
  }
}

export const FAR_SCENES: SceneDef[] = [lighthouse, dunes]
