import React, { useState } from 'react'
import { AgentConfig } from '../types'

const AVAILABLE_AGENTS = [
  { id: 'claude', label: 'Claude', icon: '◈', color: '#b88a5c' },
  { id: 'opencode', label: 'OpenCode', icon: '◇', color: '#5cb89a' },
  { id: 'kilo', label: 'Kilo', icon: '▴', color: '#b483d4' },
  { id: 'codex', label: 'Codex', icon: '◆', color: '#4cc2a0' },
  { id: 'gemini', label: 'Gemini', icon: '✦', color: '#6d8ae8' },
  { id: 'grok', label: 'Grok', icon: '▾', color: '#c47cb4' }
]

const LAYOUT_OPTIONS = [1, 2, 4, 6, 9] as const

interface AgentConfiguratorProps {
  value: AgentConfig
  onChange?: (config: AgentConfig) => void
  onLaunch: (config: AgentConfig) => void
}

const AgentConfigurator: React.FC<AgentConfiguratorProps> = ({ value, onChange, onLaunch }) => {
  const [agents, setAgents] = useState<string[]>(value.agents)
  const [count, setCount] = useState(value.count)

  const toggleAgent = (agentId: string) => {
    setAgents((prev) => {
      const next = prev.includes(agentId)
        ? prev.filter((a) => a !== agentId)
        : [...prev, agentId]
      onChange?.({ agents: next, count })
      return next
    })
  }

  return (
    <div>
      <div style={{
        fontFamily: 'var(--font-sans)',
        fontSize: 10,
        fontWeight: 500,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'var(--dim)',
        marginBottom: 8
      }}>
        Launch Agents
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: 5,
        marginBottom: 14
      }}>
        {AVAILABLE_AGENTS.map((agent) => {
          const selected = agents.includes(agent.id)
          return (
            <button
              key={agent.id}
              onClick={() => toggleAgent(agent.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 8px',
                borderRadius: 8,
                background: selected
                  ? `linear-gradient(135deg, ${agent.color}15, ${agent.color}08)`
                  : 'rgba(255,255,255,0.015)',
                border: selected
                  ? `0.5px solid ${agent.color}40`
                  : '0.5px solid rgba(255,255,255,0.03)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                fontFamily: 'var(--font-sans)',
                fontSize: 12,
                color: selected ? agent.color : 'var(--muted)',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseEnter={(e) => {
                if (!selected) {
                  e.currentTarget.style.background = `linear-gradient(135deg, ${agent.color}10, transparent)`
                  e.currentTarget.style.borderColor = `${agent.color}25`
                }
                e.currentTarget.style.transform = 'scale(1.02)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = selected
                  ? `linear-gradient(135deg, ${agent.color}15, ${agent.color}08)`
                  : 'rgba(255,255,255,0.015)'
                e.currentTarget.style.borderColor = selected
                  ? `${agent.color}40`
                  : 'rgba(255,255,255,0.03)'
                e.currentTarget.style.transform = 'scale(1)'
              }}
            >
              {selected && (
                <span style={{
                  position: 'absolute',
                  inset: 0,
                  background: `linear-gradient(90deg, transparent, ${agent.color}10, transparent)`,
                  animation: 'shimmer 2s ease-in-out infinite',
                  pointerEvents: 'none'
                }} />
              )}
              <span style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: selected ? `${agent.color}20` : 'rgba(255,255,255,0.02)',
                fontSize: 10,
                flexShrink: 0,
                transition: 'all 0.15s ease'
              }}>
                {selected ? '✓' : agent.icon}
              </span>
              <span style={{ flex: 1, textAlign: 'left', fontWeight: selected ? 500 : 400, fontSize: 11 }}>
                {agent.label}
              </span>
            </button>
          )
        })}
      </div>

      <div style={{
        fontFamily: 'var(--font-sans)',
        fontSize: 10,
        fontWeight: 500,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'var(--dim)',
        marginBottom: 8
      }}>
        Instance Count
      </div>

      <div style={{ display: 'flex', gap: 5, marginBottom: 14 }}>
        {LAYOUT_OPTIONS.map((opt) => {
          const selected = count === opt
          return (
            <button
              key={opt}
              onClick={() => { setCount(opt); onChange?.({ agents, count: opt }) }}
              style={{
                flex: 1,
                padding: '8px 0',
                borderRadius: 7,
                background: selected
                  ? 'linear-gradient(135deg, rgba(212,163,115,0.15), rgba(212,163,115,0.05))'
                  : 'rgba(255,255,255,0.015)',
                border: selected
                  ? '0.5px solid rgba(212,163,115,0.3)'
                  : '0.5px solid rgba(255,255,255,0.03)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                fontWeight: selected ? 600 : 400,
                color: selected ? 'var(--accent)' : 'var(--dim)',
                textAlign: 'center',
                position: 'relative'
              }}
              onMouseEnter={(e) => {
                if (!selected) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.03)'
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = selected
                  ? 'linear-gradient(135deg, rgba(212,163,115,0.15), rgba(212,163,115,0.05))'
                  : 'rgba(255,255,255,0.015)'
                e.currentTarget.style.borderColor = selected
                  ? 'rgba(212,163,115,0.3)'
                  : 'rgba(255,255,255,0.03)'
              }}
            >
              <div style={{ fontSize: 13, lineHeight: 1 }}>{opt}</div>
              <div style={{
                fontSize: 7,
                color: selected ? 'rgba(212,163,115,0.5)' : 'rgba(255,255,255,0.15)',
                marginTop: 4,
                letterSpacing: '0.05em'
              }}>
                {opt === 1 ? 'single' : opt === 2 ? 'split' : `${Math.round(Math.sqrt(opt))}×${Math.round(Math.sqrt(opt))}`}
              </div>
            </button>
          )
        })}
      </div>

      <button
        onClick={() => onLaunch({ agents, count })}
        style={{
          width: '100%',
          padding: '8px 0',
          borderRadius: 8,
          background: agents.length > 0
            ? 'linear-gradient(135deg, rgba(212,163,115,0.2), rgba(212,163,115,0.08))'
            : 'rgba(255,255,255,0.02)',
          border: agents.length > 0
            ? '0.5px solid rgba(212,163,115,0.3)'
            : '0.5px solid rgba(255,255,255,0.03)',
          cursor: agents.length > 0 ? 'pointer' : 'default',
          transition: 'all 0.15s ease',
          fontFamily: 'var(--font-mono)',
          fontSize: 12,
          fontWeight: 500,
          color: agents.length > 0 ? 'var(--accent)' : 'var(--dim)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          letterSpacing: '0.05em'
        }}
        onMouseEnter={(e) => {
          if (agents.length > 0) {
            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(212,163,115,0.25), rgba(212,163,115,0.1))'
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = agents.length > 0
            ? 'linear-gradient(135deg, rgba(212,163,115,0.2), rgba(212,163,115,0.08))'
            : 'rgba(255,255,255,0.02)'
        }}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" stroke="none">
          <polygon points="4,2 14,8 4,14" />
        </svg>
        Launch
      </button>
    </div>
  )
}

export default AgentConfigurator
