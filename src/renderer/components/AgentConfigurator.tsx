import React, { useMemo, useState } from 'react'
import { AgentConfig } from '../types'
import { AGENTS, SHELL, AgentDef, resolveAgent } from '../utils/agents'
import { Mascot } from './Mascot'
import { Icon, LayoutGlyph } from './pixel/Sprite'
import { useCliAvailability } from '../hooks/useCliAvailability'
import { playSound } from '../utils/sound'

const COUNTS = [1, 2, 4, 6, 9] as const
const LAYOUT_OF: Record<number, string> = { 1: '1', 2: '2v', 4: '4', 6: '6', 9: '9' }

function initialSlots(value: AgentConfig): string[] {
  const count = COUNTS.includes(value.count as typeof COUNTS[number]) ? value.count : 4
  if (!value.agents.length) return Array(count).fill('')
  return Array.from({ length: count }, (_, i) => value.agents[i % value.agents.length] ?? '')
}

interface AgentConfiguratorProps {
  value: AgentConfig
  onChange?: (config: AgentConfig) => void
  onLaunch: (config: AgentConfig) => void
  launchLabel?: string
  launchDisabled?: boolean
  /** shown above the launch button (e.g. "relaunch restarts terminals") */
  note?: string
  /** denser layout for the welcome-screen card */
  compact?: boolean
  /** shows a Back button beside Launch */
  onBack?: () => void
}

