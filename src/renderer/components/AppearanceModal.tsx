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
            <span className="px-label">Scene</span>
            <div className="ap-scenes">
              <button
                className={`px ap-scene${s.scene === QUIET ? ' on' : ''}`}
                onClick={() => { s.setScene(QUIET); playSound('select') }}
                data-sound="none"
              >
                <span className="ap-scene-view ap-scene-quiet" />
                <span className="ap-scene-text">
                  <span className="ap-scene-name">Quiet</span>
                  <span className="ap-scene-blurb">No scene, just the dark</span>
                </span>
              </button>
              {SCENES.map((d) => (
                <button
                  key={d.id}
                  className={`px ap-scene${s.scene === d.id ? ' on' : ''}`}
                  onClick={() => pickScene(d.id)}
                  data-sound="none"
                >
                  <span className="ap-scene-view">
                    {d.mode === 'photo' && !s.sceneImage
                      ? <span className="ap-scene-empty"><Icon name="plus" pixel={1.25} /></span>
                      : <ScenePreview sceneId={d.id} image={s.sceneImage} intensity={s.sceneIntensity} />}
                  </span>
                  <span className="ap-scene-text">
                    <span className="ap-scene-name">{d.label}</span>
                    <span className="ap-scene-blurb">{d.blurb}</span>
                  </span>
                  {d.mode === 'photo' && s.sceneImage && (
                    <span
                      className="ap-scene-change"
                      role="button"
                      onClick={(e) => { e.stopPropagation(); fileRef.current?.click() }}
                    >
                      Change
                    </span>
                  )}
                </button>
              ))}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
            <div className="ap-scene-controls">
              <div className="px seg" role="radiogroup" aria-label="Scene style">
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
              <label className="ap-slider">
                <span>Light</span>
                <input
                  className="ap-range"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(s.sceneIntensity * 100)}
                  onChange={(e) => s.setSceneIntensity(Number(e.target.value) / 100)}
                  style={{ '--fill': `${Math.round(s.sceneIntensity * 100)}%` } as React.CSSProperties}
                />
              </label>
              <label className="ap-slider">
                <span>Glass</span>
                <input
                  className="ap-range"
                  type="range"
                  min={35}
                  max={100}
                  value={Math.round(s.paneGlass * 100)}
                  onChange={(e) => s.setPaneGlass(Number(e.target.value) / 100)}
                  style={{ '--fill': `${Math.round(((s.paneGlass - 0.35) / 0.65) * 100)}%` } as React.CSSProperties}
                />
              </label>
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
