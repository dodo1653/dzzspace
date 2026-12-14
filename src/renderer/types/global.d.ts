export {}

declare global {
  interface Window {
    dzz: {
      platform: string
      /** Windows build number (for ConPTY-aware terminal behaviour) */
      osBuild?: number
      homeDir?: string
      window: {
        minimize: () => void
        maximize: () => void
        close: () => void
        isMaximized: () => Promise<boolean>
        onMaximized?: (callback: (maximized: boolean) => void) => () => void
      }
      dialog: {
        selectDirectory: () => Promise<string | null>
      }
      pty: {
        create: (options: { cwd?: string; cols?: number; rows?: number }) => Promise<string>
        startRead: (id: string) => Promise<void>
        write: (id: string, data: string) => Promise<void>
        resize: (id: string, cols: number, rows: number) => Promise<void>
        destroy: (id: string) => Promise<void>
        exists: (id: string) => Promise<boolean>
        onData: (id: string, callback: (data: string) => void) => Promise<() => void>
        onExit: (id: string, callback: (exitCode: number) => void) => Promise<() => void>
        getCwd: (id: string) => Promise<string>
      }
      store: {
        get: (key: string) => Promise<unknown>
        set: (key: string, value: unknown) => Promise<void>
      }
      clipboard?: {
        readText: () => string | Promise<string>
        writeText: (text: string) => void
      }
      cli?: {
        /** which of these executables are on PATH */
        detect: (commands: string[]) => Promise<Record<string, boolean>>
      }
    }
  }
}
