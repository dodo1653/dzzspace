import { invoke } from '@tauri-apps/api/core'
import { listen, UnlistenFn } from '@tauri-apps/api/event'

function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

let initDone = false

export function initTauriDzz() {
  if (initDone) return
  if (!isTauri()) return
  initDone = true

  window.dzz = {
    platform: navigator.platform.includes('Win') ? 'win32' : navigator.platform.includes('Mac') ? 'darwin' : 'linux',

    window: {
      minimize: () => { invoke('window_minimize') },
      maximize: () => { invoke('window_maximize') },
      close: () => { invoke('window_close') },
      isMaximized: () => invoke<boolean>('window_is_maximized'),
    },

    dialog: {
      selectDirectory: () => invoke<string | null>('select_directory'),
    },

    pty: {
      create: (options) => invoke<string>('pty_create', { cwd: options.cwd, cols: options.cols, rows: options.rows }),
      startRead: (id) => invoke('pty_start_read', { id }),
      write: (id, data) => invoke('pty_write', { id, data }),
      resize: (id, cols, rows) => invoke('pty_resize', { id, cols, rows }),
      destroy: (id) => invoke('pty_destroy', { id }),
      exists: (id) => invoke<boolean>('pty_exists', { id }),
      onData: (id, callback) => {
        return listen<string>(`pty:data:${id}`, (event) => { callback(event.payload) })
      },
      onExit: (id, callback) => {
        return listen<number>(`pty:exit:${id}`, (event) => { callback(event.payload) })
      },
      getCwd: (id) => invoke<string>('pty_cwd_cmd', { id }),
    },

    store: {
      get: (key) => invoke<unknown>('store_get', { key }),
      set: (key, value) => invoke('store_set', { key, value }),
    },
  }
}
