import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react'
import { Terminal, ITheme } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebglAddon } from '@xterm/addon-webgl'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { Unicode11Addon } from '@xterm/addon-unicode11'
import '@xterm/xterm/css/xterm.css'
import { matchShortcut } from '../utils/shortcuts'
import { noteOutput, noteBell } from '../store/activityStore'
import { clipboardRead, clipboardWrite } from '../utils/clipboard'

// Symbols missing from JetBrains Mono fall back to monochrome Windows fonts, not colour emoji
export const TERMINAL_FONT = "'JetBrains Mono', 'Cascadia Mono', 'Segoe UI Symbol', Consolas, monospace"
export const TERMINAL_BG = '#0b0b10'
// xterm paints nothing behind the text: .pane-body is the (translucent) surface
const CLEAR_BG = 'rgba(0, 0, 0, 0)'

const BASE_THEME: ITheme = {
  background: CLEAR_BG,
  foreground: '#e4e3ec',
  cursorAccent: TERMINAL_BG,
  black: '#1d1d26',
  red: '#ec6a88',
  green: '#6fd3a6',
  yellow: '#e2b87a',
  blue: '#7d9cf0',
  magenta: '#c294e0',
  cyan: '#6cc9d6',
  white: '#d9d8e2',
  brightBlack: '#62617a',
  brightRed: '#f5839c',
  brightGreen: '#88e2b8',
  brightYellow: '#f0cc94',
  brightBlue: '#99b2f7',
  brightMagenta: '#d4abee',
  brightCyan: '#8ad8e2',
  brightWhite: '#f4f3fa'
}

function themeFor(accent: string): ITheme {
  return {
    ...BASE_THEME,
    cursor: accent,
    selectionBackground: `${accent}55`,
    selectionInactiveBackground: `${accent}26`
  }
}

// xterm's WebGL renderer paints an opaque cell background for any cell whose
// background attribute carries a flag (dim, for one), even when the colour is
// the default. With a transparent theme that shows as black boxes behind dim
// text. This makes those default-colour rectangles transparent again; real
// background colours and inverse cells are untouched. Private API, so it is
// guarded and simply does nothing if the internals change.
const RECT_PATCHED = Symbol('dzzRectPatched')
function keepDefaultBackgroundClear(addon: WebglAddon) {
  try {
    const rr = (addon as unknown as { _renderer?: { _rectangleRenderer?: { value?: object } } })._renderer?._rectangleRenderer?.value
    const proto = rr && Object.getPrototypeOf(rr)
    if (!proto || proto[RECT_PATCHED] || typeof proto._updateRectangle !== 'function') return
    const original = proto._updateRectangle
    proto._updateRectangle = function (vertices: { attributes: Float32Array }, offset: number, fg: number, bg: number, ...rest: number[]) {
      original.call(this, vertices, offset, fg, bg, ...rest)
      const inverse = (fg & 0x4000000) !== 0
      const defaultBg = (bg & 0x3000000) === 0
      if (!inverse && defaultBg) vertices.attributes[offset + 7] = 0
    }
    proto[RECT_PATCHED] = true
  } catch {}
}

// Cell metrics must be measured with the real font, never a fallback,
// or every column drifts and text overflows the pane edge.
let fontsReady: Promise<void> | null = null
function loadFonts(): Promise<void> {
  if (!fontsReady) {
    fontsReady = Promise.race([
      Promise.all(['400', '500', '700'].map((w) => document.fonts.load(`${w} 13px "JetBrains Mono"`))).then(() => {}),
      new Promise<void>((r) => setTimeout(r, 2500))
    ])
  }
  return fontsReady
}

interface TerminalInstanceProps {
  paneId: string
  cwd: string
  initCommand?: string
  fontSize: number
  accent: string
  /** sent on Shift+Enter (multi-line input for CLIs that support it) */
  newlineSeq?: string
  /** focus the terminal as soon as it is ready */
  autoFocus?: boolean
  /** whether the pane is on screen (its workspace is the active one) */
  visible?: boolean
  onReady: (ptyId: string) => void
  onExit: (exitCode: number) => void
  onCwd: (cwd: string) => void
  /** a command line was submitted at the shell prompt */
  onCommand: (line: string, fromShellIntegration: boolean) => void
  /** the shell drew a fresh prompt (previous command finished) */
  onPrompt: () => void
  onFocus: () => void
}

export interface TerminalHandle {
  write: (data: string) => void
  focus: () => void
}

