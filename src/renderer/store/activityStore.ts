import { create } from 'zustand'
import { playSound } from '../utils/sound'
import { emitSceneEvent } from '../scene/events'

// a soft chime when an unfocused agent finishes or rings the bell
let lastChime = 0
function chime(kind: 'done' | 'bell') {
  const now = performance.now()
  if (now - lastChime < 1500) return
  lastChime = now
  playSound(kind)
  emitSceneEvent(kind)
}

// Tracks what each pane is doing so unfocused agents can signal
// "working" and "finished" without anyone watching their output.
export type Activity = 'idle' | 'busy' | 'done' | 'bell'

interface ActivityState {
  byPane: Record<string, Activity>
  focused: string | null
  set: (paneId: string, a: Activity) => void
}

export const useActivityStore = create<ActivityState>((set) => ({
  byPane: {},
  focused: null,
  set: (paneId, a) => set((s) => (s.byPane[paneId] === a ? s : { byPane: { ...s.byPane, [paneId]: a } }))
}))

const lastOutput = new Map<string, number>()
const busySince = new Map<string, number>()
const QUIET_MS = 1400
const MIN_BUSY_MS = 2200

export function noteOutput(paneId: string) {
  const now = performance.now()
  lastOutput.set(paneId, now)
  if (!busySince.has(paneId)) busySince.set(paneId, now)
  const s = useActivityStore.getState()
  if (s.byPane[paneId] !== 'busy' && s.byPane[paneId] !== 'bell' && now - busySince.get(paneId)! > 400) {
    s.set(paneId, 'busy')
  }
}

export function noteBell(paneId: string) {
  const s = useActivityStore.getState()
  if (s.focused !== paneId && s.byPane[paneId] !== 'bell') { s.set(paneId, 'bell'); chime('bell') }
}

export function setFocusedPane(paneId: string | null) {
  const s = useActivityStore.getState()
  useActivityStore.setState({ focused: paneId })
  if (paneId) {
    const cur = s.byPane[paneId]
    if (cur === 'done' || cur === 'bell') s.set(paneId, 'idle')
  }
}

export function forgetPane(paneId: string) {
  lastOutput.delete(paneId)
  busySince.delete(paneId)
  useActivityStore.setState((s) => {
    const { [paneId]: _, ...rest } = s.byPane
    return { byPane: rest }
  })
}

setInterval(() => {
  const now = performance.now()
  const s = useActivityStore.getState()
  for (const [paneId, t] of lastOutput) {
    if (now - t < QUIET_MS) continue
    const started = busySince.get(paneId) ?? t
    busySince.delete(paneId)
    lastOutput.delete(paneId)
    const cur = s.byPane[paneId]
    if (cur === 'bell') continue
    const longRun = t - started >= MIN_BUSY_MS
    const finished = longRun && s.focused !== paneId
    s.set(paneId, finished ? 'done' : 'idle')
    if (finished) chime('done')
  }
}, 500)
