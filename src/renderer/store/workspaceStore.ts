import { create } from 'zustand'
import { Workspace, PaneConfig, LayoutPreset, ViewState, AgentConfig } from '../types'

const NICKNAMES = [
  'Gizmo', 'Pickle', 'Mochi', 'Ziggy', 'Pepper', 'Waffle', 'Tofu', 'Boba',
  'Noodle', 'Waddles', 'Sushi', 'Panda', 'Mango', 'Pixel', 'Sparky',
  'Fizz', 'Kiwi', 'Taco', 'Maple', 'Yuzu', 'Nacho', 'Miso', 'Dango',
  'Kimchi', 'Wasabi', 'Soba', 'Udon', 'Okra', 'Sesame', 'Chili',
  'Curry', 'Basil', 'Mint', 'Olive', 'Peanut', 'Cashew', 'Walnut',
  'Biscuit', 'Nugget', 'Pudding', 'Sprout', 'Clover', 'Hazel', 'Juniper',
  'Rascal', 'Pippin', 'Wrigley', 'Zorro', 'Mimosa', 'Ramen', 'Gumbo',
  'Truffle', 'Fennel', 'Radish', 'Turnip', 'Burdock', 'Gnocchi'
]

const COLORS = [
  '#e3567c', '#e8885c', '#d4a373', '#eab308', '#8aca4a',
  '#4cc2a0', '#5cc8c8', '#6d8ae8', '#7c8cd4', '#b483d4',
  '#c47cb4', '#c47c6a', '#f06a8e', '#e0b080', '#5cd4b0',
  '#7d9af0', '#c494dc', '#6cc8d4', '#f0a060', '#60c0a0',
  '#a8b8e0', '#d8a0c0', '#e09878', '#78c8b0', '#b8a8d8',
  '#d0b888', '#88b8d0', '#c8a8a8', '#a0d0a0', '#d8a8d8'
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function freshNames(used: string[], count: number): string[] {
  const pool = shuffle(NICKNAMES.filter((n) => !used.includes(n)))
  return Array.from({ length: count }, (_, i) => pool[i] ?? pickRandom(NICKNAMES))
}

function getUniqueColors(exclude: string[], count: number): string[] {
  const available = COLORS.filter((c) => !exclude.includes(c))
  const shuffled = shuffle(available)
  return shuffled.slice(0, count)
}

function createPanes(count: number, agents?: string[]): PaneConfig[] {
  const shuffledNames = shuffle(NICKNAMES)
  const colors = getUniqueColors([], count)
  return Array.from({ length: count }, (_, i) => ({
    id: `pane-${Date.now()}-${i}`,
    name: shuffledNames[i % shuffledNames.length],
    color: colors[i],
    terminalId: null,
    status: 'starting' as const,
    exitCode: null,
    agent: agents?.[i % agents.length] || undefined
  }))
}

const LAYOUT_FOR_COUNT: Record<number, LayoutPreset> = { 1: 1, 2: '2v', 4: 4, 6: 6, 9: 9 }

interface WorkspaceState {
  view: ViewState
  workspaces: Workspace[]
  activeWorkspaceId: string | null
  activePaneId: string | null
  workspaceSwitchCount: number

  setView: (view: ViewState) => void
  createWorkspace: (name: string, cwd?: string, agentConfig?: AgentConfig) => void
  deleteWorkspace: (id: string) => void
  selectWorkspace: (id: string) => void
  updateWorkspaceAgentConfig: (wsId: string, config: AgentConfig) => void
  setLayout: (layout: LayoutPreset) => void
  renameWorkspace: (id: string, name: string) => void
  setWorkspaceLook: (id: string, look: { icon?: string; hue?: number }) => void
  renamePane: (paneId: string, name: string) => void
  setActivePane: (paneId: string) => void
  setPaneStatus: (paneId: string, status: PaneConfig['status'], exitCode?: number | null) => void
  setTerminalId: (paneId: string, terminalId: string) => void
  setPaneColor: (paneId: string, color: string) => void
  setPaneLiveAgent: (paneId: string, command: string | null) => void
  cycleLayout: (dir?: 1 | -1) => void
  focusPaneByOffset: (offset: number) => void
  closePane: (paneId: string) => void
  addPane: () => void
  goBackToLanding: () => void
}

interface PersistedState {
  view: ViewState
  workspaces: Workspace[]
  activeWorkspaceId: string | null
  activePaneId: string | null
}

function sanitizeForSave(state: WorkspaceState): PersistedState {
  return {
    view: state.view,
    activeWorkspaceId: state.activeWorkspaceId,
    activePaneId: state.activePaneId,
    workspaces: state.workspaces.map((w) => ({
      ...w,
      panes: w.panes.map((p) => ({
        ...p,
        terminalId: null,
        status: 'starting' as const,
        exitCode: null,
        liveAgent: null
      }))
    }))
  }
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  view: 'landing',
  workspaces: [],
  activeWorkspaceId: null,
  activePaneId: null,
  workspaceSwitchCount: 0,

  setView: (view) => set({ view }),

  createWorkspace: (name, cwd = '', agentConfig?: AgentConfig) => {
    const id = `ws-${Date.now()}`
    const count = agentConfig?.count || 4
    const agents = agentConfig?.agents
    const panes = createPanes(count, agents)
    const ws: Workspace = {
      id,
      name,
      cwd,
      panes,
      layout: LAYOUT_FOR_COUNT[count] || 4,
      createdAt: Date.now(),
      lastOpened: Date.now(),
      agentConfig: agentConfig || undefined
    }
    set((s) => ({
      workspaces: [...s.workspaces, ws],
      activeWorkspaceId: id,
      activePaneId: ws.panes[0]?.id || null,
      view: 'workspace',
      workspaceSwitchCount: s.workspaceSwitchCount + 1
    }))
  },

  deleteWorkspace: (id) => {
    set((s) => {
      const remaining = s.workspaces.filter((w) => w.id !== id)
      const wasActive = s.activeWorkspaceId === id
      if (remaining.length === 0) {
        return {
          workspaces: [],
          activeWorkspaceId: null,
          activePaneId: null,
          view: 'landing'
        }
      }
      const nextWs = wasActive ? remaining[0] : s.workspaces.find((w) => w.id === s.activeWorkspaceId)
      return {
        workspaces: remaining,
        activeWorkspaceId: wasActive ? remaining[0].id : s.activeWorkspaceId,
        activePaneId: wasActive ? remaining[0].panes[0]?.id || null : s.activePaneId
      }
    })
  },

  updateWorkspaceAgentConfig: (wsId: string, config: AgentConfig) => {
    const ws = get().workspaces.find((w) => w.id === wsId)
    if (!ws) return
    const count = config.count
    const agents = config.agents
    const panes = createPanes(count, agents)
    const isActive = get().activeWorkspaceId === wsId
    set((s) => ({
      workspaces: s.workspaces.map((w) =>
        w.id === wsId
          ? { ...w, panes, layout: LAYOUT_FOR_COUNT[count] || w.layout, agentConfig: config }
          : w
      ),
      activePaneId: isActive ? panes[0]?.id || null : s.activePaneId,
      workspaceSwitchCount: isActive ? s.workspaceSwitchCount + 1 : s.workspaceSwitchCount
    }))
  },

  selectWorkspace: (id) => {
    const ws = get().workspaces.find((w) => w.id === id)
    if (ws) {
      set({
        activeWorkspaceId: id,
        activePaneId: ws.panes[0]?.id || null,
        view: 'workspace',
        workspaceSwitchCount: get().workspaceSwitchCount + 1,
        workspaces: get().workspaces.map((w) =>
          w.id === id
            ? { ...w, lastOpened: Date.now() }
            : w
        )
      })
    }
  },

  setLayout: (layout) => {
    const wsId = get().activeWorkspaceId
    if (!wsId) return
    const ws = get().workspaces.find((w) => w.id === wsId)
    if (!ws) return
    if (ws.layout === layout) return

    const countMap: Record<string, number> = { 1: 1, '2v': 2, 4: 4, 6: 6, 9: 9 }
    const targetCount = countMap[String(layout)] || 4
    const currentPanes = [...ws.panes]
    let newPanes: PaneConfig[]

    if (targetCount > currentPanes.length) {
      const addCount = targetCount - currentPanes.length
      const usedColors = currentPanes.map((p) => p.color)
      const newColors = getUniqueColors(usedColors, addCount)
      const names = freshNames(currentPanes.map((p) => p.name), addCount)
      const additional = Array.from({ length: addCount }, (_, i) => ({
        id: `pane-${Date.now()}-${i}`,
        name: names[i],
        color: newColors[i],
        terminalId: null,
        status: 'starting' as const,
        exitCode: null
      }))
      newPanes = [...currentPanes, ...additional]
    } else {
      newPanes = currentPanes.slice(0, targetCount)
    }

    set((s) => ({
      workspaces: s.workspaces.map((w) =>
        w.id === wsId ? { ...w, panes: newPanes, layout } : w
      ),
      workspaceSwitchCount: s.workspaceSwitchCount + 1
    }))
  },

  renameWorkspace: (id, name) => {
    set((s) => ({
      workspaces: s.workspaces.map((w) =>
        w.id === id ? { ...w, name } : w
      )
    }))
  },

  setWorkspaceLook: (id, look) => {
    set((s) => ({
      workspaces: s.workspaces.map((w) => (w.id === id ? { ...w, ...look } : w))
    }))
  },

  renamePane: (paneId, name) => {
    set((s) => ({
      workspaces: s.workspaces.map((w) => ({
        ...w,
        panes: w.panes.map((p) => (p.id === paneId ? { ...p, name } : p))
      }))
    }))
  },

  setActivePane: (paneId) => set({ activePaneId: paneId }),

  setPaneStatus: (paneId, status, exitCode = null) => {
    set((s) => ({
      workspaces: s.workspaces.map((w) => ({
        ...w,
        panes: w.panes.map((p) =>
          p.id === paneId ? { ...p, status, exitCode } : p
        )
      }))
    }))
  },

  setTerminalId: (paneId, terminalId) => {
    set((s) => ({
      workspaces: s.workspaces.map((w) => ({
        ...w,
        panes: w.panes.map((p) =>
          p.id === paneId ? { ...p, terminalId } : p
        )
      }))
    }))
  },

  setPaneColor: (paneId, color) => {
    set((s) => ({
      workspaces: s.workspaces.map((w) => ({
        ...w,
        panes: w.panes.map((p) =>
          p.id === paneId ? { ...p, color } : p
        )
      }))
    }))
  },

  setPaneLiveAgent: (paneId, command) => {
    set((s) => ({
      workspaces: s.workspaces.map((w) =>
        w.panes.some((p) => p.id === paneId)
          ? { ...w, panes: w.panes.map((p) => (p.id === paneId ? { ...p, liveAgent: command } : p)) }
          : w
      )
    }))
  },

  cycleLayout: (dir = 1) => {
    const ws = get().workspaces.find((w) => w.id === get().activeWorkspaceId)
    if (!ws) return
    const order: LayoutPreset[] = [1, '2v', 4, 6, 9]
    const i = order.indexOf(ws.layout)
    get().setLayout(order[(i + dir + order.length) % order.length])
  },

  focusPaneByOffset: (offset) => {
    const { workspaces, activeWorkspaceId, activePaneId } = get()
    const ws = workspaces.find((w) => w.id === activeWorkspaceId)
    if (!ws || ws.panes.length === 0) return
    const i = Math.max(0, ws.panes.findIndex((p) => p.id === activePaneId))
    const next = ws.panes[(i + offset + ws.panes.length) % ws.panes.length]
    set({ activePaneId: next.id })
  },

  closePane: (paneId) => {
    const wsId = get().activeWorkspaceId
    if (!wsId) return
    set((s) => {
      const ws = s.workspaces.find((w) => w.id === wsId)
      const remaining = ws ? ws.panes.filter((p) => p.id !== paneId) : []
      const idx = ws ? ws.panes.findIndex((p) => p.id === paneId) : -1
      const nextActive = s.activePaneId === paneId
        ? (remaining[Math.min(idx, remaining.length - 1)]?.id ?? null)
        : s.activePaneId
      return {
        activePaneId: nextActive,
        workspaces: s.workspaces.map((w) =>
          w.id === wsId ? { ...w, panes: remaining } : w
        )
      }
    })
  },

  addPane: () => {
    const wsId = get().activeWorkspaceId
    if (!wsId) return
    const ws = get().workspaces.find((w) => w.id === wsId)
    if (!ws || ws.panes.length >= 9) return

    const usedColors = ws.panes.map((p) => p.color)
    const newColor = getUniqueColors(usedColors, 1)[0]
    const newPane: PaneConfig = {
      id: `pane-${Date.now()}`,
      name: freshNames(ws.panes.map((p) => p.name), 1)[0],
      color: newColor,
      terminalId: null,
      status: 'starting',
      exitCode: null
    }

    set((s) => ({
      workspaces: s.workspaces.map((w) =>
        w.id === wsId ? { ...w, panes: [...w.panes, newPane] } : w
      )
    }))
  },

  goBackToLanding: () => {
    set({ view: 'landing', activeWorkspaceId: null, activePaneId: null })
  }
}))

async function loadPersistedState() {
  try {
    const raw = await window.dzz.store.get('workspaceState')
    if (!raw) return
    const parsed: Partial<WorkspaceState> = typeof raw === 'string' ? JSON.parse(raw) : raw
    useWorkspaceStore.setState({
      view: parsed.view ?? 'landing',
      workspaces: parsed.workspaces ?? [],
      activeWorkspaceId: parsed.activeWorkspaceId ?? null,
      activePaneId: parsed.activePaneId ?? null,
      workspaceSwitchCount: 0
    })
  } catch {}
}
loadPersistedState()

let persistTimer: ReturnType<typeof setTimeout> | null = null
let lastSaved = ''

useWorkspaceStore.subscribe((state) => {
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    const json = JSON.stringify(sanitizeForSave(state))
    if (json === lastSaved) return
    lastSaved = json
    window.dzz.store.set('workspaceState', json)
  }, 300)
})
