import React, { useState, useRef, useEffect } from 'react'
import { useUiStore } from '../store/uiStore'
import { playSound } from '../utils/sound'

interface ShellNameTagProps {
  paneId: string
  name: string
  onRename: (name: string) => void
  /** where this tag lives — header and sidebar can each host the editor */
  where?: 'header' | 'sidebar'
  className?: string
}

/** A pane's name; editable via double-click, its pencil button, or F2. */
const ShellNameTag: React.FC<ShellNameTagProps> = ({ paneId, name, onRename, where = 'header', className = 'pane-name' }) => {
  const editing = useUiStore((s) => s.renaming?.paneId === paneId && s.renaming.where === where)
  const setRenaming = useUiStore((s) => s.setRenaming)
  const [value, setValue] = useState(name)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      setValue(name)
      requestAnimationFrame(() => { inputRef.current?.focus(); inputRef.current?.select() })
    }
  }, [editing])

  const close = () => setRenaming(null)
  const commit = () => {
    const trimmed = value.trim()
    if (trimmed && trimmed !== name) { onRename(trimmed); playSound('place') }
    close()
  }

  if (editing) {
    return (
      <span className="px pane-name-edit" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, 24))}
          onBlur={commit}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') close()
          }}
          maxLength={24}
          spellCheck={false}
          size={Math.max(4, value.length + 1)}
        />
      </span>
    )
  }

  return (
    <span
      className={className}
      onDoubleClick={(e) => { e.stopPropagation(); setRenaming({ paneId, where }) }}
      title="Double-click or F2 to rename"
    >
      {name}
    </span>
  )
}

export default ShellNameTag
