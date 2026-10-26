// Pixel-art engine: bakes ASCII sprite definitions into per-pixel colours,
// adding an automatic 1px outline and top-left "block lighting" bevel so every
// mascot and icon shares one consistent, Minecraft-like light source.
// No imports — this file is also loaded directly by node for preview renders.

export interface SpriteDef {
  rows: string[]
  pal: Record<string, string>
  /** auto outline colour drawn around every filled pixel (4-neighbour) */
  outline?: string
  /** palette keys that receive an automatic top-left highlight / bottom-right shade */
  bevel?: string
  hi?: number
  lo?: number
}

export interface Baked {
  w: number
  h: number
  px: (string | null)[]
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a)
  const [r2, g2, b2] = hexToRgb(b)
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t)
}

export function bake(def: SpriteDef, override?: Record<string, string>): Baked {
  const pal = override ? { ...def.pal, ...override } : def.pal
  const h = def.rows.length
  const w = def.rows.reduce((m, r) => Math.max(m, r.length), 0)
  const key = (x: number, y: number): string | null => {
    if (x < 0 || y < 0 || x >= w || y >= h) return null
    const c = def.rows[y][x]
    return c && c !== '.' && c !== ' ' ? c : null
  }
  const bevel = def.bevel || ''
  const hi = def.hi ?? 0.34
  const lo = def.lo ?? 0.3
  const px: (string | null)[] = new Array(w * h).fill(null)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = key(x, y)
      if (!k) {
        if (def.outline && (key(x - 1, y) || key(x + 1, y) || key(x, y - 1) || key(x, y + 1))) {
          px[y * w + x] = def.outline
        }
        continue
      }
      const base = pal[k] ?? '#ff00ff'
      if (bevel.includes(k)) {
        const up = key(x, y - 1) !== k
        const left = key(x - 1, y) !== k
        const down = key(x, y + 1) !== k
        const right = key(x + 1, y) !== k
        const upE = up && key(x, y - 1) === null
        const leftE = left && key(x - 1, y) === null
        const downE = down && key(x, y + 1) === null
        const rightE = right && key(x + 1, y) === null
        if (upE || (leftE && !downE)) px[y * w + x] = mix(base, '#ffffff', hi)
        else if (downE || rightE) px[y * w + x] = mix(base, '#000000', lo)
        else px[y * w + x] = base
      } else {
        px[y * w + x] = base
      }
    }
  }
  return { w, h, px }
}

/** Merge horizontal runs of equal colour into one SVG path per colour. */
export function toPaths(b: Baked): { color: string; d: string }[] {
  const byColor = new Map<string, string[]>()
  for (let y = 0; y < b.h; y++) {
    let x = 0
    while (x < b.w) {
      const c = b.px[y * b.w + x]
      if (!c) { x++; continue }
      let len = 1
      while (x + len < b.w && b.px[y * b.w + x + len] === c) len++
      if (!byColor.has(c)) byColor.set(c, [])
      byColor.get(c)!.push(`M${x} ${y}h${len}v1h-${len}z`)
      x += len
    }
  }
  return [...byColor.entries()].map(([color, parts]) => ({ color, d: parts.join('') }))
}

/** Mono icon rows ('#' = ink) → a single path. */
export function iconPath(rows: string[]): { w: number; h: number; d: string } {
  const parts: string[] = []
  const h = rows.length
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0)
  for (let y = 0; y < h; y++) {
    let x = 0
    const r = rows[y]
    while (x < r.length) {
      if (r[x] !== '#') { x++; continue }
      let len = 1
      while (x + len < r.length && r[x + len] === '#') len++
      parts.push(`M${x} ${y}h${len}v1h-${len}z`)
      x += len
    }
  }
  return { w, h, d: parts.join('') }
}

/** Stable small hash for colouring custom commands. */
export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255)
}
