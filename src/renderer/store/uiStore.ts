import { create } from 'zustand'
import { playSound } from '../utils/sound'

export type ModalState =
  | { type: 'loadout'; mode: 'create' }
  | { type: 'loadout'; mode: 'edit'; workspaceId: string }
  | { type: 'appearance' }
  | null

export type RenameTarget = { paneId: string; where: 'header' | 'sidebar' } | null

interface UiState {
  modal: ModalState
  renaming: RenameTarget
  setRenaming: (r: RenameTarget) => void
  openModal: (m: ModalState) => void
  closeModal: () => void
}

export const useUiStore = create<UiState>((set) => ({
  modal: null,
  renaming: null,
  setRenaming: (renaming) => set({ renaming }),
  openModal: (modal) => { playSound('open'); set({ modal }) },
  closeModal: () => set((s) => { if (s.modal) playSound('close'); return { modal: null } })
}))
