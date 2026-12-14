import React, { useCallback, useEffect, useRef, useState } from 'react'
import { WorkspaceIcon, WorkspaceIconPicker, workspaceLook } from './WorkspaceIcon'
import ShellNameTag from './ShellNameTag'
import { useWorkspaceStore } from '../store/workspaceStore'
import { useSettingsStore, FONT_DEFAULT } from '../store/settingsStore'
import { useActivityStore } from '../store/activityStore'
import { useUiStore } from '../store/uiStore'
import { Icon } from './pixel/Sprite'
import { Mascot, ActivityBadge, paneIdentity } from './Mascot'
import { Workspace } from '../types'
import { SHORTCUT_HINTS } from '../utils/shortcuts'
import { playClick, playSwitch, playDelete, playSound } from '../utils/sound'

const WorkspaceCard: React.FC<{ ws: Workspace; active: boolean }> = ({ ws, active }) => {
  const selectWorkspace = useWorkspaceStore((s) => s.selectWorkspace)
  const deleteWorkspace = useWorkspaceStore((s) => s.deleteWorkspace)
  const renameWorkspace = useWorkspaceStore((s) => s.renameWorkspace)
  const openModal = useUiStore((s) => s.openModal)
  // the loudest thing happening in this workspace's panes, while you're elsewhere
  const activity = useActivityStore((s) => {
    if (active) return 'idle'
    const acts = ws.panes.map((p) => s.byPane[p.id] ?? 'idle')
    return acts.includes('bell') ? 'bell' : acts.includes('done') ? 'done' : acts.includes('busy') ? 'busy' : 'idle'
  })
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState(ws.name)
  const [armed, setArmed] = useState(false)
  const [picking, setPicking] = useState(false)
  const closePicker = useCallback(() => setPicking(false), [])
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { if (armTimer.current) clearTimeout(armTimer.current) }, [])

  const commitRename = () => {
    const name = draft.trim()
    if (name && name !== ws.name) renameWorkspace(ws.id, name)
    setRenaming(false)
  }

  const onDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!armed) {
      setArmed(true)
      playSound('arm')
      armTimer.current = setTimeout(() => setArmed(false), 2600)
      return
    }
    ws.panes.forEach((p) => { if (p.terminalId) window.dzz.pty.destroy(p.terminalId).catch(() => {}) })
    deleteWorkspace(ws.id)
    playDelete()
  }

  const folder = ws.cwd ? ws.cwd.split(/[/\\]/).filter(Boolean).pop() : ''

  return (
    <div
      className={`px ws-card${active ? ' is-active' : ''}${armed ? ' is-armed' : ''}`}
      onClick={() => { if (!active) { selectWorkspace(ws.id); playSwitch() } }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' && !renaming) selectWorkspace(ws.id) }}
    >
      <WorkspaceIcon
        ws={ws}
        title="Change icon"
        onClick={(e) => { e.stopPropagation(); setPicking((v) => !v); playSound('open') }}
      />
      {picking && <WorkspaceIconPicker ws={ws} onClose={closePicker} />}
      <div className="ws-text">
        {renaming ? (
          <span className="px px-field ws-rename" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                e.stopPropagation()
                if (e.key === 'Enter') commitRename()
                if (e.key === 'Escape') { setDraft(ws.name); setRenaming(false) }
              }}
              spellCheck={false}
            />
          </span>
        ) : (
          <span className="ws-name">{ws.name}</span>
        )}
        {active && folder && folder.toLowerCase() !== ws.name.toLowerCase() && <span className="ws-meta" title={ws.cwd}>{folder}</span>}
      </div>
      {activity === 'idle' && !renaming && <span className="ws-count">{ws.panes.length}</span>}
      {activity !== 'idle' && !renaming && (
        <span className="ws-activity" style={{ '--h': workspaceLook(ws).hue } as React.CSSProperties}>
          <ActivityBadge activity={activity} label={false} />
        </span>
      )}
      {!renaming && (
        <div className="ws-actions" onClick={(e) => e.stopPropagation()}>
          <button className="px icon-btn" title="Rename" onClick={() => { setDraft(ws.name); setRenaming(true); playClick() }}>
            <Icon name="pencil" pixel={1.25} />
          </button>
          <button className="px icon-btn" title="Agent loadout" onClick={() => { openModal({ type: 'loadout', mode: 'edit', workspaceId: ws.id }) }}>
            <Icon name="gear" pixel={1.25} />
          </button>
          <button className={`px icon-btn danger${armed ? ' armed' : ''}`} title={armed ? 'Click again to delete' : 'Delete workspace'} onClick={onDelete}>
            <Icon name="trash" pixel={1.25} />
          </button>
        </div>
      )}
    </div>
  )
}

