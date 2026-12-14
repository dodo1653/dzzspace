import React, { Component, useEffect, useRef, useState } from 'react'
import SideRays from './components/SideRays'
import SceneBackdrop from './scene/SceneBackdrop'
import { QUIET } from './scene/scenes'
import TitleBar from './components/TitleBar'
import LandingScreen from './components/LandingScreen'
import Sidebar from './components/Sidebar'
import TerminalGrid from './components/TerminalGrid'
import LoadoutModal from './components/LoadoutModal'
import AppearanceModal from './components/AppearanceModal'
import { useWorkspaceStore } from './store/workspaceStore'
import { useSettingsStore } from './store/settingsStore'
import { useKeyboard } from './hooks/useKeyboard'

class ErrorBoundary extends Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidCatch(error: Error) { console.error('[ErrorBoundary]', error) }
  render() {
    if (this.state.error) {
      return (
        <div className="crash">
          <div className="px-label">Something broke</div>
          <pre className="crash-msg">{this.state.error.message}</pre>
          <pre className="crash-stack">{this.state.error.stack}</pre>
          <button className="px btn" onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      )
    }
    return this.props.children
  }
}

const App: React.FC = () => {
  const view = useWorkspaceStore((s) => s.view)
  const sidebarVisible = useSettingsStore((s) => s.sidebarVisible)
  const scene = useSettingsStore((s) => s.scene)

  // The sidebar's slide runs on transforms: the layout (and so every terminal)
  // changes size once, at the start, and the sidebar and grid glide from
  // where they were. Animating the width instead reflowed the terminals on
  // every frame, which is what flickered.
  const [slide, setSlide] = useState<'' | 'in' | 'out'>('')
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    setSlide(sidebarVisible ? 'in' : 'out')
    const t = window.setTimeout(() => setSlide(''), 260)
    return () => window.clearTimeout(t)
  }, [sidebarVisible])

  useKeyboard()

  return (
    <ErrorBoundary>
      <div className="app-root">
        {view === 'landing' && scene === QUIET && (
          <div className="rays-layer">
            <SideRays
              speed={2.5}
              rayColor1="#EAB308"
              rayColor2="#96c8ff"
              intensity={2}
              spread={2}
              origin="top-right"
              tilt={0}
              saturation={1.5}
              blend={0.75}
              falloff={1.6}
              opacity={1.0}
            />
          </div>
        )}

        {scene !== QUIET && <SceneBackdrop />}
        {scene !== QUIET && <div className="scene-vignette" />}

        <TitleBar />

        {view === 'landing' && <LandingScreen />}

        <div className={`workspace-view${slide ? ` sb-slide-${slide}` : ''}`} style={{ display: view === 'workspace' ? 'flex' : 'none' }}>
          <div className={`sidebar-wrap${sidebarVisible ? '' : ' collapsed'}`}>
            <Sidebar />
          </div>
          <TerminalGrid />
        </div>

        <LoadoutModal />
        <AppearanceModal />
      </div>
    </ErrorBoundary>
  )
}

export default App
