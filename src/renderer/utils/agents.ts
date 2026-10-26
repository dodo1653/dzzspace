import { MASCOTS } from '../components/pixel/sprites'
import { hashString, hslToHex, mix } from '../components/pixel/engine'

export interface AgentDef {
  id: string
  label: string
  /** shorter label for tight spots */
  short?: string
  /** command typed into the shell to launch it */
  command: string
  maker: string
  accent: string
  mascot: keyof typeof MASCOTS
  /** sprite palette override (spawn eggs for custom commands) */
  palette?: Record<string, string>
  /** extra executable names / package names that identify this CLI */
  aliases?: string[]
  /** sequence sent for Shift+Enter (multi-line input) while this CLI runs */
  newline?: string
  builtin: boolean
}

export const SHELL: AgentDef = {
  id: 'shell',
  label: 'PowerShell',
  command: '',
  maker: 'shell',
  accent: '#d4a373',
  mascot: 'shell',
  builtin: true
}

export const AGENTS: AgentDef[] = [
  { id: 'claude', label: 'Claude Code', short: 'Claude', command: 'claude', maker: 'Anthropic', accent: '#d97757', mascot: 'claude', aliases: ['@anthropic-ai/claude-code'], newline: '\x1b\r', builtin: true },
  { id: 'codex', label: 'Codex', command: 'codex', maker: 'OpenAI', accent: '#5fd3b5', mascot: 'codex', aliases: ['@openai/codex'], builtin: true },
  { id: 'gemini', label: 'Gemini', command: 'gemini', maker: 'Google', accent: '#7b8ff7', mascot: 'gemini', aliases: ['@google/gemini-cli', 'gemini-cli'], builtin: true },
  { id: 'opencode', label: 'OpenCode', command: 'opencode', maker: 'sst', accent: '#94d05a', mascot: 'opencode', aliases: ['opencode-ai'], builtin: true },
  { id: 'kilo', label: 'Kilo', command: 'kilo', maker: 'Kilo Code', accent: '#e9d24c', mascot: 'kilo', aliases: ['kilocode', '@kilocode/cli'], builtin: true },
  { id: 'freebuff', label: 'FreeBuff', command: 'freebuff', maker: 'Codebuff', accent: '#bf84d6', mascot: 'freebuff', aliases: ['codebuff'], builtin: true },
  { id: 'droid', label: 'Droid', command: 'droid', maker: 'Factory', accent: '#6fd0e0', mascot: 'droid', builtin: true },
  { id: 'grok', label: 'Grok', command: 'grok', maker: 'xAI', accent: '#b4b4c8', mascot: 'grok', aliases: ['@vibe-kit/grok-cli'], builtin: true },
  { id: 'qwen', label: 'Qwen Code', short: 'Qwen', command: 'qwen', maker: 'Alibaba', accent: '#9b7cf0', mascot: 'qwen', aliases: ['@qwen-code/qwen-code'], builtin: true },
  { id: 'copilot', label: 'Copilot', command: 'copilot', maker: 'GitHub', accent: '#e57fae', mascot: 'copilot', aliases: ['@github/copilot'], builtin: true }
]

const BY_ID = new Map(AGENTS.map((a) => [a.id, a]))
const BY_NAME = new Map<string, AgentDef>()
for (const a of AGENTS) {
  BY_NAME.set(a.command, a)
  a.aliases?.forEach((n) => BY_NAME.set(n, a))
}

function executableName(token: string): string {
  return token
    .replace(/^["'&]+|["']+$/g, '')
    .split(/[\\/]/)
    .pop()!
    .replace(/\.(exe|cmd|bat|ps1)$/i, '')
    .toLowerCase()
}

const customCache = new Map<string, AgentDef>()

function customAgent(command: string): AgentDef {
  const hit = customCache.get(command)
  if (hit) return hit
  const first = executableName(command.trim().split(/\s+/)[0] || command)
  const h = hashString(first)
  const hue = h % 360
  const base = hslToHex(hue, 46, 58)
  const spots = hslToHex((hue + 150 + (h >> 9) % 60) % 360, 52, 34)
  const def: AgentDef = {
    id: `custom:${command}`,
    label: first || command,
    command,
    maker: 'custom',
    accent: mix(base, '#ffffff', 0.12),
    mascot: 'egg',
    palette: { E: base, S: spots },
    builtin: false
  }
  customCache.set(command, def)
  return def
}

/** Find the CLI behind a command line, or null if it is not a known agent. */
export function matchAgent(commandLine: string): AgentDef | null {
  const line = commandLine.trim()
  if (!line) return null
  const tokens = line.split(/\s+/)
  const first = executableName(tokens[0])
  if (BY_NAME.has(first)) return BY_NAME.get(first)!
  // npx / bunx / pnpm dlx style launchers
  if (['npx', 'bunx', 'pnpx', 'pnpm', 'yarn', 'dlx'].includes(first)) {
    for (const t of tokens.slice(1)) {
      const name = t.replace(/@latest$|@[\d.]+$/, '').toLowerCase()
      if (BY_NAME.has(name)) return BY_NAME.get(name)!
    }
  }
  return null
}

/** Resolve an agent id or command line to a displayable agent (shell when empty). */
export function resolveAgent(idOrCommand?: string | null): AgentDef {
  if (!idOrCommand) return SHELL
  if (BY_ID.has(idOrCommand)) return BY_ID.get(idOrCommand)!
  return matchAgent(idOrCommand) ?? customAgent(idOrCommand)
}

/** The command a loadout slot should type into the shell. */
export function commandFor(idOrCommand?: string | null): string {
  if (!idOrCommand) return ''
  const a = BY_ID.get(idOrCommand)
  return a ? a.command : idOrCommand
}

export function agentById(id: string): AgentDef | undefined {
  return BY_ID.get(id)
}
