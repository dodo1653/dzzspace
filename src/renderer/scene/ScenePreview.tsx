import React, { useEffect, useRef } from 'react'
import { MiniScene } from './engine'
import { sceneById } from './scenes'
import { loadImage } from './SceneBackdrop'

const W = 120
const H = 68
const FPS = 12

/** Live, CPU-shaded thumbnail of a scene for the appearance picker. */
const ScenePreview: React.FC<{ sceneId: string; image?: string; intensity: number }> = ({ sceneId, image = '', intensity }) => {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const def = sceneById(sceneId)
    const canvas = ref.current
    if (!def || !canvas) return
    let timer = 0
    let alive = true
    let mini: MiniScene | null = null
    let t = 0
    let last = performance.now()

    // a plain timer at the preview's own frame rate (no per-refresh polling)
    const loop = () => {
      if (!alive || !mini) return
      const now = performance.now()
      const dt = Math.min(0.2, (now - last) / 1000)
      last = now
      t += dt
      mini.render(t, dt)
      timer = window.setTimeout(loop, 1000 / FPS)
    }

    ;(def.mode === 'photo' ? loadImage(image) : Promise.resolve(null)).then((img) => {
      if (!alive) return
      mini = new MiniScene(canvas, def, def.create({ image: img }), intensity)
      mini.render(0, 0)
      last = performance.now()
      timer = window.setTimeout(loop, 1000 / FPS)
    })
    return () => { alive = false; clearTimeout(timer) }
  }, [sceneId, image, intensity])

  return <canvas ref={ref} className="scene-preview" width={W} height={H} aria-hidden />
}

export default ScenePreview