const AgentConfigurator: React.FC<AgentConfiguratorProps> = ({ value, onChange, onLaunch, launchLabel = 'Launch', launchDisabled, note, compact, onBack }) => {
  const [slots, setSlots] = useState<string[]>(() => initialSlots(value))
  const [selected, setSelected] = useState(0)
  const [customs, setCustoms] = useState<string[]>(() =>
    [...new Set(value.agents.filter((a) => a && !AGENTS.some((d) => d.id === a)))]
  )
  const [draft, setDraft] = useState('')
  const available = useCliAvailability()

  const count = slots.length
  const commit = (next: string[]) => {
    setSlots(next)
    onChange?.({ agents: next, count: next.length })
  }

  const setCount = (n: number) => {
    if (n === count) return
    const pattern = slots.some(Boolean) ? slots : ['']
    const next = Array.from({ length: n }, (_, i) => (i < count ? slots[i] : pattern[i % pattern.length]))
    commit(next)
    setSelected((s) => Math.min(s, n - 1))
    playSound('toggle')
  }

  const place = (id: string, fillAll: boolean) => {
    if (fillAll) {
      commit(Array(count).fill(id))
    } else {
      const next = [...slots]
      next[selected] = id
      commit(next)
      setSelected((selected + 1) % count)
    }
    playSound(fillAll ? 'fill' : 'place')
  }

  const clearSlot = (i: number) => {
    const next = [...slots]
    next[i] = ''
    commit(next)
    playSound('remove')
  }

  const addCustom = () => {
    const cmd = draft.trim()
    if (!cmd) return
    if (!customs.includes(cmd)) setCustoms([...customs, cmd])
    setDraft('')
    place(cmd, false)
  }

  const removeCustom = (cmd: string) => {
    playSound('remove')
    setCustoms(customs.filter((c) => c !== cmd))
    if (slots.includes(cmd)) commit(slots.map((s) => (s === cmd ? '' : s)))
  }

  const palette: { id: string; def: AgentDef; custom?: boolean }[] = useMemo(() => [
    { id: '', def: SHELL },
    ...AGENTS.map((a) => ({ id: a.id, def: a })),
    ...customs.map((c) => ({ id: c, def: resolveAgent(c), custom: true }))
  ], [customs])

  const usage = useMemo(() => {
    const m = new Map<string, number>()
    slots.forEach((s) => m.set(s, (m.get(s) ?? 0) + 1))
    return m
  }, [slots])

  const summary = [...usage.entries()]
    .map(([id, n]) => `${n}× ${id ? resolveAgent(id).label : 'shell'}`)
    .join('  ·  ')

  return (
    <div
      className={`loadout${compact ? ' compact' : ''}`}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === 'INPUT') return
        const n = Number(e.key)
        if (n >= 1 && n <= count) { setSelected(n - 1); e.preventDefault() }
      }}
    >
      {/* ---- hotbar ---- */}
      <div className="loadout-row">
        <span className="px-label">Hotbar · {count} {count === 1 ? 'pane' : 'panes'}</span>
        <div className="px seg">
          {COUNTS.map((n) => (
            <button
              key={n}
              className={`px seg-btn${count === n ? ' on' : ''}`}
              onClick={() => setCount(n)}
              title={`${n} ${n === 1 ? 'pane' : 'panes'}`}
            >
              <LayoutGlyph layout={LAYOUT_OF[n]} pixel={1} />
              <span>{n}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="hotbar" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, ${compact ? 46 : 54}px))` }}>
        {slots.map((id, i) => {
          const def = id ? resolveAgent(id) : SHELL
          return (
            <div key={i} className="hotbar-cell">
              <button
                className={`px px-slot hotbar-slot${i === selected ? ' sel' : ''}`}
                style={{ '--slot-accent': def.accent } as React.CSSProperties}
                onClick={() => { setSelected(i); playSound('focus') }}
                onContextMenu={(e) => { e.preventDefault(); clearSlot(i) }}
                title={`Slot ${i + 1}: ${def.builtin ? def.label : def.command}${id ? ' · right-click to clear' : ''}`}
              >
                <span className="hotbar-num">{i + 1}</span>
                <Mascot agent={def} pixel={compact ? 1.25 : 2} />
              </button>
              <span className="hotbar-name">{id ? def.short ?? def.label : 'shell'}</span>
            </div>
          )
        })}
      </div>

      {/* ---- inventory ---- */}
      <div className="loadout-row">
        <span className="px-label">Agents</span>
        <span className="hint">click → slot {selected + 1} · shift-click fills all</span>
      </div>

      <div className="inventory">
        {palette.map(({ id, def, custom }) => {
          const installed = id && !custom ? available[id] : undefined
          const used = usage.get(id) ?? 0
          return (
            <button
              key={id || 'shell'}
              className={`px agent-card${used ? ' used' : ''}${installed === false ? ' missing' : ''}`}
              style={{ '--card-accent': def.accent } as React.CSSProperties}
              onClick={(e) => place(id, e.shiftKey)}
              title={custom ? def.command : `${def.label}${def.command ? ` — runs \`${def.command}\`` : ' — a plain terminal'}`}
            >
              <Mascot agent={def} />
              <span className="agent-card-text">
                <span className="agent-card-name">{compact ? def.short ?? def.label : def.label}</span>
                <span className="agent-card-meta">
                  {installed === true && <><span className="dot ok" />ready</>}
                  {installed === false && 'not found'}
                  {installed === undefined && (custom ? def.command : def.maker)}
                </span>
              </span>
              {used > 0 && <span className="agent-card-count">×{used}</span>}
              {custom && (
                <span
                  className="agent-card-remove"
                  role="button"
                  title="Remove command"
                  onClick={(e) => { e.stopPropagation(); removeCustom(id) }}
                >
                  <Icon name="close" pixel={1} />
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="px px-field custom-cmd">
        <span className="custom-cmd-prompt">$</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }}
          placeholder="any other command, e.g. aider --model sonnet"
          spellCheck={false}
        />
        <button className="px btn btn-ghost custom-cmd-add" onClick={addCustom} disabled={!draft.trim()}>
          Add
        </button>
      </div>

      {/* ---- launch ---- */}
      <div className="loadout-footer">
        <div className="loadout-summary">
          {note && <div className="loadout-note">{note}</div>}
          <div>{summary}</div>
        </div>
        {onBack && (
          <button className="px btn btn-ghost" onClick={onBack}>
            <Icon name="chevronLeft" pixel={1.25} />
            Back
          </button>
        )}
        <button
          className="px btn btn-primary loadout-launch"
          disabled={launchDisabled}
          onClick={() => onLaunch({ agents: slots, count })}
        >
          <Icon name="play" pixel={1.25} />
          {launchLabel}
        </button>
      </div>
    </div>
  )
}

export default AgentConfigurator
