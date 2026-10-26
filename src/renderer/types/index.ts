export type LayoutPreset = 1 | '2v' | 4 | 6 | 9

export interface PaneConfig {
  id: string
  name: string
  color: string
  terminalId: string | null
  status: 'starting' | 'running' | 'exited' | 'error'
  exitCode: number | null
  /** agent id or custom command launched when the pane starts */
  agent?: string
  /** command line of the CLI currently running in the pane (runtime only) */
  liveAgent?: string | null
}

export interface AgentConfig {
  /** one entry per slot: agent id, custom command, or '' for a plain shell */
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
  /** emblem shown on the workspace tile */
  icon?: string
  /** tile gradient hue (0-360) */
  hue?: number
}

export type ViewState = 'landing' | 'workspace'
