import React from 'react'
import ShellNameTag from './ShellNameTag'
import { Mascot, ActivityBadge, PaneIdentity } from './Mascot'
import { Icon } from './pixel/Sprite'
import { PaneConfig } from '../types'
import { Activity } from '../store/activityStore'
import { useUiStore } from '../store/uiStore'

interface PaneHeaderProps {
  pane: PaneConfig
  identity: PaneIdentity
  paneIndex: number
  isActive: boolean
  activity: Activity
  canAdd: boolean
  onRename: (name: string) => void
  onAddPane: () => void
  onClose: () => void
  onRefresh: () => void
}

const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn() }

const PaneHeader: React.FC<PaneHeaderProps> = ({
  pane, identity, paneIndex, isActive, activity, canAdd, onRename, onAddPane, onClose, onRefresh
}) => {
  const { agent } = identity
  return (
    <div className="pane-header">
      <div className="pane-id">
        <span className="pane-mascot" title={agent.label}>
          <Mascot agent={agent} palette={identity.palette} />
        </span>
        <ShellNameTag paneId={pane.id} name={pane.name} onRename={onRename} />
        <button
          className="pane-rename"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); useUiStore.getState().setRenaming({ paneId: pane.id, where: 'header' }) }}
          data-sound="focus"
          title="Rename (F2)"
        >
          <Icon name="pencil" pixel={1} />
        </button>
        <span className="pane-agent px-label" title={agent.builtin ? `${agent.label} · ${agent.maker}` : agent.command}>
          {agent.label}
        </span>
      </div>

      <div className="pane-tools">
        {!isActive && <ActivityBadge activity={activity} />}
        <span className="kbd pane-key" title={`Focus with Alt+${paneIndex}`}>{paneIndex}</span>
        <span className="pane-actions">
          <button className="px icon-btn" onMouseDown={(e) => e.stopPropagation()} onClick={stop(onRefresh)} data-sound="toggle" title="Restart terminal">
            <Icon name="refresh" pixel={1.25} />
          </button>
          {canAdd && (
            <button className="px icon-btn" onMouseDown={(e) => e.stopPropagation()} onClick={stop(onAddPane)} data-sound="place" title="Add pane (Ctrl+Shift+N)">
              <Icon name="plus" pixel={1.25} />
            </button>
          )}
          <button className="px icon-btn danger" onMouseDown={(e) => e.stopPropagation()} onClick={stop(onClose)} data-sound="remove" title="Close pane (Ctrl+Shift+W)">
            <Icon name="close" pixel={1.25} />
          </button>
        </span>
      </div>
    </div>
  )
}

export default PaneHeader
