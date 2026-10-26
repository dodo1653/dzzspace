import { useEffect, useState } from 'react'
import { AGENTS } from '../utils/agents'

type Availability = Record<string, boolean>

let cache: Availability | null = null
let inflight: Promise<Availability> | null = null

function detectAll(): Promise<Availability> {
  if (cache) return Promise.resolve(cache)
  if (!inflight) {
    const names = AGENTS.flatMap((a) => [a.command, ...(a.aliases ?? []).filter((n) => /^[\w.-]+$/.test(n))])
    inflight = (window.dzz.cli?.detect(names) ?? Promise.resolve({} as Availability))
      .then((found) => {
        const byAgent: Availability = {}
        for (const a of AGENTS) {
          if (!window.dzz.cli) continue
          byAgent[a.id] = [a.command, ...(a.aliases ?? [])].some((n) => found[n])
        }
        cache = byAgent
        return byAgent
      })
      .catch(() => ({}))
      .finally(() => { inflight = null })
  }
  return inflight
}

/** agent id → installed? (missing key = unknown, e.g. detection unsupported) */
export function useCliAvailability(): Availability {
  const [state, setState] = useState<Availability>(cache ?? {})
  useEffect(() => {
    let alive = true
    detectAll().then((r) => { if (alive) setState(r) })
    return () => { alive = false }
  }, [])
  return state
}

export function refreshCliAvailability() {
  cache = null
}
