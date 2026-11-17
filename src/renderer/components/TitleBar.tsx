import React, { useEffect, useState } from 'react'
import { Icon } from './pixel/Sprite'
import logo from '../assets/logo-96.png'
import LayoutSwitcher from './LayoutSwitcher'
import { WorkspaceIcon } from './WorkspaceIcon'
import { useUiStore } from '../store/uiStore'
import { useWorkspaceStore } from '../store/workspaceStore'
import { useSettingsStore } from '../store/settingsStore'
import { playSound, playWindowClose } from '../utils/sound'

const TitleBar: React.FC = () => {
  const isMac = window.dzz?.platform === 'darwin'
  const view = useWorkspaceStore((s) => s.view)
  const ws = useWorkspaceStore((s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId))
  const sidebarVisible = useSettingsStore((s) => s.sidebarVisible)
  const toggleSidebar = useSettingsStore((s) => s.toggleSidebar)
  const openModal = useUiStore((s) => s.openModal)
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    window.dzz?.window.isMaximized().then(setMaximized).catch(() => {})
    return window.dzz?.window.onMaximized?.(setMaximized)
  }, [])

  const inWorkspace = view === 'workspace' && !!ws

  return (
    <div className={`title-bar${isMac ? ' is-mac' : ''}`} onDoubleClick={(e) => { if (e.target === e.currentTarget) window.dzz?.window.maximize() }}>
      <div className="tb-left">
        <div className="tb-brand">
          <img className="tb-logo" src={logo} alt="" draggable={false} />
          <span className="tb-wordmark">dzzspace</span>
        </div>

        {inWorkspace && (
          <>
            <button
              className={`px icon-btn tb-sidebar-btn${sidebarVisible ? ' is-on' : ''}`}
              onClick={() => { toggleSidebar(); playSound('toggle') }}
              title="Toggle sidebar (Ctrl+Shift+B)"
            >
              <Icon name={sidebarVisible ? 'tbSidebarOpen' : 'tbSidebarClosed'} pixel={1} />
            </button>
            <div className="tb-crumb">
              <span className="tb-div" />
              <WorkspaceIcon ws={ws!} size="sm" />
              <span className="tb-crumb-name">{ws!.name}</span>
              <span className="tb-crumb-meta">{ws!.panes.length} {ws!.panes.length === 1 ? 'pane' : 'panes'}</span>
            </div>
          </>
        )}
      </div>

      <div className="tb-drag" />

      <div className="tb-right">
        {inWorkspace && <LayoutSwitcher />}
        {inWorkspace && <span className="tb-div" />}
        <button className="px icon-btn tb-appearance" onClick={() => openModal({ type: 'appearance' })} title="Appearance">
          <Icon name="tbAppearance" pixel={1} />
        </button>
        {!isMac && (
          <div className="tb-winctl">
            <button onClick={() => window.dzz?.window.minimize()} title="Minimize">
              <Icon name="tbMin" pixel={1} />
            </button>
            <button onClick={() => window.dzz?.window.maximize()} title={maximized ? 'Restore' : 'Maximize'}>
              <Icon name={maximized ? 'tbRestore' : 'tbMax'} pixel={1} />
            </button>
            <button className="tb-close" onClick={() => { playWindowClose(); window.dzz?.window.close() }} title="Close">
              <Icon name="tbClose" pixel={1} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default TitleBar
