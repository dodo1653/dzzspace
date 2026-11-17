import { useSyncExternalStore } from 'react'

// Pixel art only looks crisp when every art-pixel maps to a whole number of
// device pixels. At 125% / 150% Windows scaling a "2px" border is 2.5 device
// pixels and smears. These helpers snap sizes to the device grid and publish
// them as CSS variables so stylesheets can use crisp pixel units too.

let dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
const listeners = new Set<() => void>()
let mql: MediaQueryList | null = null

function snap(cssPx: number, min = 1): number {
  return Math.max(min, Math.round(cssPx * dpr)) / dpr
}

/** device pixels per art-pixel for a desired CSS size per art-pixel */
export function pixelScale(cssPerPixel: number): number {
  return Math.max(1, Math.round(cssPerPixel * dpr))
}

export function getDpr(): number {
  return dpr
}

function publish() {
  const root = document.documentElement.style
  const glyph = Math.max(1, Math.round(1.25 * dpr))
  const glyphL = Math.max(2, Math.round(2 * dpr))
  root.setProperty('--dpr', String(dpr))
  root.setProperty('--u', `${1 / dpr}px`)
  root.setProperty('--px1', `${snap(1)}px`)
  root.setProperty('--px2', `${snap(2, 2)}px`)
  root.setProperty('--px3', `${snap(3, 3)}px`)
  // 8px-grid pixel fonts (Silkscreen / Press Start 2P) at whole device pixels
  root.setProperty('--pf', `${(8 * glyph) / dpr}px`)
  root.setProperty('--pf-l', `${(8 * glyphL) / dpr}px`)
  // Tiny5 (8px grid). Labels: snapped so each font pixel is whole device pixels.
  // Names: a touch larger (about 14.4 css px), snapped to whole device pixels.
  root.setProperty('--pf-small', `${(8 * Math.max(1, Math.round((14 * dpr) / 8))) / dpr}px`)
  root.setProperty('--pf-name', `${Math.round(14.4 * dpr) / dpr}px`)
  // small caps labels in Silkscreen: one device pixel per font pixel, two from 2x up
  root.setProperty('--pf-label', `${(8 * Math.max(1, Math.round(dpr - 0.25))) / dpr}px`)
}

function watch() {
  mql?.removeEventListener('change', onChange)
  mql = window.matchMedia(`(resolution: ${dpr}dppx)`)
  mql.addEventListener('change', onChange)
}

function onChange() {
  dpr = window.devicePixelRatio || 1
  publish()
  watch()
  listeners.forEach((l) => l())
}

export function initPixelUnits() {
  publish()
  watch()
}

export function useDpr(): number {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
    () => dpr
  )
}
