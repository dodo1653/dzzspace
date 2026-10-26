import React from 'react'
import { useWorkspaceStore } from '../store/workspaceStore'
import { LayoutPreset } from '../types'
import { LayoutGlyph } from './pixel/Sprite'
import { playLayoutChange } from '../utils/sound'

const PRESETS: { value: LayoutPreset; label: string }[] = [
  { value: 1, label: 'Single pane' },
  { value: '2v', label: '2 panes side by side' },
  { value: 4, label: '2 × 2 grid' },
  { value: 6, label: '3 × 2 grid' },
  { value: 9, label: '3 × 3 grid' }
]

/** Segmented layout picker that lives in the title bar. */
const LayoutSwitcher: React.FC = () => {
  const layout = useWorkspaceStore((s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId)?.layout)
  const setLayout = useWorkspaceStore((s) => s.setLayout)
  if (layout === undefined) return null

  return (
    <div className="px seg layout-seg" role="radiogroup" aria-label="Layout">
      {PRESETS.map((p) => {
        const on = layout === p.value
        return (
          <button
            key={String(p.value)}
            role="radio"
            aria-checked={on}
            className={`px seg-btn${on ? ' on' : ''}`}
            title={`${p.label}  (Ctrl+Shift+L cycles)`}
            onClick={() => { if (!on) { setLayout(p.value); playLayoutChange() } }}
          >
            <LayoutGlyph layout={p.value} pixel={1.25} />
          </button>
        )
      })}
    </div>
  )
}

export default LayoutSwitcher
