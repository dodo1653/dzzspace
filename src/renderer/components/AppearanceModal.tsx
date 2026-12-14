import React, { useEffect, useRef } from 'react'
import { Icon } from './pixel/Sprite'
import { useUiStore } from '../store/uiStore'
import { useSettingsStore, FONT_MIN, FONT_MAX } from '../store/settingsStore'
import { UI_FONTS } from '../utils/themes'
import { playSound } from '../utils/sound'
import ScenePreview from '../scene/ScenePreview'
import { SCENES, QUIET } from '../scene/scenes'

/** Shrink a picked image to a small JPEG so it can live in the settings file. */
function toSceneImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, 720 / Math.max(img.naturalWidth, img.naturalHeight))
      const c = document.createElement('canvas')
      c.width = Math.round(img.naturalWidth * k)
      c.height = Math.round(img.naturalHeight * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.86))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable image')) }
    img.src = url
  })
}

const AppearanceModal: React.FC = () => {
  const open = useUiStore((s) => s.modal?.type === 'appearance')
  const closeModal = useUiStore((s) => s.closeModal)
  const s = useSettingsStore()
  const fileRef = useRef<HTMLInputElement>(null)

  const pickScene = (id: string) => {
    const def = SCENES.find((d) => d.id === id)
    if (def?.mode === 'photo' && !s.sceneImage) { fileRef.current?.click(); return }
    s.setScene(id)
    if (def?.theme) s.setTheme(def.theme)
    playSound('select')
  }

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      s.setSceneImage(await toSceneImage(file))
      s.setScene('photo')
      playSound('select')
    } catch {}
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); closeModal() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, closeModal])

  if (!open) return null

  const current = s.scene === QUIET ? 'Quiet' : SCENES.find((d) => d.id === s.scene)?.label ?? ''
  const pct = (v: number) => `${Math.round(v * 100)}%`

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal() }}>
      <div className="px modal appearance dlg" role="dialog" aria-modal="true" aria-label="Appearance">
        <header className="dlg-head">
          <span className="dlg-title">Appearance</span>
          <button className="px icon-btn" onClick={closeModal} title="Close (Esc)">
            <Icon name="close" pixel={1} />
          </button>
        </header>

        <div className="dlg-body">
          <section className="dlg-group">
            <div className="dlg-group-head">
              <span className="dlg-label">Scene</span>
              <span className="dlg-value">{current}</span>
            </div>
            <div className="sc-grid">
              <button
                className={`sc-tile${s.scene === QUIET ? ' on' : ''}`}
                onClick={() => { s.setScene(QUIET); playSound('select') }}
                title="No scene, just the dark"
                data-sound="none"
              >
                <span className="sc-thumb sc-thumb-quiet" />
                <span className="sc-name">Quiet</span>
              </button>
              {SCENES.map((d) => (
                <button
                  key={d.id}
                  className={`sc-tile${s.scene === d.id ? ' on' : ''}`}
                  onClick={() => pickScene(d.id)}
                  title={d.blurb}
                  data-sound="none"
                >
                  <span className="sc-thumb">
                    {d.mode === 'photo' && !s.sceneImage
                      ? <span className="sc-thumb-empty"><Icon name="plus" pixel={1} /></span>
                      : <ScenePreview sceneId={d.id} image={s.sceneImage} intensity={s.sceneIntensity} />}
                  </span>
                  <span className="sc-name">{d.label}</span>
                  {d.mode === 'photo' && s.sceneImage && (
                    <span className="sc-change" role="button" onClick={(e) => { e.stopPropagation(); fileRef.current?.click() }}>
                      Change
                    </span>
                  )}
                </button>
              ))}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          </section>

          <section className="dlg-group dlg-list">
            <div className="dlg-row">
              <span className="dlg-row-label">Style</span>
              <div className="px seg dlg-seg" role="radiogroup" aria-label="Scene style">
                {(['ascii', 'pixels'] as const).map((st) => (
                  <button
                    key={st}
                    role="radio"
                    aria-checked={s.sceneStyle === st}
                    className={`px seg-btn${s.sceneStyle === st ? ' on' : ''}`}
                    data-sound="toggle"
                    onClick={() => s.setSceneStyle(st)}
                  >
                    {st === 'ascii' ? 'ASCII' : 'Pixels'}
                  </button>
                ))}
              </div>
            </div>

            <label className="dlg-row">
              <span className="dlg-row-label">Light</span>
              <input
                className="ap-range dlg-range"
                type="range"
                min={0}
                max={100}
                value={Math.round(s.sceneIntensity * 100)}
                onChange={(e) => s.setSceneIntensity(Number(e.target.value) / 100)}
                style={{ '--fill': pct(s.sceneIntensity) } as React.CSSProperties}
              />
              <span className="dlg-num">{pct(s.sceneIntensity)}</span>
            </label>

            <label className="dlg-row">
              <span className="dlg-row-label">Glass</span>
              <input
                className="ap-range dlg-range"
                type="range"
                min={35}
                max={100}
                value={Math.round(s.paneGlass * 100)}
                onChange={(e) => s.setPaneGlass(Number(e.target.value) / 100)}
                style={{ '--fill': `${Math.round(((s.paneGlass - 0.35) / 0.65) * 100)}%` } as React.CSSProperties}
              />
              <span className="dlg-num">{pct(s.paneGlass)}</span>
            </label>

            <div className="dlg-row">
              <span className="dlg-row-label">Interface font</span>
              <div className="px seg dlg-seg" role="radiogroup" aria-label="Interface font">
                {UI_FONTS.map((f) => (
                  <button
                    key={f.id}
                    role="radio"
                    aria-checked={s.uiFont === f.id}
                    className={`px seg-btn${s.uiFont === f.id ? ' on' : ''}`}
                    style={{ fontFamily: f.family }}
                    onClick={() => { s.setUiFont(f.id); playSound('select') }}
                    data-sound="none"
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="dlg-row">
              <span className="dlg-row-label">Terminal text</span>
              <div className="px seg dlg-seg dlg-stepper">
                <button className="px seg-btn" data-sound="toggle" onClick={() => s.zoom(-1)} disabled={s.fontSize <= FONT_MIN} aria-label="Smaller">−</button>
                <span className="dlg-num">{s.fontSize}px</span>
                <button className="px seg-btn" data-sound="toggle" onClick={() => s.zoom(1)} disabled={s.fontSize >= FONT_MAX} aria-label="Larger">+</button>
              </div>
            </div>

            <div className="dlg-row">
              <span className="dlg-row-label">Sounds</span>
              <input
                className="ap-range dlg-range"
                type="range"
                min={0}
                max={100}
                value={Math.round(s.soundVolume * 100)}
                disabled={!s.soundEnabled}
                onChange={(e) => s.setSoundVolume(Number(e.target.value) / 100)}
                onMouseUp={() => playSound('tap')}
                style={{ '--fill': pct(s.soundVolume) } as React.CSSProperties}
              />
              <button
                className={`dlg-switch${s.soundEnabled ? ' on' : ''}`}
                role="switch"
                aria-checked={s.soundEnabled}
                aria-label="Sounds"
                data-sound="toggle"
                onClick={s.toggleSound}
              >
                <i />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default AppearanceModal
