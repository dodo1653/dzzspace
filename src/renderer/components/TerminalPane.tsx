import React, { useState, useCallback, useEffect, useRef } from 'react'
import PaneHeader from './PaneHeader'
import PaneFooter from './PaneFooter'
import TerminalInstance, { TerminalHandle } from './TerminalInstance'
import { paneIdentity } from './Mascot'
import { useWorkspaceStore } from '../store/workspaceStore'
import { useSettingsStore } from '../store/settingsStore'
import { useActivityStore, setFocusedPane, forgetPane } from '../store/activityStore'
import { commandFor, matchAgent } from '../utils/agents'
import { PaneConfig } from '../types'

interface TerminalPaneProps {
  pane: PaneConfig
  paneIndex: number
  isActive: boolean
  workspaceCwd: string
  canAdd: boolean
  visible: boolean
}

const TerminalPane: React.FC<TerminalPaneProps> = ({ pane, paneIndex, isActive, workspaceCwd, canAdd, visible }) => {
  const renamePane = useWorkspaceStore((s) => s.renamePane)
  const closePane = useWorkspaceStore((s) => s.closePane)
  const setActivePane = useWorkspaceStore((s) => s.setActivePane)
  const setPaneStatus = useWorkspaceStore((s) => s.setPaneStatus)
  const setTerminalId = useWorkspaceStore((s) => s.setTerminalId)
  const setPaneLiveAgent = useWorkspaceStore((s) => s.setPaneLiveAgent)
  const addPane = useWorkspaceStore((s) => s.addPane)
  const fontSize = useSettingsStore((s) => s.fontSize)
  const activity = useActivityStore((s) => s.byPane[pane.id] ?? 'idle')

  const [cwd, setCwd] = useState(workspaceCwd)
  const [resetKey, setResetKey] = useState(0)
  const termRef = useRef<TerminalHandle>(null)

  const identity = paneIdentity(pane)
  const configured = pane.agent ? commandFor(pane.agent) : ''

  // live-agent bookkeeping (refs: read from terminal callbacks)
  const liveRef = useRef(pane.liveAgent)
  liveRef.current = pane.liveAgent
  const startedAt = useRef(0)
  const promptsSeen = useRef(0)
  const integration = useRef(false)

  // A configured agent is shown straight away, before the shell confirms it
  useEffect(() => {
    promptsSeen.current = 0
    integration.current = false
    startedAt.current = Date.now()
    setPaneLiveAgent(pane.id, configured || null)
  }, [resetKey])

  useEffect(() => {
    if (!isActive) return
    setFocusedPane(pane.id)
    termRef.current?.focus()
  }, [isActive, pane.id])

  useEffect(() => () => forgetPane(pane.id), [pane.id])

  const handleReady = useCallback((id: string) => {
    setTerminalId(pane.id, id)
    setPaneStatus(pane.id, 'running')
  }, [pane.id, setTerminalId, setPaneStatus])

  const handleExit = useCallback((exitCode: number) => {
    setPaneStatus(pane.id, 'exited', exitCode)
    setPaneLiveAgent(pane.id, null)
  }, [pane.id, setPaneStatus, setPaneLiveAgent])

  const handleCommand = useCallback((line: string, fromIntegration: boolean) => {
    if (fromIntegration) integration.current = true
    // keystrokes typed *inside* a running CLI are not shell commands
    else if (liveRef.current) return
    const trimmed = line.trim()
    const isAgent = !!matchAgent(trimmed) || (!!configured && trimmed === configured)
    startedAt.current = Date.now()
    setPaneLiveAgent(pane.id, isAgent ? trimmed : null)
  }, [pane.id, configured, setPaneLiveAgent])

  const handlePrompt = useCallback(() => {
    promptsSeen.current += 1
    if (!liveRef.current) return
    // the very first prompt appears before a configured agent has started
    if (configured && promptsSeen.current === 1 && !integration.current) return
    if (integration.current || Date.now() - startedAt.current > 1500) {
      setPaneLiveAgent(pane.id, null)
    }
  }, [pane.id, configured, setPaneLiveAgent])

  const handleFocus = useCallback(() => {
    if (useWorkspaceStore.getState().activePaneId !== pane.id) setActivePane(pane.id)
  }, [pane.id, setActivePane])

  const handleClose = useCallback(() => closePane(pane.id), [pane.id, closePane])
  const handleRename = useCallback((name: string) => renamePane(pane.id, name), [pane.id, renamePane])
  const handleReset = useCallback(() => {
    setPaneStatus(pane.id, 'starting')
    setCwd(workspaceCwd)
    setResetKey((k) => k + 1)
  }, [pane.id, workspaceCwd, setPaneStatus])

  return (
    <div
      className={`pane pane-entrance${isActive ? ' is-active' : ''}`}
      style={{ '--pane-accent': identity.accent } as React.CSSProperties}
      onMouseDown={() => { if (!isActive) setActivePane(pane.id) }}
    >
      <PaneHeader
        pane={pane}
        identity={identity}
        paneIndex={paneIndex}
        isActive={isActive}
        activity={activity}
        canAdd={canAdd}
        onRename={handleRename}
        onAddPane={addPane}
        onClose={handleClose}
        onRefresh={handleReset}
      />
      <div className="pane-body">
        <TerminalInstance
          key={resetKey}
          ref={termRef}
          paneId={pane.id}
          cwd={workspaceCwd}
          initCommand={configured}
          fontSize={fontSize}
          accent={identity.accent}
          newlineSeq={identity.agent.newline}
          autoFocus={isActive}
          visible={visible}
          onReady={handleReady}
          onExit={handleExit}
          onCwd={setCwd}
          onCommand={handleCommand}
          onPrompt={handlePrompt}
          onFocus={handleFocus}
        />
      </div>
      <PaneFooter pane={pane} cwd={cwd} onRestart={handleReset} />
    </div>
  )
}

export default React.memo(TerminalPane)
