export async function clipboardWrite(text: string): Promise<void> {
  try {
    if (window.dzz.clipboard) window.dzz.clipboard.writeText(text)
    else await navigator.clipboard.writeText(text)
  } catch {}
}

export async function clipboardRead(): Promise<string> {
  try {
    if (window.dzz.clipboard) return window.dzz.clipboard.readText()
    return await navigator.clipboard.readText()
  } catch {
    return ''
  }
}
