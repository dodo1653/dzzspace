import React, { useState, useEffect } from 'react'
import logoImage from '../assets/logo.png'
import { useWorkspaceStore } from '../store/workspaceStore'
import { IconTrash } from './icons'
import { playLandingClick, playLandingCreate, playLandingSwitch, playLandingDelete, playLandingHover } from '../utils/sound'
import AgentConfigurator from './AgentConfigurator'

function truncatePath(path: string, maxLen = 40): string {
  if (path.length <= maxLen) return path
  const head = path.slice(0, 18)
  const tail = path.slice(-18)
  return `${head}...${tail}`
}

function shortDir(path: string): string {
  if (!path) return ''
  const parts = path.replace(/\\/g, '/').split('/')
  if (parts.length <= 2) return path
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`
}

const StepIndicator: React.FC<{ current: number }> = ({ current }) => (
  <div style={{
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    gap: 0, marginBottom: 16
  }}>
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      fontFamily: 'var(--font-sans)',
      fontSize: 9, fontWeight: 500,
      letterSpacing: '0.06em',
      color: current >= 1 ? 'var(--accent)' : 'var(--dim)',
      opacity: current >= 1 ? 1 : 0.4
    }}>
      <span style={{
        width: 16, height: 16, borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 8, fontWeight: 600,
        background: current >= 1 ? 'rgba(212,163,115,0.15)' : 'rgba(255,255,255,0.03)',
        border: `0.5px solid ${current >= 1 ? 'rgba(212,163,115,0.3)' : 'rgba(255,255,255,0.05)'}`,
        color: current >= 1 ? 'var(--accent)' : 'var(--dim)',
        transition: 'all 0.3s ease'
      }}>
        {current > 1 ? '✓' : '1'}
      </span>
      Setup
    </div>
    <div style={{
      width: 28, height: 0.5,
      background: current > 1
        ? 'linear-gradient(90deg, rgba(212,163,115,0.3), rgba(212,163,115,0.15))'
        : 'rgba(255,255,255,0.04)',
      margin: '0 8px',
      transition: 'all 0.4s ease'
    }} />
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      fontFamily: 'var(--font-sans)',
      fontSize: 9, fontWeight: 500,
      letterSpacing: '0.06em',
      color: current >= 2 ? 'var(--accent)' : 'var(--dim)',
      opacity: current >= 2 ? 1 : 0.4
    }}>
      <span style={{
        width: 16, height: 16, borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 8, fontWeight: 600,
        background: current >= 2 ? 'rgba(212,163,115,0.15)' : 'rgba(255,255,255,0.03)',
        border: `0.5px solid ${current >= 2 ? 'rgba(212,163,115,0.3)' : 'rgba(255,255,255,0.05)'}`,
        color: current >= 2 ? 'var(--accent)' : 'var(--dim)',
        transition: 'all 0.3s ease'
      }}>
        {current > 2 ? '✓' : '2'}
      </span>
      Agents
    </div>
  </div>
)

const LandingScreen: React.FC = () => {
  const workspaces = useWorkspaceStore((s) => s.workspaces)
  const createWorkspace = useWorkspaceStore((s) => s.createWorkspace)
  const selectWorkspace = useWorkspaceStore((s) => s.selectWorkspace)
  const deleteWorkspace = useWorkspaceStore((s) => s.deleteWorkspace)

  const [name, setName] = useState('')
  const [dir, setDir] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [agentConfig, setAgentConfig] = useState({ agents: [] as string[], count: 4 })
  const [step, setStep] = useState<'setup' | 'agents'>('setup')
  const [fadeDir, setFadeDir] = useState<'in' | 'out'>('in')

  useEffect(() => {
    if (showCreate) { setStep('setup'); setFadeDir('in') }
  }, [showCreate])

  const handleBrowse = async () => {
    const selected = await window.dzz.dialog.selectDirectory()
    if (selected) { setDir(selected); playLandingClick() }
  }

  const handleNext = () => {
    setFadeDir('out')
    setTimeout(() => { setStep('agents'); setFadeDir('in') }, 180)
    playLandingClick()
  }

  const handleBack = () => {
    setFadeDir('out')
    setTimeout(() => { setStep('setup'); setFadeDir('in') }, 180)
    playLandingClick()
  }

  const handleCreate = (config: { agents: string[]; count: number }) => {
    const wsName = name.trim() || `workspace-${workspaces.length + 1}`
    const hasAgents = config.agents.length > 0
    createWorkspace(wsName, dir, hasAgents ? config : undefined)
    playLandingCreate()
    setName(''); setDir(''); setAgentConfig({ agents: [], count: 4 }); setShowCreate(false)
  }

  const handleCancel = () => {
    setName(''); setDir(''); setAgentConfig({ agents: [], count: 4 }); setShowCreate(false)
  }

  const handleSelect = (id: string) => { selectWorkspace(id); playLandingSwitch() }
  const handleDelete = (id: string) => { deleteWorkspace(id); playLandingDelete() }

  const sorted = [...workspaces].sort((a, b) => b.lastOpened - a.lastOpened)
  const stepNum = step === 'setup' ? 1 : 2

  const formContent = (
    <div className="landing-scroll">
      <StepIndicator current={stepNum} />
      <div style={{
        animation: fadeDir === 'in'
          ? 'landing-fade-in 200ms ease-out both'
          : 'landing-fade-out 180ms ease-in both',
        position: 'relative'
      }}>
        {step === 'setup' ? (
          <SetupStep
            name={name} onNameChange={setName}
            dir={dir} onBrowse={handleBrowse}
            onNext={handleNext} onCancel={handleCancel}
            hasDir={!!dir}
          />
        ) : (
          <AgentStep
            agentConfig={agentConfig}
            onChange={setAgentConfig}
            onCreate={handleCreate}
            onBack={handleBack}
            onCancel={handleCancel}
          />
        )}
      </div>
    </div>
  )

  const emptyFormContent = (
    <div>
      <StepIndicator current={stepNum} />
      <div style={{
        animation: fadeDir === 'in'
          ? 'landing-fade-in 200ms ease-out both'
          : 'landing-fade-out 180ms ease-in both',
        position: 'relative'
      }}>
        {step === 'setup' ? (
          <SetupStep
            name={name} onNameChange={setName}
            dir={dir} onBrowse={handleBrowse}
            onNext={handleNext} onCancel={() => {}}
            hasDir={!!dir}
          />
        ) : (
          <AgentStep
            agentConfig={agentConfig}
            onChange={setAgentConfig}
            onCreate={handleCreate}
            onBack={handleBack}
            onCancel={() => { setName(''); setDir(''); setAgentConfig({ agents: [], count: 4 }); setShowCreate(false) }}
          />
        )}
      </div>
    </div>
  )

  return (
    <div style={{
      position: 'absolute', top: 'var(--title-bar-height)', left: 0, right: 0, bottom: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 10
    }}>
      <div className="hero-panel" style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        gap: 28,
        width: 600, padding: '0 28px',
        position: 'relative'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            position: 'relative',
            width: 100, height: 100,
            margin: '0 auto 22px',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <div style={{
              position: 'absolute', inset: -6,
              background: 'radial-gradient(ellipse at 50% 50%, rgba(212,163,115,0.06) 0%, transparent 70%)',
              borderRadius: '50%', pointerEvents: 'none'
            }} />
            <div style={{
              position: 'absolute', inset: 0,
              borderRadius: 20,
              boxShadow: '0 10px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(212,163,115,0.06), inset 0 0 20px rgba(0,0,0,0.2)',
              pointerEvents: 'none'
            }} />
            <img src={logoImage} alt="dzzspace" style={{
              width: '100%', height: '100%', borderRadius: 16,
              objectFit: 'contain', display: 'block', position: 'relative', zIndex: 1
            }} />
          </div>
          <h1 className="hero-title" style={{
            fontFamily: "'Press Start 2P', monospace",
            fontSize: 40, fontWeight: 400,
            letterSpacing: '0.04em', marginBottom: 18, lineHeight: 1.2,
            textRendering: 'geometricPrecision',
            background: 'linear-gradient(135deg, #f0e6d0 0%, #d4a373 45%, #c8955a 70%, #b88a5a 100%)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            animation: 'shimmer 4s ease-in-out infinite'
          }}>
            dzzspace
          </h1>
          <p className="hero-subtitle" style={{
            fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 400,
            letterSpacing: '0.22em', textTransform: 'uppercase',
            color: 'var(--dim)', textRendering: 'geometricPrecision'
          }}>
            multi-terminal workspace
          </p>
        </div>

        <div className="hero-panel-inner" style={{
          width: '100%',
          background: 'var(--panel)',
          border: '2px solid rgba(255,255,255,0.05)',
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 8px 40px rgba(212, 163, 115, 0.08), 0 4px 20px rgba(0,0,0,0.4), 0 0 0 1px rgba(212,163,115,0.03)',
          transition: 'box-shadow 0.3s ease'
        }}
          onMouseEnter={(e) => {
            e.currentTarget.style.boxShadow = '0 10px 52px rgba(212, 163, 115, 0.14), 0 4px 28px rgba(0,0,0,0.45), 0 0 0 1px rgba(212,163,115,0.08)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = '0 8px 40px rgba(212, 163, 115, 0.08), 0 4px 20px rgba(0,0,0,0.4), 0 0 0 1px rgba(212,163,115,0.03)'
          }}
        >
          {sorted.length > 0 && (
            <>
              <div style={{
                padding: '16px 22px 12px',
                display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
                borderBottom: '1.5px solid rgba(255,255,255,0.03)',
                flexShrink: 0
              }}>
                <span style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: 10, fontWeight: 500,
                  letterSpacing: '0.1em', textTransform: 'uppercase',
                  color: 'var(--muted)'
                }}>
                  Workspaces
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10,
                  color: 'var(--dim)',
                  padding: '2px 8px', borderRadius: 4,
                  background: 'rgba(255,255,255,0.02)'
                }}>
                  {sorted.length}
                </span>
              </div>

              <div className="landing-scroll">
                <div style={{ padding: '2px 0 4px' }}>
                  {sorted.map((ws, idx) => {
                    const isHovered = hovered === ws.id
                    return (
                      <div
                        key={ws.id}
                        className="workspace-item"
                        style={{ animationDelay: `${600 + idx * 60}ms` }}
                        onClick={() => handleSelect(ws.id)}
                        onMouseEnter={() => { setHovered(ws.id); playLandingHover() }}
                        onMouseLeave={() => setHovered(null)}
                      >
                        <div style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '11px 22px',
                          cursor: 'pointer',
                          borderLeft: isHovered ? '2px solid var(--accent)' : '2px solid transparent',
                          background: isHovered ? 'rgba(255,255,255,0.018)' : 'transparent',
                          transition: 'all 0.18s ease',
                          margin: '1px 0',
                          position: 'relative'
                        }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontFamily: 'var(--font-sans)',
                              fontSize: 13, fontWeight: 420,
                              color: isHovered ? '#f0f0f5' : 'var(--text)',
                              letterSpacing: '-0.01em', marginBottom: 2,
                              transition: 'color 0.18s ease'
                            }}>
                              {ws.name}
                            </div>
                            <div style={{
                              display: 'flex', alignItems: 'center', gap: 6,
                              fontSize: 10, color: 'var(--dim)',
                              fontFamily: 'var(--font-mono)'
                            }}>
                              <span>{ws.panes.length} pane{ws.panes.length !== 1 ? 's' : ''}</span>
                              {ws.cwd && (
                                <>
                                  <span style={{ opacity: 0.3 }}>/</span>
                                  <span style={{ opacity: 0.5 }}>{shortDir(ws.cwd)}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDelete(ws.id) }}
                            style={{
                              padding: 4, borderRadius: 3,
                              color: 'var(--dim)',
                              transition: 'all 0.15s ease',
                              display: 'flex', flexShrink: 0,
                              opacity: isHovered ? 0.6 : 0, marginLeft: 10
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = 'var(--error)'
                              e.currentTarget.style.background = 'rgba(227,86,124,0.08)'
                              e.currentTarget.style.opacity = '1'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = 'var(--dim)'
                              e.currentTarget.style.background = 'transparent'
                              e.currentTarget.style.opacity = '0.6'
                            }}
                          >
                            <IconTrash size={11} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div style={{
                  padding: '6px 22px 18px',
                  borderTop: '1.5px solid rgba(255,255,255,0.03)'
                }}>
                  {!showCreate ? (
                    <button
                      onClick={() => { setShowCreate(true); playLandingClick() }}
                      style={{
                        width: '100%', padding: '9px',
                        borderRadius: 7,
                        border: '1.5px solid rgba(255,255,255,0.05)',
                        fontSize: 11, fontWeight: 420,
                        fontFamily: 'var(--font-sans)',
                        color: 'var(--muted)',
                        letterSpacing: '0.04em',
                        transition: 'all 0.18s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--accent-dim)'
                        e.currentTarget.style.color = 'var(--accent)'
                        e.currentTarget.style.background = 'var(--accent-glow)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)'
                        e.currentTarget.style.color = 'var(--muted)'
                        e.currentTarget.style.background = 'transparent'
                      }}
                    >
                      + New Workspace
                    </button>
                  ) : formContent}
                </div>
              </div>
            </>
          )}

          {sorted.length === 0 && (
            <div style={{ padding: '36px 40px 40px', textAlign: 'center' }}>
              <div style={{
                width: 44, height: 44,
                borderRadius: 12,
                background: 'rgba(255,255,255,0.02)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
                border: '0.5px solid rgba(255,255,255,0.04)'
              }}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="var(--muted)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="14" height="14" rx="2" />
                  <path d="M6 2v14M2 6h14" />
                </svg>
              </div>
              <p style={{
                fontFamily: 'var(--font-sans)',
                fontSize: 12, fontWeight: 400, color: 'var(--muted)',
                letterSpacing: '0.02em', marginBottom: 20
              }}>
                No workspaces yet. Create your first one.
              </p>
              {emptyFormContent}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface SetupStepProps {
  name: string
  onNameChange: (v: string) => void
  dir: string
  onBrowse: () => void
  onNext: () => void
  onCancel: () => void
  hasDir: boolean
}

const SetupStep: React.FC<SetupStepProps> = ({ name, onNameChange, dir, onBrowse, onNext, onCancel, hasDir }) => (
  <div style={{ padding: '0 2px' }}>
    <div style={{ marginBottom: 2 }}>
      <div style={{
        fontFamily: 'var(--font-sans)',
        fontSize: 9, fontWeight: 500,
        letterSpacing: '0.08em', textTransform: 'uppercase',
        color: 'var(--dim)', marginBottom: 6
      }}>
        Workspace Name
      </div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '0 12px',
        background: 'rgba(0,0,0,0.2)',
        border: '1.5px solid rgba(255,255,255,0.04)',
        borderRadius: 7,
        transition: 'all 0.15s ease'
      }}>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="var(--dim)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <path d="M8 2.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z" />
          <path d="M13 14c0-2.5-2.2-4.5-5-4.5S3 11.5 3 14" />
        </svg>
        <input
          autoFocus
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hasDir) onNext()
            if (e.key === 'Escape') onCancel()
          }}
          placeholder="my workspace"
          style={{
            width: '100%',
            padding: '9px 0',
            background: 'transparent',
            border: 'none',
            fontFamily: 'var(--font-sans)',
            fontSize: 12,
            color: 'var(--text)',
            outline: 'none'
          }}
          onFocus={(e) => { e.currentTarget.parentElement!.style.borderColor = 'var(--accent-dim)'; e.currentTarget.parentElement!.style.background = 'rgba(0,0,0,0.3)' }}
          onBlur={(e) => { e.currentTarget.parentElement!.style.borderColor = 'rgba(255,255,255,0.04)'; e.currentTarget.parentElement!.style.background = 'rgba(0,0,0,0.2)' }}
        />
      </div>
    </div>

    <div style={{ marginBottom: 0 }}>
      <div style={{
        fontFamily: 'var(--font-sans)',
        fontSize: 9, fontWeight: 500,
        letterSpacing: '0.08em', textTransform: 'uppercase',
        color: 'var(--dim)', marginBottom: 6, marginTop: 14
      }}>
        Directory
      </div>
      <div
        onClick={() => { onBrowse(); playLandingClick() }}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '9px 12px',
          background: dir ? 'rgba(0,0,0,0.2)' : 'transparent',
          border: dir
            ? '1.5px solid rgba(255,255,255,0.04)'
            : '1.5px dashed rgba(255,255,255,0.04)',
          borderRadius: 7,
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-dim)'; e.currentTarget.style.background = dir ? 'rgba(0,0,0,0.3)' : 'var(--accent-glow)' }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = dir ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.04)'; e.currentTarget.style.background = dir ? 'rgba(0,0,0,0.2)' : 'transparent' }}
      >
        <span style={{
          width: 28, height: 28, borderRadius: 6,
          background: dir ? 'var(--accent-glow)' : 'rgba(255,255,255,0.02)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0
        }}>
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke={dir ? 'var(--accent)' : 'var(--dim)'} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1.5 3.5a1 1 0 011-1h3L7 4h4.5a1 1 0 011 1v5.5a1 1 0 01-1 1h-10a1 1 0 01-1-1V3.5z" />
          </svg>
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 11, fontWeight: 400,
            color: dir ? 'var(--text)' : 'var(--dim)',
            letterSpacing: '0.02em', marginBottom: dir ? 1 : 0
          }}>
            {dir ? 'Directory' : 'Workspace Directory'}
          </div>
          {dir && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{truncatePath(dir)}</div>}
          {!dir && <div style={{ fontFamily: 'var(--font-sans)', fontSize: 9, color: 'rgba(255,255,255,0.08)', letterSpacing: '0.02em' }}>Required — select a folder</div>}
        </div>
        <span style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 10, fontWeight: 450,
          color: dir ? 'var(--accent)' : 'var(--muted)',
          padding: '3px 10px', borderRadius: 4,
          background: dir ? 'var(--accent-glow)' : 'rgba(255,255,255,0.02)',
          flexShrink: 0, transition: 'all 0.12s ease'
        }}>
          {dir ? 'Change' : 'Browse'}
        </span>
      </div>
    </div>

    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16, borderTop: '1.5px solid rgba(255,255,255,0.02)', paddingTop: 14 }}>
      <button
        onClick={() => { onCancel(); playLandingClick() }}
        style={{
          padding: '7px 16px', borderRadius: 6,
          fontSize: 10, fontWeight: 400,
          fontFamily: 'var(--font-sans)',
          color: 'var(--muted)',
          border: '1.5px solid rgba(255,255,255,0.04)',
          transition: 'all 0.12s ease'
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)' }}
      >
        Cancel
      </button>
      <button
        onClick={() => { if (hasDir) onNext() }}
        disabled={!hasDir}
        style={{
          padding: '7px 18px', borderRadius: 6,
          fontSize: 10, fontWeight: 500,
          fontFamily: 'var(--font-sans)',
          color: hasDir ? '#0a0a0f' : 'var(--dim)',
          background: hasDir ? 'var(--accent)' : 'rgba(255,255,255,0.03)',
          cursor: hasDir ? 'pointer' : 'default',
          transition: 'opacity 0.12s ease',
          letterSpacing: '0.02em',
          display: 'flex', alignItems: 'center', gap: 6
        }}
        onMouseEnter={(e) => { if (hasDir) e.currentTarget.style.opacity = '0.85' }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
      >
        Next
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3l5 5-5 5" />
        </svg>
      </button>
    </div>
  </div>
)

interface AgentStepProps {
  agentConfig: { agents: string[]; count: number }
  onChange: (config: { agents: string[]; count: number }) => void
  onCreate: (config: { agents: string[]; count: number }) => void
  onBack: () => void
  onCancel: () => void
}

const AgentStep: React.FC<AgentStepProps> = ({ agentConfig, onChange, onCreate, onBack }) => (
  <div style={{ padding: '0 2px' }}>
    <AgentConfigurator
      value={agentConfig}
      onChange={onChange}
      onLaunch={onCreate}
    />
    <div style={{
      display: 'flex', gap: 8, justifyContent: 'flex-end',
      marginTop: 12, borderTop: '1.5px solid rgba(255,255,255,0.02)',
      paddingTop: 12
    }}>
      <button
        onClick={() => { onBack(); playLandingClick() }}
        style={{
          padding: '7px 16px', borderRadius: 6,
          fontSize: 10, fontWeight: 400,
          fontFamily: 'var(--font-sans)',
          color: 'var(--muted)',
          border: '1.5px solid rgba(255,255,255,0.04)',
          transition: 'all 0.12s ease',
          display: 'flex', alignItems: 'center', gap: 5
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)' }}
      >
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13l-5-5 5-5" />
        </svg>
        Back
      </button>
    </div>
  </div>
)

export default LandingScreen
