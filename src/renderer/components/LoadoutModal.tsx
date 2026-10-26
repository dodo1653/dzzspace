import React, { useEffect, useState } from 'react'
import AgentConfigurator from './AgentConfigurator'
import { Icon } from './pixel/Sprite'
import { useUiStore } from '../store/uiStore'
import { useWorkspaceStore } from '../store/workspaceStore'
import { layoutMax } from './TerminalGrid'
import { AgentConfig } from '../types'
import { playCreate, playClick } from '../utils/sound'

const LoadoutModal: React.FC = () => {
  const modal = useUiStore((s) => s.modal)
  const closeModal = useUiStore((s) => s.closeModal)
  const workspaces = useWorkspaceStore((s) => s.workspaces)
  const createWorkspace = useWorkspaceStore((s) => s.createWorkspace)
  const updateAgentConfig = useWorkspaceStore((s) => s.updateWorkspaceAgentConfig)
  const [name, setName] = useState('')
  const [dir, setDir] = useState('')

  useEffect(() => {
    if (!modal || modal.type !== 'loadout') return
    setName('')
    setDir('')
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); closeModal() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [modal, closeModal])

  if (!modal || modal.type !== 'loadout') return null

  const editing = modal.mode === 'edit' ? workspaces.find((w) => w.id === modal.workspaceId) : undefined
  if (modal.mode === 'edit' && !editing) return null

  const value: AgentConfig = editing
    ? editing.agentConfig ?? { agents: editing.panes.map((p) => p.agent ?? ''), count: layoutMax(editing.layout) }
    : { agents: [], count: 4 }

  const browse = async () => {
    const selected = await window.dzz.dialog.selectDirectory()
    if (selected) { setDir(selected); playClick() }
  }

  const launch = (config: AgentConfig) => {
    if (editing) {
      updateAgentConfig(editing.id, config)
    } else {
      createWorkspace(name.trim() || `workspace-${workspaces.length + 1}`, dir, config)
    }
    useUiStore.setState({ modal: null })
    playCreate()
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal() }}>
      <div className="px modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <div className="px-label modal-kicker">{editing ? 'Agent loadout' : 'New workspace'}</div>
            <div className="modal-title">{editing ? editing.name : 'Set up a workspace'}</div>
          </div>
          <button className="px icon-btn" onClick={closeModal} title="Close (Esc)">
            <Icon name="close" pixel={1.25} />
          </button>
        </div>

        <div className="modal-body">
          {!editing && (
            <div className="modal-fields">
              <label className="field">
                <span className="px-label">Name</span>
                <span className="px px-field">
                  <Icon name="terminal" pixel={1} />
                  <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={`workspace-${workspaces.length + 1}`} spellCheck={false} />
                </span>
              </label>
              <div className="field">
                <span className="px-label">Folder</span>
                <span className={`px px-field clickable${dir ? '' : ' empty'}`} onClick={browse} role="button">
                  <Icon name="folder" pixel={1} />
                  <span className="field-path">{dir || 'Choose a folder…'}</span>
                  <span className="field-action">{dir ? 'Change' : 'Browse'}</span>
                </span>
              </div>
            </div>
          )}

          <AgentConfigurator
            key={modal.mode === 'edit' ? modal.workspaceId : 'create'}
            value={value}
            onLaunch={launch}
            launchLabel={editing ? 'Relaunch' : 'Create'}
            launchDisabled={!editing && !dir}
            note={editing
              ? `Relaunching restarts all ${editing.panes.length} terminals in this workspace.`
              : dir ? undefined : 'Pick a folder to continue.'}
          />
        </div>
      </div>
    </div>
  )
}

export default LoadoutModal
