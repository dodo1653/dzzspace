import React from 'react'
import { Sprite } from './pixel/Sprite'
import { MASCOTS } from './pixel/sprites'
import { AgentDef, resolveAgent } from '../utils/agents'
import { PaneConfig } from '../types'
import { Activity } from '../store/activityStore'

export interface PaneIdentity {
  agent: AgentDef
  accent: string
  palette?: Record<string, string>
}

/** What a pane currently "is": the CLI running in it, or a coloured command block. */
export function paneIdentity(pane: Pick<PaneConfig, 'liveAgent' | 'color'>): PaneIdentity {
  const agent = resolveAgent(pane.liveAgent)
  if (agent.id === 'shell') return { agent, accent: pane.color, palette: { Q: pane.color } }
  return { agent, accent: agent.accent, palette: agent.palette }
}

interface MascotProps {
  agent: AgentDef
  palette?: Record<string, string>
  /** CSS px per art pixel (snapped to whole device pixels) */
  pixel?: number
  className?: string
  style?: React.CSSProperties
}

export const Mascot: React.FC<MascotProps> = ({ agent, palette, pixel = 1.25, className, style }) => (
  <Sprite
    def={MASCOTS[agent.mascot]}
    cacheKey={`mascot:${agent.mascot}`}
    palette={palette ?? agent.palette}
    pixel={pixel}
    className={className}
    style={style}
  />
)

export const ActivityBadge: React.FC<{ activity: Activity; label?: boolean }> = ({ activity, label = true }) => {
  if (activity === 'busy') {
    return (
      <span className="activity activity-busy" title="Working…">
        <span className="meter"><i /><i /><i /></span>
        {label && 'working'}
      </span>
    )
  }
  if (activity === 'done') return <span className="activity activity-done" title="Finished while you were away">{label ? 'done' : '✓'}</span>
  if (activity === 'bell') return <span className="activity activity-bell" title="Needs your attention">{label ? 'ping' : '!'}</span>
  return null
}

export { resolveAgent }
