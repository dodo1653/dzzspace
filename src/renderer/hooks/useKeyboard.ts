import { useEffect } from 'react'
import { useWorkspaceStore } from '../store/workspaceStore'

export function useKeyboard() {
  const view = useWorkspaceStore((s) => s.view)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey
      const shift = e.shiftKey
      const alt = e.altKey

      if (useWorkspaceStore.getState().view === 'workspace') {
        // Ctrl+Shift+N: New pane
        if (ctrl && shift && e.key === 'N') {
          e.preventDefault()
          useWorkspaceStore.getState().addPane()
          return
        }

        // Ctrl+Shift+W: Close active pane
        if (ctrl && shift && e.key === 'W') {
          e.preventDefault()
          const activePaneId = useWorkspaceStore.getState().activePaneId
          if (activePaneId) {
            useWorkspaceStore.getState().closePane(activePaneId)
          }
          return
        }

        // Alt+1-9: Focus pane
        if (alt && /^[1-9]$/.test(e.key)) {
          e.preventDefault()
          const { workspaces, activeWorkspaceId } = useWorkspaceStore.getState()
          const ws = workspaces.find((w) => w.id === activeWorkspaceId)
          if (ws) {
            const idx = parseInt(e.key) - 1
            if (ws.panes[idx]) {
              useWorkspaceStore.getState().setActivePane(ws.panes[idx].id)
            }
          }
          return
        }

        // Ctrl+B: Go back to landing
        if (ctrl && e.key === 'b') {
          e.preventDefault()
          useWorkspaceStore.getState().goBackToLanding()
          return
        }

        // Ctrl+D: Cycle layout
        if (ctrl && e.key === 'd') {
          e.preventDefault()
          const layouts = [1, '2v', '2h', 4, 6, 9] as const
          const { workspaces, activeWorkspaceId } = useWorkspaceStore.getState()
          const ws = workspaces.find((w) => w.id === activeWorkspaceId)
          if (ws) {
            const currentIndex = layouts.indexOf(ws.layout as any)
            const nextIndex = (currentIndex + 1) % layouts.length
            useWorkspaceStore.getState().setLayout(layouts[nextIndex] as any)
          }
          return
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [view])
}
