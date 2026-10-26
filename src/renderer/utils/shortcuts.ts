// App-level shortcuts. Every combo here is deliberately one that terminal
// programs don't need: plain Ctrl+letter (Ctrl+B, Ctrl+D, Ctrl+W, Ctrl+R …)
// always reaches the shell / CLI untouched.

export type ShortcutAction =
  | { type: 'focusPane'; index: number }
  | { type: 'nextPane' }
  | { type: 'prevPane' }
  | { type: 'newPane' }
  | { type: 'closePane' }
  | { type: 'toggleSidebar' }
  | { type: 'home' }
  | { type: 'cycleLayout' }
  | { type: 'zoomIn' }
  | { type: 'zoomOut' }
  | { type: 'zoomReset' }
  | { type: 'renamePane' }

export function matchShortcut(e: KeyboardEvent): ShortcutAction | null {
  const ctrl = e.ctrlKey || e.metaKey
  const { shiftKey: shift, altKey: alt, code } = e

  if (alt && !ctrl && !shift && /^Digit[1-9]$/.test(code)) {
    return { type: 'focusPane', index: Number(code.slice(5)) - 1 }
  }
  if (code === 'F2' && !ctrl && !alt && !shift) return { type: 'renamePane' }
  if (!ctrl || alt) return null

  if (code === 'Tab') return shift ? { type: 'prevPane' } : { type: 'nextPane' }
  if (shift) {
    switch (code) {
      case 'KeyN': return { type: 'newPane' }
      case 'KeyW': return { type: 'closePane' }
      case 'KeyB': return { type: 'toggleSidebar' }
      case 'KeyH': return { type: 'home' }
      case 'KeyL': return { type: 'cycleLayout' }
      case 'Equal': return { type: 'zoomIn' }
    }
    return null
  }
  switch (code) {
    case 'Equal':
    case 'NumpadAdd': return { type: 'zoomIn' }
    case 'Minus':
    case 'NumpadSubtract': return { type: 'zoomOut' }
    case 'Digit0':
    case 'Numpad0': return { type: 'zoomReset' }
  }
  return null
}

export const SHORTCUT_HINTS: { keys: string; label: string }[] = [
  { keys: 'Alt 1–9', label: 'Focus pane' },
  { keys: 'Ctrl Tab', label: 'Next pane' },
  { keys: 'Ctrl ⇧ N', label: 'New pane' },
  { keys: 'F2', label: 'Rename pane' },
  { keys: 'Ctrl ⇧ W', label: 'Close pane' },
  { keys: 'Ctrl ⇧ L', label: 'Cycle layout' },
  { keys: 'Ctrl ⇧ B', label: 'Toggle sidebar' },
  { keys: 'Ctrl ⇧ H', label: 'Home' },
  { keys: 'Ctrl + / −', label: 'Text size' },
  { keys: 'Ctrl ⇧ C / V', label: 'Copy / paste' }
]
