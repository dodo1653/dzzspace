import React, { useEffect, useRef } from 'react'
import { SceneRenderer } from './engine'
import { sceneById } from './scenes'
import { onSceneEvent } from './events'
import { useSettingsStore } from '../store/settingsStore'

const FPS_FOCUSED = 24
const FPS_BLURRED = 10

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** The live scene behind the workspace. */
const SceneBackdrop: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<SceneRenderer | null>(null)
  const kick = useRef<() => void>(() => {})
  const sceneId = useSettingsStore((s) => s.scene)
  const style = useSettingsStore((s) => s.sceneStyle)
  const intensity = useSettingsStore((s) => s.sceneIntensity)
  const image = useSettingsStore((s) => s.sceneImage)

  // renderer, sizing and the frame loop live as long as the backdrop
  useEffect(() => {
    const canvas = canvasRef.current!
    const r = new SceneRenderer(canvas)
    rendererRef.current = r
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    let t = 0
    let last = performance.now()
    let timer = 0
    let raf = 0
    let dirty = true
    // keystrokes win: the scene skips frames for a moment after each key
    let quietUntil = 0

    // A timer, not a requestAnimationFrame poll: the loop only wakes when it
    // is going to draw (24 times a second), instead of on every display
    // refresh (144 on a fast monitor) just to decide to skip.
    const schedule = (ms: number) => {
      if (timer || raf) return
      timer = window.setTimeout(() => { timer = 0; raf = requestAnimationFrame(draw) }, Math.max(0, ms))
    }
    const draw = (now: number) => {
      raf = 0
      if (document.hidden) return
      const still = reduced.matches
      if (!still && now < quietUntil) { schedule(quietUntil - now); return }
      if (!still || dirty) {
        const dt = Math.min(0.1, (now - last) / 1000)
        last = now
        if (!still) t += dt
        r.render(t, still ? 0 : dt)
        dirty = false
      }
      if (!still) {
        const fps = document.hasFocus() ? FPS_FOCUSED : FPS_BLURRED
        schedule(1000 / fps - (performance.now() - now))
      }
    }
    const start = () => {
      last = performance.now()
      schedule(0)
    }
    kick.current = () => { dirty = true; start() }
    const onKey = () => { quietUntil = performance.now() + 150 }
    window.addEventListener('keydown', onKey, true)

    const ro = new ResizeObserver(() => {
      r.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1)
      kick.current()
    })
    ro.observe(canvas)

    const onVis = () => { if (!document.hidden) start() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', start)
    reduced.addEventListener('change', kick.current)
    const offEvent = onSceneEvent((e) => r.event(e))
    start()

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey, true)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', start)
      reduced.removeEventListener('change', kick.current)
      offEvent()
      r.dispose()
      rendererRef.current = null
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const def = sceneById(sceneId)
    if (!def) return
    const needsImage = def.mode === 'photo'
    ;(needsImage ? loadImage(image) : Promise.resolve(null)).then((img) => {
      if (cancelled || !rendererRef.current) return
      rendererRef.current.setScene(def, def.create({ image: img }))
      kick.current()
    })
    return () => { cancelled = true }
  }, [sceneId, image])

  useEffect(() => {
    rendererRef.current?.setOptions({ style, intensity })
    kick.current()
  }, [style, intensity])

  return <canvas ref={canvasRef} className="scene-backdrop" aria-hidden />
}

export default React.memo(SceneBackdrop)