const TerminalInstance = forwardRef<TerminalHandle, TerminalInstanceProps>((props, ref) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<Terminal | null>(null)
  const fitRef = useRef<(() => void) | null>(null)
  const gpuRef = useRef<((on: boolean) => void) | null>(null)
  const ptyIdRef = useRef<string | null>(null)
  const pendingRef = useRef<string[]>([])
  const propsRef = useRef(props)
  propsRef.current = props

  useImperativeHandle(ref, () => ({
    write: (data: string) => {
      const id = ptyIdRef.current
      if (id) window.dzz.pty.write(id, data).catch(() => {})
      else pendingRef.current.push(data)
    },
    focus: () => termRef.current?.focus()
  }), [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let disposed = false
    let exited = false
    const cleanups: (() => void)[] = []
    const p = () => propsRef.current

    const init = async () => {
      await loadFonts()
      if (disposed) return

      const term = new Terminal({
        fontFamily: TERMINAL_FONT,
        fontSize: p().fontSize,
        lineHeight: 1.2,
        letterSpacing: 0,
        fontWeight: '500',
        fontWeightBold: '700',
        cursorBlink: false,
        cursorStyle: 'block',
        cursorInactiveStyle: 'outline',
        scrollback: 4000,
        allowProposedApi: true,
        allowTransparency: true,
        rescaleOverlappingGlyphs: true,
        customGlyphs: true,
        smoothScrollDuration: 0,
        fastScrollModifier: 'alt',
        windowsPty: { backend: 'conpty', buildNumber: window.dzz.osBuild ?? 22621 },
        theme: themeFor(p().accent)
      })
      termRef.current = term

      const fit = new FitAddon()
      term.loadAddon(fit)
      const unicode = new Unicode11Addon()
      term.loadAddon(unicode)
      term.unicode.activeVersion = '11'
      term.loadAddon(new WebLinksAddon((e, uri) => {
        if (e.ctrlKey || e.metaKey) window.open(uri, '_blank')
      }))

      term.open(container)

      // GPU rendering only while the pane is on screen: a WebGL context and its
      // glyph atlas cost real memory, and hidden workspaces don't need them.
      let webgl: WebglAddon | null = null
      const setGpu = (on: boolean) => {
        if (on && !webgl && !disposed) {
          try {
            const addon = new WebglAddon()
            addon.onContextLoss(() => { try { addon.dispose() } catch {} if (webgl === addon) webgl = null })
            term.loadAddon(addon)
            keepDefaultBackgroundClear(addon)
            webgl = addon
          } catch {
            webgl = null
          }
        } else if (!on && webgl) {
          try { webgl.dispose() } catch {}
          webgl = null
        }
      }
      gpuRef.current = setGpu
      setGpu(p().visible !== false)
      cleanups.push(() => { setGpu(false); gpuRef.current = null })

      // ---- sizing -----------------------------------------------------
      let lastCols = 0
      let lastRows = 0
      const fitNow = () => {
        if (disposed || container.clientWidth === 0 || container.clientHeight === 0) return
        try { fit.fit() } catch { return }
        if (term.cols !== lastCols || term.rows !== lastRows) {
          lastCols = term.cols
          lastRows = term.rows
          const id = ptyIdRef.current
          if (id && !exited) window.dzz.pty.resize(id, term.cols, term.rows).catch(() => {})
        }
      }
      fitRef.current = fitNow
      fitNow()

      let resizeTimer: ReturnType<typeof setTimeout> | null = null
      const ro = new ResizeObserver(() => {
        if (resizeTimer) clearTimeout(resizeTimer)
        resizeTimer = setTimeout(fitNow, 60)
      })
      ro.observe(container)
      cleanups.push(() => { ro.disconnect(); if (resizeTimer) clearTimeout(resizeTimer) })

      // ---- keyboard & clipboard ----------------------------------------
      const copySelection = () => {
        const text = term.getSelection()
        if (text) clipboardWrite(text)
      }
      term.attachCustomKeyEventHandler((e) => {
        if (matchShortcut(e)) return false
        const ctrl = e.ctrlKey || e.metaKey
        if (ctrl && e.shiftKey && e.code === 'KeyC') {
          if (e.type === 'keydown') copySelection()
          e.preventDefault()
          return false
        }
        if (ctrl && !e.shiftKey && !e.altKey && e.code === 'KeyC' && term.hasSelection()) {
          if (e.type === 'keydown') { copySelection(); term.clearSelection() }
          e.preventDefault()
          return false
        }
        // let the browser raise a paste event; xterm handles bracketed paste
        if (ctrl && e.code === 'KeyV') return false
        const nl = p().newlineSeq
        if (nl && e.key === 'Enter' && e.shiftKey && !ctrl && !e.altKey) {
          if (e.type === 'keydown' && ptyIdRef.current) window.dzz.pty.write(ptyIdRef.current, nl).catch(() => {})
          e.preventDefault()
          return false
        }
        return true
      })

      const onContextMenu = async (ev: MouseEvent) => {
        ev.preventDefault()
        if (term.hasSelection()) {
          copySelection()
          term.clearSelection()
        } else {
          const text = await clipboardRead()
          if (text) term.paste(text)
        }
      }
      container.addEventListener('contextmenu', onContextMenu)
      cleanups.push(() => container.removeEventListener('contextmenu', onContextMenu))

      const textarea = term.textarea
      const onFocus = () => p().onFocus()
      textarea?.addEventListener('focus', onFocus)
      cleanups.push(() => textarea?.removeEventListener('focus', onFocus))

      // ---- shell integration (cwd + command tracking) -------------------
      let sawIntegration = false
      term.parser.registerOscHandler(7, (data) => {
        const m = /^file:\/\/[^/]*\/(.*)$/.exec(data)
        if (m) {
          try { p().onCwd(decodeURIComponent(m[1]).replace(/\//g, '\\')) } catch {}
        }
        return true
      })
      term.parser.registerOscHandler(633, (data) => {
        if (data === 'A') p().onPrompt()
        else if (data.startsWith('E;')) { sawIntegration = true; p().onCommand(data.slice(2), true) }
        return true
      })
      term.onBell(() => noteBell(p().paneId))

      // ---- spawn the shell at the measured size -------------------------
      const id = await window.dzz.pty.create({
        cwd: p().cwd || undefined,
        cols: Math.max(2, term.cols),
        rows: Math.max(2, term.rows)
      })
      if (disposed) { window.dzz.pty.destroy(id).catch(() => {}); return }
      ptyIdRef.current = id
      lastCols = term.cols
      lastRows = term.rows

      const offData = await window.dzz.pty.onData(id, (data) => {
        term.write(data)
        noteOutput(p().paneId)
      })
      const offExit = await window.dzz.pty.onExit(id, (code) => {
        exited = true
        p().onExit(code)
      })
      cleanups.push(() => { offData(); offExit() })
      if (disposed) return
      await window.dzz.pty.startRead(id).catch(() => {})
      p().onReady(id)

      const queued = pendingRef.current
      pendingRef.current = []
      queued.forEach((q) => window.dzz.pty.write(id, q).catch(() => {}))
      const initCommand = p().initCommand
      if (initCommand) window.dzz.pty.write(id, `${initCommand}\r`).catch(() => {})

      // Fallback command tracking for shells without PSReadLine integration
      let line = ''
      term.onData((data) => {
        window.dzz.pty.write(id, data).catch(() => {})
        if (sawIntegration) return
        if (data === '\r') { if (line.trim()) p().onCommand(line, false); line = ''; return }
        if (data === '\x7f' || data === '\b') { line = line.slice(0, -1); return }
        if (data === '\x03' || data.startsWith('\x1b')) { line = ''; return }
        if (!/[\x00-\x1f]/.test(data)) line += data
      })

      fitNow()
      if (p().autoFocus) term.focus()
    }

    init().catch((err) => console.error('[terminal] init failed', err))

    return () => {
      disposed = true
      cleanups.forEach((fn) => { try { fn() } catch {} })
      fitRef.current = null
      const term = termRef.current
      termRef.current = null
      try { term?.dispose() } catch {}
      if (ptyIdRef.current) {
        window.dzz.pty.destroy(ptyIdRef.current).catch(() => {})
        ptyIdRef.current = null
      }
    }
  }, [])

  // live font-size changes (Ctrl + / Ctrl -)
  useEffect(() => {
    const term = termRef.current
    if (!term || term.options.fontSize === props.fontSize) return
    term.options.fontSize = props.fontSize
    fitRef.current?.()
  }, [props.fontSize])

  useEffect(() => {
    gpuRef.current?.(props.visible !== false)
    if (props.visible !== false) requestAnimationFrame(() => fitRef.current?.())
  }, [props.visible])

  // cursor + selection follow the CLI that is running
  useEffect(() => {
    const term = termRef.current
    if (term) term.options.theme = themeFor(props.accent)
  }, [props.accent])

  return <div ref={containerRef} className="terminal" />
})

export default TerminalInstance
