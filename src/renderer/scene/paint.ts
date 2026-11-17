// Small helpers shared by every scene painter.

export const TAU = Math.PI * 2

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** light (0..1) in red, accent (0..1) in green */
export function lum(l: number, a = 0, alpha = 1): string {
  return `rgba(${Math.round(clamp01(l) * 255)},${Math.round(clamp01(a) * 255)},0,${alpha})`
}

/** small seeded random generator, so every scene starts the same way */
export function mulberry32(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** shortest signed angle from a to b */
export function angleTo(a: number, b: number): number {
  const d = b - a
  return Math.atan2(Math.sin(d), Math.cos(d))
}
