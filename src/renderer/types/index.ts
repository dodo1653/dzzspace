export type LayoutPreset = 1 | '2v' | 4 | 6 | 9

export interface PaneConfig {
  id: string
  name: string
  color: string
  terminalId: string | null
  status: 'starting' | 'running' | 'exited' | 'error'
  exitCode: number | null
  agent?: string
}

export interface AgentConfig {
  agents: string[]
  count: number
}

export interface Workspace {
  id: string
  name: string
  cwd: string
  panes: PaneConfig[]
  layout: LayoutPreset
  createdAt: number
  lastOpened: number
  agentConfig?: AgentConfig
}

export type ViewState = 'landing' | 'workspace'
