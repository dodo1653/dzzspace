import React, { useEffect } from 'react'
import { Icon } from './pixel/Sprite'
import { useUiStore } from '../store/uiStore'
import { useSettingsStore, FONT_MIN, FONT_MAX } from '../store/settingsStore'
import { THEMES, UI_FONTS } from '../utils/themes'
import { playSound } from '../utils/sound'

const AppearanceModal: React.FC = () => {
  const open = useUiStore((s) => s.modal?.type === 'appearance')
  const closeModal = useUiStore((s) => s.closeModal)
  const s = useSettingsStore()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); closeModal() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, closeModal])

  if (!open) return null

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal() }}>
      <div className="px modal appearance" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <div className="px-label modal-kicker">Appearance</div>
            <div className="modal-title">Make it yours</div>
          </div>
          <button className="px icon-btn" onClick={closeModal} title="Close (Esc)">
            <Icon name="close" pixel={1.25} />
          </button>
        </div>

        <div className="modal-body">
          <section className="ap-section">
            <span className="px-label">Theme</span>
            <div className="ap-themes">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  className={`px ap-theme${s.theme === t.id ? ' on' : ''}`}
                  style={{ '--sa': t.gradA, '--sb': t.gradB, '--sc': t.accent } as React.CSSProperties}
                  onClick={() => { s.setTheme(t.id); playSound('select') }}
                  data-sound="none"
                >
                  <span className="ap-theme-swatch">
                    {s.theme === t.id && <Icon name="check" pixel={1.25} />}
                  </span>
                  <span className="ap-theme-name">{t.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="ap-section">
            <span className="px-label">Interface font</span>
            <div className="ap-fonts">
              {UI_FONTS.map((f) => (
                <button
                  key={f.id}
                  className={`px ap-font${s.uiFont === f.id ? ' on' : ''}`}
                  onClick={() => { s.setUiFont(f.id); playSound('select') }}
                  data-sound="none"
                >
                  <span className="ap-font-sample" style={{ fontFamily: f.family }}>Aa</span>
                  <span className="ap-font-name" style={{ fontFamily: f.family }}>{f.label}</span>
                </button>
              ))}
            </div>
          </section>

          <div className="ap-row">
            <section className="ap-section">
              <span className="px-label">Terminal text</span>
              <div className="px seg ap-size">
                <button className="px seg-btn" data-sound="toggle" onClick={() => s.zoom(-1)} disabled={s.fontSize <= FONT_MIN}>−</button>
                <span className="ap-size-value">{s.fontSize}px</span>
                <button className="px seg-btn" data-sound="toggle" onClick={() => s.zoom(1)} disabled={s.fontSize >= FONT_MAX}>+</button>
              </div>
            </section>

            <section className="ap-section ap-grow">
              <span className="px-label">Sounds</span>
              <div className="ap-sound">
                <button className={`px seg-btn ap-sound-toggle${s.soundEnabled ? ' on' : ''}`} data-sound="toggle" onClick={s.toggleSound}>
                  <Icon name={s.soundEnabled ? 'sound' : 'mute'} pixel={1.25} />
                  {s.soundEnabled ? 'On' : 'Off'}
                </button>
                <input
                  className="ap-range"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(s.soundVolume * 100)}
                  disabled={!s.soundEnabled}
                  onChange={(e) => s.setSoundVolume(Number(e.target.value) / 100)}
                  onMouseUp={() => playSound('tap')}
                  style={{ '--fill': `${Math.round(s.soundVolume * 100)}%` } as React.CSSProperties}
                />
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AppearanceModal
