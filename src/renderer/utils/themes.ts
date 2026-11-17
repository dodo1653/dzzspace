export interface ThemeDef {
  id: string
  label: string
  /** accent ramp */
  accent: string
  hi: string
  lo: string
  edge: string
  /** gradient stops used across buttons, tiles, washes */
  gradA: string
  gradB: string
  /** colour quietly mixed into every surface */
  tint: string
}

export const THEMES: ThemeDef[] = [
  { id: 'ember', label: 'Ember', accent: '#d9a46c', hi: '#f0c590', lo: '#8f6640', edge: '#2e1d0d', gradA: '#f0b97e', gradB: '#e0785c', tint: '#d4a373' },
  { id: 'glacier', label: 'Glacier', accent: '#7cc6f2', hi: '#a9dcfa', lo: '#3f7fa8', edge: '#0c2333', gradA: '#86dcf2', gradB: '#7b86f5', tint: '#6fb6e8' },
  { id: 'amethyst', label: 'Amethyst', accent: '#b89cf6', hi: '#d6c6fc', lo: '#6f55b8', edge: '#1e1238', gradA: '#d19af0', gradB: '#7d6cf4', tint: '#a58af0' },
  { id: 'moss', label: 'Moss', accent: '#93d38a', hi: '#bce9b2', lo: '#4f8a4a', edge: '#10240f', gradA: '#b3e07a', gradB: '#3fbfa2', tint: '#86c97e' },
  { id: 'rose', label: 'Rose', accent: '#f292ad', hi: '#f9bccd', lo: '#a64d68', edge: '#33101c', gradA: '#f7a8bc', gradB: '#c27ae0', tint: '#ee8aa8' },
  { id: 'graphite', label: 'Graphite', accent: '#d4d4de', hi: '#f2f2f7', lo: '#7c7c8c', edge: '#17171d', gradA: '#ececf3', gradB: '#8b8ba3', tint: '#b8b8c6' }
]

export interface UiFontDef {
  id: string
  label: string
  family: string
}

export const UI_FONTS: UiFontDef[] = [
  // Pixel: Geist for running text, with names and headings set in Tiny5 (see brand.css)
  { id: 'pixel', label: 'Pixel', family: "'Geist Variable', 'Segoe UI', sans-serif" },
  { id: 'geist', label: 'Geist', family: "'Geist Variable', 'Segoe UI', sans-serif" },
  { id: 'space', label: 'Space Grotesk', family: "'Space Grotesk Variable', 'Segoe UI', sans-serif" },
  { id: 'sora', label: 'Sora', family: "'Sora Variable', 'Segoe UI', sans-serif" },
  { id: 'mono', label: 'JetBrains Mono', family: "'JetBrains Mono', Consolas, monospace" }
]

export const DEFAULT_THEME = 'ember'
export const DEFAULT_FONT = 'pixel'

function rgba(hex: string, a: number): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${a})`
}

export function applyAppearance(themeId: string, fontId: string) {
  const t = THEMES.find((x) => x.id === themeId) ?? THEMES[0]
  const f = UI_FONTS.find((x) => x.id === fontId) ?? UI_FONTS[0]
  const root = document.documentElement
  const s = root.style
  root.dataset.theme = t.id
  root.dataset.uiFont = f.id
  s.setProperty('--gold', t.accent)
  s.setProperty('--gold-hi', t.hi)
  s.setProperty('--gold-lo', t.lo)
  s.setProperty('--gold-edge', t.edge)
  s.setProperty('--grad-a', t.gradA)
  s.setProperty('--grad-b', t.gradB)
  s.setProperty('--tint', t.tint)
  // legacy names used by the welcome screen
  s.setProperty('--accent', t.accent)
  s.setProperty('--accent-bright', t.hi)
  s.setProperty('--accent-dim', rgba(t.accent, 0.35))
  s.setProperty('--accent-glow', rgba(t.accent, 0.1))
  s.setProperty('--selection', rgba(t.accent, 0.24))
  s.setProperty('--font-ui', f.family)
}
