import { useEffect } from 'react'
import { useWorkspaceStore } from '../store/workspaceStore'
import { useSettingsStore } from '../store/settingsStore'
import { matchShortcut } from '../utils/shortcuts'
import { playLayoutChange, playSound } from '../utils/sound'
import { useUiStore } from '../store/uiStore'

export function useKeyboard() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const action = matchShortcut(e)
      if (!action) return
      const ws = useWorkspaceStore.getState()
      const settings = useSettingsStore.getState()

      // Zoom works everywhere; the rest only inside a workspace
      if (action.type === 'zoomIn') { e.preventDefault(); settings.zoom(1); return }
      if (action.type === 'zoomOut') { e.preventDefault(); settings.zoom(-1); return }
      if (action.type === 'zoomReset') { e.preventDefault(); settings.resetZoom(); return }
      if (ws.view !== 'workspace') return
      e.preventDefault()

      const active = ws.workspaces.find((w) => w.id === ws.activeWorkspaceId)
      switch (action.type) {
        case 'focusPane': {
          const pane = active?.panes[action.index]
          if (pane && pane.id !== ws.activePaneId) { ws.setActivePane(pane.id); playSound('focus') }
          break
        }
        case 'nextPane': ws.focusPaneByOffset(1); playSound('focus'); break
        case 'prevPane': ws.focusPaneByOffset(-1); playSound('focus'); break
        case 'newPane': ws.addPane(); playSound('place'); break
        case 'closePane': {
          const pane = active?.panes.find((p) => p.id === ws.activePaneId)
          if (pane) {
            if (pane.terminalId) window.dzz.pty.destroy(pane.terminalId).catch(() => {})
            ws.closePane(pane.id)
            playSound('remove')
          }
          break
        }
        case 'toggleSidebar': settings.toggleSidebar(); playSound('toggle'); break
        case 'home': ws.goBackToLanding(); playSound('close'); break
        case 'cycleLayout': ws.cycleLayout(1); playLayoutChange(); break
        case 'renamePane': if (ws.activePaneId) useUiStore.getState().setRenaming({ paneId: ws.activePaneId, where: 'header' }); break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
