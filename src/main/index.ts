import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { autoUpdater } from 'electron-updater'
import { registerPtyHandlers } from './pty'

let storePath: string | null = null

function getStorePath(): string {
  if (storePath) return storePath
  const dir = join(app.getPath('userData'), 'dzzspace-store')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  storePath = join(dir, 'state.json')
  return storePath
}

function readStore(): Record<string, unknown> {
  try {
    const raw = readFileSync(getStorePath(), 'utf-8')
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function writeStore(data: Record<string, unknown>) {
  writeFileSync(getStorePath(), JSON.stringify(data, null, 2), 'utf-8')
}

let mainWindow: BrowserWindow | null = null

autoUpdater.autoDownload = false
autoUpdater.autoInstallOnAppQuit = true

function setupAutoUpdater() {
  autoUpdater.on('update-available', (info) => {
    mainWindow?.webContents.send('update:available', info.version)
  })

  autoUpdater.on('update-not-available', () => {
    mainWindow?.webContents.send('update:not-available')
  })

  autoUpdater.on('download-progress', (progress) => {
    mainWindow?.webContents.send('update:progress', progress.percent)
  })

  autoUpdater.on('update-downloaded', () => {
    mainWindow?.webContents.send('update:downloaded')
  })

  autoUpdater.on('error', (err) => {
    console.error('Auto-updater error:', err.message)
  })

  ipcMain.on('update:check', () => {
    autoUpdater.checkForUpdates()
  })

  ipcMain.on('update:download', () => {
    autoUpdater.downloadUpdate()
  })

  ipcMain.on('update:install', () => {
    autoUpdater.quitAndInstall()
  })

  setTimeout(() => autoUpdater.checkForUpdates(), 3000)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    backgroundColor: '#0a0a0f',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
  mainWindow.on('blur', () => {
    mainWindow?.webContents.send('app:blur')
  })
  mainWindow.on('focus', () => {
    mainWindow?.webContents.send('app:focus')
  })
}

app.whenReady().then(() => {
  registerPtyHandlers()
  createWindow()
  setupAutoUpdater()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

ipcMain.on('window:minimize', () => {
  mainWindow?.minimize()
})

ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})

ipcMain.on('window:close', () => {
  mainWindow?.close()
})

ipcMain.handle('window:isMaximized', () => {
  return mainWindow?.isMaximized() ?? false
})

ipcMain.handle('store:get', (_event, key: string) => {
  return readStore()[key] ?? null
})

ipcMain.handle('store:set', (_event, key: string, value: unknown) => {
  const data = readStore()
  data[key] = value
  writeStore(data)
})

ipcMain.handle('dialog:selectDirectory', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  })
  return result.canceled ? null : result.filePaths[0]
})
