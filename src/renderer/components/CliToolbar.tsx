import React, { useState } from 'react'

interface CliToolbarProps {
  paneId: string
  onRunCommand: (command: string, paneId: string) => void
}

const CLIS = [
  { label: 'claude', cmd: 'claude', color: '#b88a5c' },
  { label: 'opencode', cmd: 'opencode', color: '#d4a373' },
  { label: 'kilo', cmd: 'kilo', color: '#b483d4' },
  { label: 'codex', cmd: 'codex', color: '#4cc2a0' },
  { label: 'gemini', cmd: 'gemini', color: '#6d8ae8' },
]

const CliToolbar: React.FC<CliToolbarProps> = ({ paneId, onRunCommand }) => {
  const [visible, setVisible] = useState(false)

  return (
    <div
      className="cli-toolbar"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      style={{
        display: 'flex',
        gap: 4,
        padding: '3px 10px',
        flexWrap: 'wrap',
        position: 'relative',
        zIndex: 5
      }}
    >
      {CLIS.map((cli) => (
        <button
          key={cli.label}
          className="cli-btn"
          onClick={(e) => {
            e.stopPropagation()
            onRunCommand(cli.cmd, paneId)
          }}
          style={{
            padding: '2px 8px',
            borderRadius: 4,
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
            fontWeight: 500,
            letterSpacing: '0.03em',
            color: visible ? cli.color : 'rgba(255,255,255,0.12)',
            background: visible ? `${cli.color}15` : 'transparent',
            border: visible
              ? `0.5px solid ${cli.color}40`
              : '0.5px solid transparent',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = cli.color
            e.currentTarget.style.background = `${cli.color}18`
            e.currentTarget.style.borderColor = `${cli.color}50`
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = visible ? cli.color : 'rgba(255,255,255,0.12)'
            e.currentTarget.style.background = visible ? `${cli.color}15` : 'transparent'
            e.currentTarget.style.borderColor = visible ? `${cli.color}40` : 'transparent'
          }}
        >
          {cli.label}
        </button>
      ))}
    </div>
  )
}

export default CliToolbar
