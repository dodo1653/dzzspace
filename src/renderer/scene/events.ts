// Tiny bus so agent activity can nudge the backdrop (a finished agent
// sends a few bubbles up, a ping sends a shooting star) without the
// activity store knowing anything about rendering.

export type SceneEvent = 'done' | 'bell'

type Listener = (e: SceneEvent) => void
const listeners = new Set<Listener>()

export function emitSceneEvent(e: SceneEvent) {
  listeners.forEach((l) => l(e))
}

export function onSceneEvent(l: Listener): () => void {
  listeners.add(l)
  return () => { listeners.delete(l) }
}
