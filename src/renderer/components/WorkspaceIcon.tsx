import React, { useEffect, useRef } from 'react'
import { Sprite } from './pixel/Sprite'
import { hashString, hexToRgb, hslToHex } from './pixel/engine'
import { EMBLEM_SPRITES, EMBLEMS, LEGACY_EMBLEMS } from './pixel/emblems'
import { Workspace } from '../types'
import { useWorkspaceStore } from '../store/workspaceStore'
import { playSound } from '../utils/sound'

export { EMBLEMS }
/** the workspace colour: the hue the emblem is toned in */
export const HUES = [28, 8, 340, 285, 238, 196, 156, 96]

// Emblems keep their own light and shade but lose their candy colours: every
// palette entry is re-toned to the workspace hue at low saturation, so a
// sidebar of them reads as one quiet set of engraved tokens.
const toneCache = new Map<string, Record<string, string>>()
function tonePalette(name: string, hue: number, sat: number): Record<string, string> {
  const key = `${name}|${hue}|${sat}`
  let pal = toneCache.get(key)
  if (!pal) {
    pal = {}
    for (const [k, hex] of Object.entries(EMBLEM_SPRITES[name].pal)) {
      const [r, g, b] = hexToRgb(hex)
      const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      pal[k] = hslToHex(hue, sat, 16 + Math.pow(l, 0.85) * 66)
    }
    toneCache.set(key, pal)
  }
  return pal
}

export function workspaceLook(ws: Pick<Workspace, 'id' | 'icon' | 'hue'>): { icon: string; hue: number } {
  const h = hashString(ws.id)
  return {
    icon: ws.icon && EMBLEMS.includes(ws.icon)
      ? ws.icon
      : (ws.icon && LEGACY_EMBLEMS[ws.icon]) || EMBLEMS[h % EMBLEMS.length],
    hue: typeof ws.hue === 'number' ? ws.hue : HUES[(h >>> 5) % HUES.length]
  }
}

interface WorkspaceIconProps {
  ws: Pick<Workspace, 'id' | 'icon' | 'hue'>
  size?: 'sm' | 'md'
  onClick?: (e: React.MouseEvent) => void
  title?: string
}

const Emblem: React.FC<{ name: string; hue: number; pixel: number; sat?: number }> = ({ name, hue, pixel, sat = 22 }) => (
  <Sprite def={EMBLEM_SPRITES[name]} cacheKey={`emblem:${name}`} palette={tonePalette(name, hue, sat)} pixel={pixel} />
)

/** A flat dark slot holding the workspace's emblem, toned in its colour. */
export const WorkspaceIcon: React.FC<WorkspaceIconProps> = ({ ws, size = 'md', onClick, title }) => {
  const { icon, hue } = workspaceLook(ws)
  return (
    <span
      className={`ws-icon ws-icon-${size}${onClick ? ' is-clickable' : ''}`}
      style={{ '--h': hue } as React.CSSProperties}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      data-sound={onClick ? 'none' : undefined}
      title={title}
    >
      <Emblem name={icon} hue={hue} pixel={size === 'sm' ? 1 : 1.25} />
    </span>
  )
}

/** Popover for choosing a workspace's emblem and colour. */
export const WorkspaceIconPicker: React.FC<{ ws: Workspace; onClose: () => void }> = ({ ws, onClose }) => {
  const setLook = useWorkspaceStore((s) => s.setWorkspaceLook)
  const ref = useRef<HTMLDivElement>(null)
  const { icon, hue } = workspaceLook(ws)

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    setTimeout(() => window.addEventListener('mousedown', onDown), 0)
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey) }
  }, [onClose])

  return (
    <div ref={ref} className="px ws-picker" onClick={(e) => e.stopPropagation()}>
      <span className="dlg-label ws-picker-label">Icon</span>
      <div className="ws-picker-grid">
        {EMBLEMS.map((name) => (
          <button
            key={name}
            className={`ws-picker-emblem${name === icon ? ' on' : ''}`}
            style={{ '--h': hue } as React.CSSProperties}
            onClick={() => { setLook(ws.id, { icon: name }); playSound('focus') }}
            data-sound="none"
            title={name}
          >
            <Emblem name={name} hue={hue} pixel={1.25} />
          </button>
        ))}
      </div>
      <span className="dlg-label ws-picker-label">Colour</span>
      <div className="ws-picker-hues">
        {HUES.map((h) => (
          <button
            key={h}
            className={`ws-picker-hue${h === hue ? ' on' : ''}`}
            style={{ '--h': h } as React.CSSProperties}
            onClick={() => { setLook(ws.id, { hue: h }); playSound('focus') }}
            data-sound="none"
            aria-label={`Colour ${h}`}
          />
        ))}
      </div>
    </div>
  )
}
