// Under Tauri there is no Electron preload, so this builds the same
// `window.dzz` bridge on top of the Rust commands in src-tauri/src/lib.rs.
// It runs when the module is first evaluated: main.tsx imports it before
// anything else, because the settings and workspace stores read from
// `window.dzz.store` the moment they are imported.

import { invoke } from '@tauri-apps/api/core'
import { listen, UnlistenFn } from '@tauri-apps/api/event'
import { readText, writeText } from '@tauri-apps/plugin-clipboard-manager'
import { openUrl } from '@tauri-apps/plugin-opener'

declare global {
  interface Window {
    __DZZ_ENV__?: { homeDir: string; osBuild: number; version: string }
  }
}

const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/** Electron's listeners unsubscribe synchronously; Tauri's resolve later */
function syncUnlisten(pending: Promise<UnlistenFn>): () => void {
  let off: UnlistenFn | null = null
  let cancelled = false
  pending.then((fn) => (cancelled ? fn() : (off = fn))).catch(() => {})
  return () => {
    cancelled = true
    off?.()
  }
}

/** Electron honours `-webkit-app-region: drag` natively; WebView2 doesn't.
 *  The nearest element that says drag or no-drag decides, as in Electron. */
function installDragRegions() {
  const regionOf = (el: Element | null): string => {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const r = (getComputedStyle(e) as CSSStyleDeclaration & { webkitAppRegion?: string }).webkitAppRegion
      if (r === 'drag' || r === 'no-drag') return r
    }
    return 'none'
  }
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || regionOf(e.target as Element) !== 'drag') return
    e.preventDefault()
    if (e.detail === 2) invoke('window_maximize')
    else invoke('window_start_drag')
  })
}

function install() {
  const env = window.__DZZ_ENV__

  window.dzz = {
    platform: 'win32',
    osBuild: env?.osBuild || undefined,
    homeDir: env?.homeDir,

    clipboard: {
      readText: () => readText().catch(() => ''),
      writeText: (text) => { writeText(text).catch(() => {}) }
    },

    cli: {
      detect: (commands) => invoke<Record<string, boolean>>('cli_detect', { commands })
    },

    window: {
      minimize: () => { invoke('window_minimize') },
      maximize: () => { invoke('window_maximize') },
      close: () => { invoke('window_close') },
      isMaximized: () => invoke<boolean>('window_is_maximized'),
      onMaximized: (callback) => syncUnlisten(listen<boolean>('window:maximized', (e) => callback(e.payload)))
    },

    dialog: {
      selectDirectory: () => invoke<string | null>('select_directory')
    },

    pty: {
      create: (options) => invoke<string>('pty_create', { cwd: options.cwd, cols: options.cols, rows: options.rows }),
      startRead: (id) => invoke('pty_start_read', { id }),
      write: (id, data) => invoke('pty_write', { id, data }),
      resize: (id, cols, rows) => invoke('pty_resize', { id, cols, rows }),
      destroy: (id) => invoke('pty_destroy', { id }),
      exists: (id) => invoke<boolean>('pty_exists', { id }),
      onData: (id, callback) => listen<string>(`pty:data:${id}`, (e) => callback(e.payload)),
      onExit: (id, callback) => listen<number>(`pty:exit:${id}`, (e) => callback(e.payload)),
      getCwd: (id) => invoke<string>('pty_cwd', { id })
    },

    store: {
      get: (key) => invoke<unknown>('store_get', { key }),
      set: (key, value) => invoke('store_set', { key, value })
    }
  }

  // terminal links open in the real browser, never inside the app
  const open = window.open.bind(window)
  window.open = ((url?: string | URL, ...rest: unknown[]) => {
    const href = url ? String(url) : ''
    if (/^https?:\/\//i.test(href)) {
      openUrl(href).catch(() => {})
      return null
    }
    return open(url, ...(rest as [string?, string?]))
  }) as typeof window.open

  // no browser context menu (Back / Reload / Inspect); the app's own still work
  window.addEventListener('contextmenu', (e) => e.preventDefault())

  installDragRegions()
}

if (isTauri) install()

/** kept for older call sites; installing happens on import */
export function initTauriDzz() {}
