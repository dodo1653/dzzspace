import { create } from 'zustand'
import { setSoundEnabled, setSoundVolume } from '../utils/sound'
import { applyAppearance, DEFAULT_FONT, DEFAULT_THEME } from '../utils/themes'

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
  toggleSound: () => void
  setSoundVolume: (v: number) => void
  setTheme: (id: string) => void
  setUiFont: (id: string) => void
  setFontSize: (size: number) => void
  zoom: (delta: number) => void
  resetZoom: () => void
  toggleSidebar: () => void
}

const PERSISTED = ['fontSize', 'sidebarVisible', 'soundEnabled', 'soundVolume', 'theme', 'uiFont'] as const

export const useSettingsStore = create<SettingsState>((set, get) => ({
  fontSize: FONT_DEFAULT,
  sidebarVisible: true,
  soundEnabled: true,
  soundVolume: 0.7,
  theme: DEFAULT_THEME,
  uiFont: DEFAULT_FONT,
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setSoundVolume: (v) => set({ soundVolume: Math.max(0, Math.min(1, v)) }),
  setTheme: (theme) => set({ theme }),
  setUiFont: (uiFont) => set({ uiFont }),
  setFontSize: (size) => set({ fontSize: Math.max(FONT_MIN, Math.min(FONT_MAX, Math.round(size))) }),
  zoom: (delta) => get().setFontSize(get().fontSize + delta),
  resetZoom: () => set({ fontSize: FONT_DEFAULT }),
  toggleSidebar: () => set((s) => ({ sidebarVisible: !s.sidebarVisible }))
}))

function applyRuntime(s: SettingsState) {
  setSoundEnabled(s.soundEnabled)
  setSoundVolume(s.soundVolume)
  applyAppearance(s.theme, s.uiFont)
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
