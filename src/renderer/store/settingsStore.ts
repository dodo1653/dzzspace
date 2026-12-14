import { create } from 'zustand'
import { setSoundEnabled, setSoundVolume } from '../utils/sound'
import { applyAppearance, DEFAULT_FONT, DEFAULT_THEME } from '../utils/themes'
import type { SceneStyle } from '../scene/engine'

export const FONT_MIN = 9
export const FONT_MAX = 24
export const FONT_DEFAULT = 13

interface SettingsState {
  fontSize: number
  sidebarVisible: boolean
  soundEnabled: boolean
  soundVolume: number
  theme: string
  uiFont: string
  /** bumped when the default interface font changes, to move old saves over once */
  fontRev: number
  /** backdrop scene id, or 'quiet' for none */
  scene: string
  sceneStyle: SceneStyle
  sceneIntensity: number
  /** opacity of the pane surfaces over the scene (0.35..1) */
  paneGlass: number
  /** the picture used by the "Your image" scene, as a small JPEG data URL */
  sceneImage: string
  toggleSound: () => void
  setSoundVolume: (v: number) => void
  setTheme: (id: string) => void
  setUiFont: (id: string) => void
  setScene: (id: string) => void
  setSceneStyle: (style: SceneStyle) => void
  setSceneIntensity: (v: number) => void
  setPaneGlass: (v: number) => void
  setSceneImage: (dataUrl: string) => void
  setFontSize: (size: number) => void
  zoom: (delta: number) => void
  resetZoom: () => void
  toggleSidebar: () => void
}

const PERSISTED = ['fontSize', 'sidebarVisible', 'soundEnabled', 'soundVolume', 'theme', 'uiFont', 'fontRev', 'scene', 'sceneStyle', 'sceneIntensity', 'paneGlass', 'sceneImage'] as const

export const useSettingsStore = create<SettingsState>((set, get) => ({
  fontSize: FONT_DEFAULT,
  sidebarVisible: true,
  soundEnabled: true,
  soundVolume: 0.7,
  theme: DEFAULT_THEME,
  uiFont: DEFAULT_FONT,
  fontRev: 3,
  scene: 'abyss',
  sceneStyle: 'ascii',
  sceneIntensity: 0.7,
  paneGlass: 0.6,
  sceneImage: '',
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setSoundVolume: (v) => set({ soundVolume: Math.max(0, Math.min(1, v)) }),
  setTheme: (theme) => set({ theme }),
  setUiFont: (uiFont) => set({ uiFont }),
  setScene: (scene) => set({ scene }),
  setSceneStyle: (sceneStyle) => set({ sceneStyle }),
  setSceneIntensity: (v) => set({ sceneIntensity: Math.max(0, Math.min(1, v)) }),
  setPaneGlass: (v) => set({ paneGlass: Math.max(0.35, Math.min(1, v)) }),
  setSceneImage: (sceneImage) => set({ sceneImage }),
  setFontSize: (size) => set({ fontSize: Math.max(FONT_MIN, Math.min(FONT_MAX, Math.round(size))) }),
  zoom: (delta) => get().setFontSize(get().fontSize + delta),
  resetZoom: () => set({ fontSize: FONT_DEFAULT }),
  toggleSidebar: () => set((s) => ({ sidebarVisible: !s.sidebarVisible }))
}))

function applyRuntime(s: SettingsState) {
  setSoundEnabled(s.soundEnabled)
  setSoundVolume(s.soundVolume)
  applyAppearance(s.theme, s.uiFont)
  document.documentElement.style.setProperty('--glass', String(s.paneGlass))
}

applyRuntime(useSettingsStore.getState())

let loaded = false

async function load() {
  try {
    const raw = await window.dzz.store.get('settings')
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (parsed && typeof parsed === 'object') {
      const s = parsed as Partial<SettingsState>
      const defaults = useSettingsStore.getState()
      const next: Partial<SettingsState> = {}
      for (const key of PERSISTED) {
        if (typeof s[key] === typeof defaults[key]) (next as Record<string, unknown>)[key] = s[key]
      }
      // 2.4: the pixel font became the default; saves still on the old default move to it once
      if ((s.fontRev ?? 0) < 2 && next.uiFont === 'geist') next.uiFont = DEFAULT_FONT
      // 2.6: scenes default to ASCII; move saves over once (Dots is retired)
      if ((s.fontRev ?? 0) < 3 || next.sceneStyle === 'dots') next.sceneStyle = 'ascii'
      next.fontRev = 3
      useSettingsStore.setState(next)
    }
  } catch {}
  loaded = true
}
load()

let timer: ReturnType<typeof setTimeout> | null = null
useSettingsStore.subscribe((s) => {
  applyRuntime(s)
  if (!loaded) return
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    const out: Record<string, unknown> = {}
    for (const key of PERSISTED) out[key] = s[key]
    window.dzz.store.set('settings', JSON.stringify(out))
  }, 300)
})