const PaneList: React.FC<{ ws: Workspace }> = ({ ws }) => {
  const activePaneId = useWorkspaceStore((s) => s.activePaneId)
  const setActivePane = useWorkspaceStore((s) => s.setActivePane)
  const activity = useActivityStore((s) => s.byPane)
  const setRenaming = useUiStore((s) => s.setRenaming)
  const renamePane = useWorkspaceStore((s) => s.renamePane)

  return (
    <div className="pane-tree">
      <div className="pane-list">
        {ws.panes.map((p, i) => {
          const id = paneIdentity(p)
          const isActive = p.id === activePaneId
          const act = activity[p.id] ?? 'idle'
          return (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              className={`pane-row${isActive ? ' is-active' : ''}`}
              style={{ '--row-accent': id.accent } as React.CSSProperties}
              onClick={() => setActivePane(p.id)}
              onKeyDown={(e) => { if (e.key === 'Enter') setActivePane(p.id) }}
              data-sound="select"
              title={`Alt+${i + 1}`}
            >
              <Mascot agent={id.agent} palette={id.palette} pixel={1.25} />
              <span className="pane-row-text">
                <ShellNameTag paneId={p.id} name={p.name} onRename={(n) => renamePane(p.id, n)} where="sidebar" className="pane-row-name" />
                <span className="pane-row-agent">{id.agent.label}</span>
              </span>
              <button
                className="pane-rename"
                onClick={(e) => { e.stopPropagation(); setRenaming({ paneId: p.id, where: 'sidebar' }) }}
                data-sound="focus"
                title="Rename"
              >
                <Icon name="pencil" pixel={1} />
              </button>
              {!isActive && act !== 'idle' ? <ActivityBadge activity={act} label={false} /> : (
                p.status === 'exited'
                  ? <span className="pane-row-exit">exit {p.exitCode}</span>
                  : <span className="pane-row-key">{i + 1}</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const Sidebar: React.FC = () => {
  const workspaces = useWorkspaceStore((s) => s.workspaces)
  const activeId = useWorkspaceStore((s) => s.activeWorkspaceId)
  const goBackToLanding = useWorkspaceStore((s) => s.goBackToLanding)
  const fontSize = useSettingsStore((s) => s.fontSize)
  const zoom = useSettingsStore((s) => s.zoom)
  const resetZoom = useSettingsStore((s) => s.resetZoom)
  const soundEnabled = useSettingsStore((s) => s.soundEnabled)
  const toggleSound = useSettingsStore((s) => s.toggleSound)
  const openModal = useUiStore((s) => s.openModal)
  const [showKeys, setShowKeys] = useState(false)

  return (
    <aside className="sidebar">
      <div className="sb-head">
        <button className="px icon-btn" onClick={() => { goBackToLanding(); playSound('close') }} title="Home (Ctrl+Shift+H)">
          <Icon name="home" pixel={1.25} />
        </button>
        <span className="px-label sb-title">Workspaces</span>
        <span className="sb-count">{workspaces.length}</span>
        <button className="px icon-btn sb-new" onClick={() => { openModal({ type: 'loadout', mode: 'create' }) }} title="New workspace">
          <Icon name="plus" pixel={1.25} />
        </button>
      </div>

      <div className="sb-scroll">
        <div className="ws-list">
          {workspaces.map((ws) => (
            <React.Fragment key={ws.id}>
              <WorkspaceCard ws={ws} active={ws.id === activeId} />
              {ws.id === activeId && ws.panes.length > 0 && <PaneList ws={ws} />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {showKeys && (
        <div className="px sb-keys">
          <div className="sb-keys-head dlg-label">Shortcuts</div>
          {SHORTCUT_HINTS.map((h) => (
            <div key={h.keys} className="sb-key-row">
              <span>{h.label}</span>
              <span className="sb-key-combo">{h.keys}</span>
            </div>
          ))}
        </div>
      )}

      <div className="sb-foot">
        <button className={`px icon-btn${showKeys ? ' is-on' : ''}`} data-sound="toggle" onClick={() => setShowKeys((v) => !v)} title="Keyboard shortcuts">
          <Icon name="keyboard" pixel={1.25} />
        </button>
        <button className={`px icon-btn${soundEnabled ? ' is-on' : ''}`} data-sound="toggle" onClick={toggleSound} title={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}>
          <Icon name={soundEnabled ? 'sound' : 'mute'} pixel={1.25} />
        </button>
        <button className="px icon-btn" onClick={() => openModal({ type: 'appearance' })} title="Appearance">
          <Icon name="contrast" pixel={1.25} />
        </button>
        <span className="sb-foot-spacer" />
        <div className="sb-zoom" title="Terminal text size (Ctrl + / Ctrl −)">
          <button className="px icon-btn" data-sound="toggle" onClick={() => zoom(-1)}>
            <span className="sb-zoom-a small">A</span>
          </button>
          <button className="sb-zoom-value" onClick={resetZoom} title="Reset text size (Ctrl+0)">
            {fontSize}px{fontSize === FONT_DEFAULT ? '' : ' ·'}
          </button>
          <button className="px icon-btn" data-sound="toggle" onClick={() => zoom(1)}>
            <span className="sb-zoom-a">A</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
