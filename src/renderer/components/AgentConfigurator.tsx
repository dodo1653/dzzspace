import React, { useState, useEffect, useRef } from 'react'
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
  onChange: (config: AgentConfig) => void
}

const AgentConfigurator: React.FC<AgentConfiguratorProps> = ({ value, onChange }) => {
  const [expanded, setExpanded] = useState(false)
  const [animating, setAnimating] = useState(false)
  const [visible, setVisible] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (expanded) {
      setAnimating(true)
      const t1 = setTimeout(() => setVisible(true), 30)
      const t2 = setTimeout(() => setAnimating(false), 450)
      return () => { clearTimeout(t1); clearTimeout(t2) }
    } else {
      setVisible(false)
    }
  }, [expanded])

  const toggleAgent = (agentId: string) => {
    const current = value.agents
    const next = current.includes(agentId)
      ? current.filter((a) => a !== agentId)
      : [...current, agentId]
    onChange({ ...value, agents: next })
  }

  const setCount = (count: number) => {
    onChange({ ...value, count })
  }

  const chipRefs = useRef<(HTMLButtonElement | null)[]>([])
  const layoutRefs = useRef<(HTMLButtonElement | null)[]>([])

  return (
    <div style={{ marginTop: 16 }}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 14px',
          background: expanded ? 'rgba(255,255,255,0.02)' : 'transparent',
          border: '0.5px solid rgba(255,255,255,0.03)',
          borderRadius: 8,
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          color: 'var(--text)'
        }}
        onMouseEnter={(e) => { if (!expanded) e.currentTarget.style.background = 'rgba(255,255,255,0.02)' }}
        onMouseLeave={(e) => { if (!expanded) e.currentTarget.style.background = 'transparent' }}
      >
        <span style={{
          width: 26,
          height: 26,
          borderRadius: 6,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(255,255,255,0.03)',
          fontSize: 13,
          flexShrink: 0,
          transition: 'transform 0.3s ease',
          transform: expanded ? 'rotate(90deg)' : 'none'
        }}>
          ▶
        </span>
        <span style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 12,
          fontWeight: 450,
          letterSpacing: '0.03em',
          color: 'var(--muted)',
          flex: 1,
          textAlign: 'left'
        }}>
          Agent Setup
        </span>
        {value.agents.length > 0 && !expanded && (
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            color: 'var(--dim)',
            padding: '3px 10px',
            borderRadius: 10,
            background: 'rgba(255,255,255,0.03)',
            border: '0.5px solid rgba(255,255,255,0.04)'
          }}>
            {value.agents.length} agent{value.agents.length !== 1 ? 's' : ''} · {value.count} pane{value.count !== 1 ? 's' : ''}
          </span>
        )}
      </button>

      <div
        ref={containerRef}
        style={{
          maxHeight: expanded ? 400 : 0,
          opacity: expanded ? 1 : 0,
          overflow: 'hidden',
          transition: 'max-height 0.4s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease',
          padding: expanded ? '16px 4px 4px' : '0 4px'
        }}
      >
        <div style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 10,
          fontWeight: 500,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--dim)',
          marginBottom: 10
        }}>
          Launch Agents
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          marginBottom: 18
        }}>
          {AVAILABLE_AGENTS.map((agent, idx) => {
            const selected = value.agents.includes(agent.id)
            return (
              <button
                key={agent.id}
                ref={(el) => { chipRefs.current[idx] = el }}
                onClick={() => toggleAgent(agent.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 8,
                  background: selected
                    ? `linear-gradient(135deg, ${agent.color}15, ${agent.color}08)`
                    : 'rgba(255,255,255,0.015)',
                  border: selected
                    ? `0.5px solid ${agent.color}40`
                    : '0.5px solid rgba(255,255,255,0.03)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  opacity: visible ? 1 : 0,
                  transform: visible ? 'translateY(0)' : 'translateY(8px)',
                  transitionDelay: `${idx * 50}ms`,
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
                  width: 22,
                  height: 22,
                  borderRadius: 5,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: selected ? `${agent.color}20` : 'rgba(255,255,255,0.02)',
                  fontSize: 11,
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}>
                  {selected ? '✓' : agent.icon}
                </span>
                <span style={{ flex: 1, textAlign: 'left', fontWeight: selected ? 500 : 400 }}>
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
          marginBottom: 10
        }}>
          Instance Count
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
          {LAYOUT_OPTIONS.map((opt, idx) => {
            const selected = value.count === opt
            return (
              <button
                key={opt}
                ref={(el) => { layoutRefs.current[idx] = el }}
                onClick={() => setCount(opt)}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: 8,
                  background: selected
                    ? 'linear-gradient(135deg, rgba(212,163,115,0.15), rgba(212,163,115,0.05))'
                    : 'rgba(255,255,255,0.015)',
                  border: selected
                    ? '0.5px solid rgba(212,163,115,0.3)'
                    : '0.5px solid rgba(255,255,255,0.03)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  opacity: visible ? 1 : 0,
                  transform: visible ? 'translateY(0)' : 'translateY(6px)',
                  transitionDelay: `${300 + idx * 60}ms`,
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
      </div>
    </div>
  )
}

export default AgentConfigurator
