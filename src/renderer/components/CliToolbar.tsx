import React from 'react'

interface CliToolbarProps {
  paneId: string
  onRunCommand: (command: string, paneId: string) => void
}

const CLIS = [
  { label: 'claude', cmd: 'claude' },
  { label: 'opencode', cmd: 'opencode' },
  { label: 'kilo', cmd: 'kilo' },
  { label: 'codex', cmd: 'codex' },
  { label: 'gemini', cmd: 'gemini' },
]

const CliToolbar: React.FC<CliToolbarProps> = ({ paneId, onRunCommand }) => {
  return (
    <div className="cli-toolbar">
      {CLIS.map((cli) => (
        <button
          key={cli.label}
          className="cli-btn"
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
