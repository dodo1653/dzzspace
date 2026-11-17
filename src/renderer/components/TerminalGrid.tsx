import React from 'react'
import TerminalPane from './TerminalPane'
import AmbientBackground from './AmbientBackground'
import { Icon } from './pixel/Sprite'
import { useWorkspaceStore } from '../store/workspaceStore'
import { useSettingsStore } from '../store/settingsStore'
import { QUIET } from '../scene/scenes'
import { LayoutPreset } from '../types'

const GRID: Record<string, { cols: string; rows: string; max: number }> = {
  '1': { cols: '1fr', rows: '1fr', max: 1 },
  '2v': { cols: '1fr 1fr', rows: '1fr', max: 2 },
  '4': { cols: '1fr 1fr', rows: '1fr 1fr', max: 4 },
  '6': { cols: '1fr 1fr 1fr', rows: '1fr 1fr', max: 6 },
  '9': { cols: '1fr 1fr 1fr', rows: '1fr 1fr 1fr', max: 9 }
}

export function layoutMax(layout: LayoutPreset): number {
  return GRID[String(layout)]?.max ?? 9
}

const TerminalGrid: React.FC = () => {
  const workspaces = useWorkspaceStore((s) => s.workspaces)
  const activeId = useWorkspaceStore((s) => s.activeWorkspaceId)
  const activePaneId = useWorkspaceStore((s) => s.activePaneId)
  const addPane = useWorkspaceStore((s) => s.addPane)
  const quiet = useSettingsStore((s) => s.scene === QUIET)

  const active = workspaces.find((w) => w.id === activeId)

  return (
    <div className={`grid-shell${quiet ? ' is-quiet' : ''}`}>
      {quiet && <AmbientBackground />}
      <div className="grid-area">
        {workspaces.map((ws) => {
          const isActiveWs = ws.id === activeId
          const g = GRID[String(ws.layout)] ?? GRID['4']
          if (ws.panes.length === 0) return null
          return (
            <div
              key={ws.id}
              className="grid-container"
              style={{
                gridTemplateColumns: g.cols,
                gridTemplateRows: g.rows,
                display: isActiveWs ? 'grid' : 'none'
              }}
            >
              {ws.panes.map((pane, idx) => (
                <div key={pane.id} className="grid-cell">
                  <TerminalPane
                    pane={pane}
                    paneIndex={idx + 1}
                    isActive={isActiveWs && pane.id === activePaneId}
                    workspaceCwd={ws.cwd || ''}
                    canAdd={ws.panes.length < g.max}
                    visible={isActiveWs}
                  />
                </div>
              ))}
            </div>
          )
        })}

        {active && active.panes.length === 0 && (
          <div className="grid-empty">
            <div className="px-label">No panes open</div>
            <button className="px btn btn-primary" onClick={addPane}>
              <Icon name="plus" pixel={1.25} /> New pane
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default TerminalGrid
