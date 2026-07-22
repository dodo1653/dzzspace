import React from 'react'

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
  return (
    <div className="cli-toolbar">
      {CLIS.map((cli) => (
        <button
          key={cli.label}
          className="cli-btn"
          style={{ '--cli-color': cli.color } as React.CSSProperties}
          onClick={(e) => {
            e.stopPropagation()
            onRunCommand(cli.cmd, paneId)
          }}
        >
          {cli.label}
        </button>
      ))}
    </div>
  )
}

export default CliToolbar
