import React from 'react'
import { Icon } from './pixel/Sprite'
import { PaneConfig } from '../types'

interface PaneFooterProps {
  pane: PaneConfig
  cwd: string
  onRestart: () => void
}

export function prettyPath(path: string): string {
  if (!path) return '~'
  const home = window.dzz.homeDir
  let p = path
  if (home && p.toLowerCase().startsWith(home.toLowerCase())) p = '~' + p.slice(home.length)
  return p.replace(/\\/g, '/')
}

const PaneFooter: React.FC<PaneFooterProps> = ({ pane, cwd, onRestart }) => {
  const exited = pane.status === 'exited'
  const ok = exited && pane.exitCode === 0
  const path = prettyPath(cwd)

  return (
    <div className="pane-footer">
      <div className="pane-footer-path" title={cwd}>
        <Icon name="folder" pixel={1} />
        <span>{path}</span>
      </div>
      <div className={`pane-footer-status ${exited ? (ok ? 'ok' : 'err') : pane.status}`}>
        {exited ? (
          <button className="pane-restart" onClick={onRestart} title="Restart terminal">
            exited {pane.exitCode} · restart
          </button>
        ) : (
          <>
            <span className="dot" />
            {pane.status === 'running' ? 'live' : 'starting'}
          </>
        )}
      </div>
    </div>
  )
}

export default PaneFooter
