import { app, ipcMain, BrowserWindow } from 'electron'
import { execFile } from 'child_process'
import { statSync } from 'fs'
import * as pty from '@lydell/node-pty'
import { IPty } from '@lydell/node-pty'

const sessions = new Map<string, IPty>()
const sessionCwds = new Map<string, string>()
let nextId = 1

// Shell integration for Windows PowerShell:
//  - OSC 7    reports the working directory after every command
//  - OSC 633;A marks a fresh prompt (the previous command has finished)
//  - OSC 633;E reports the exact command line when Enter is pressed
// This lets each pane show its live cwd and recognise which CLI is running.
const POWERSHELL_INIT = String.raw`
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
function global:prompt {
  $e = [char]27; $b = [char]7
  $loc = $executionContext.SessionState.Path.CurrentLocation
  $osc = ''
  if ($loc.Provider.Name -eq 'FileSystem') { $osc = "$e]7;file://localhost/$($loc.ProviderPath.Replace('\','/'))$b" }
  $path = $loc.Path
  if ($HOME -and $path.StartsWith($HOME, [StringComparison]::OrdinalIgnoreCase)) { $path = '~' + $path.Substring($HOME.Length) }
  $path = $path.Replace('\','/')
  "$osc$e]633;A$b$e[38;2;212;163;115m$path$e[0m $e[38;2;98;97;122m$([char]0x276F)$e[0m "
}
if (Get-Module PSReadLine) {
  Set-PSReadLineKeyHandler -Key Enter -ScriptBlock {
    $line = $null; $cursor = $null
    [Microsoft.PowerShell.PSConsoleReadLine]::GetBufferState([ref]$line, [ref]$cursor)
    [Console]::Write("$([char]27)]633;E;$($line -replace '[\x00-\x1f]', ' ')$([char]7)")
    [Microsoft.PowerShell.PSConsoleReadLine]::AcceptLine()
  }
}
`
const POWERSHELL_INIT_ENCODED = Buffer.from(POWERSHELL_INIT, 'utf16le').toString('base64')

// PTY output arrives in many tiny chunks; coalescing them per frame keeps
// IPC overhead low while agents stream large amounts of output.
const outBuffers = new Map<string, string>()
let flushTimer: ReturnType<typeof setTimeout> | null = null

function window_(): BrowserWindow | null {
  const win = BrowserWindow.getAllWindows()[0]
  return win && !win.isDestroyed() ? win : null
}

function flush() {
  flushTimer = null
  const win = window_()
  for (const [id, data] of outBuffers) {
    win?.webContents.send(`pty:data:${id}`, data)
  }
  outBuffers.clear()
}

function queueOutput(id: string, data: string) {
  outBuffers.set(id, (outBuffers.get(id) ?? '') + data)
  if ((outBuffers.get(id)?.length ?? 0) > 256 * 1024) {
    if (flushTimer) clearTimeout(flushTimer)
    flush()
  } else if (!flushTimer) {
    flushTimer = setTimeout(flush, 4)
  }
}

function isDirectory(path: string): boolean {
  try { return statSync(path).isDirectory() } catch { return false }
}

const detectCache = new Map<string, { ok: boolean; at: number }>()

function detectCommand(cmd: string): Promise<boolean> {
  if (!/^[\w.@-]+$/.test(cmd)) return Promise.resolve(false)
  const hit = detectCache.get(cmd)
  if (hit && Date.now() - hit.at < 30_000) return Promise.resolve(hit.ok)
  const finder = process.platform === 'win32' ? 'where.exe' : 'which'
  return new Promise((resolve) => {
    execFile(finder, [cmd], { windowsHide: true, timeout: 5000 }, (err) => {
      const ok = !err
      detectCache.set(cmd, { ok, at: Date.now() })
      resolve(ok)
    })
  })
}

export function registerPtyHandlers() {
  ipcMain.handle('pty:create', (_event, options: { cwd?: string; cols?: number; rows?: number }) => {
    const id = `term-${nextId++}`
    const isWin = process.platform === 'win32'
    const shell = isWin ? 'powershell.exe' : process.env.SHELL || '/bin/bash'
    const shellArgs = isWin ? ['-NoLogo', '-NoProfile', '-NoExit', '-EncodedCommand', POWERSHELL_INIT_ENCODED] : []

    // A workspace folder that was moved or deleted must not leave a dead pane
    const home = process.env.USERPROFILE || process.env.HOME || 'C:\\'
    const cwd = options.cwd && isDirectory(options.cwd) ? options.cwd : home
    sessionCwds.set(id, cwd)

    const cols = Math.max(2, Math.floor(options.cols || 120))
    const rows = Math.max(2, Math.floor(options.rows || 30))

    const term = pty.spawn(shell, shellArgs, {
      name: 'xterm-256color',
      cols,
      rows,
      cwd,
      env: {
        ...process.env,
        COLORTERM: 'truecolor',
        TERM_PROGRAM: 'dzzspace',
        TERM_PROGRAM_VERSION: app.getVersion()
      } as { [key: string]: string }
    })

    term.onData((data) => queueOutput(id, data))

    term.onExit(({ exitCode }) => {
      if (flushTimer) clearTimeout(flushTimer)
      flush()
      window_()?.webContents.send(`pty:exit:${id}`, exitCode)
      sessions.delete(id)
      sessionCwds.delete(id)
    })

    sessions.set(id, term)
    return id
  })

  ipcMain.handle('pty:write', (_event, id: string, data: string) => {
    sessions.get(id)?.write(data)
  })

  ipcMain.handle('pty:resize', (_event, id: string, cols: number, rows: number) => {
    const term = sessions.get(id)
    if (term && cols > 0 && rows > 0) {
      try { term.resize(Math.floor(cols), Math.floor(rows)) } catch {}
    }
  })

  ipcMain.handle('pty:destroy', (_event, id: string) => {
    const term = sessions.get(id)
    if (term) {
      try { term.kill() } catch {}
      sessions.delete(id)
      outBuffers.delete(id)
    }
  })

  ipcMain.handle('pty:exists', (_event, id: string) => sessions.has(id))

  ipcMain.handle('pty:cwd', (_event, id: string) => {
    return sessionCwds.get(id) || process.env.USERPROFILE || 'C:\\'
  })

  ipcMain.handle('cli:detect', async (_event, commands: string[]) => {
    const list = Array.isArray(commands) ? commands.slice(0, 64) : []
    const results = await Promise.all(list.map(detectCommand))
    return Object.fromEntries(list.map((c, i) => [c, results[i]]))
  })
}

export function killAllPtys() {
  for (const term of sessions.values()) {
    try { term.kill() } catch {}
  }
  sessions.clear()
}
