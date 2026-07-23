import React from 'react'

interface CliToolbarProps {
  write: (data: string) => void
}

const CLIS = ['claude', 'opencode', 'kilo', 'codex', 'gemini']

const CliToolbar: React.FC<CliToolbarProps> = ({ write }) => {
  return (
    <div className="cli-toolbar">
      {CLIS.map((cli) => (
        <button
          key={cli}
          className="cli-btn"
          onClick={(e) => {
            e.stopPropagation()
            write(cli + '\n')
          }}
        >
          {cli}
        </button>
      ))}
    </div>
  )
}

export default CliToolbar
