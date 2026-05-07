import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsState {
  colorBlindMode: boolean
  setColorBlindMode: (enabled: boolean) => void
  toggleColorBlindMode: () => void
}

/**
 * Settings store - 管理用户设置，包括色盲模式
 * 使用 persist 中间件将设置保存到 localStorage
 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      colorBlindMode: false,
      setColorBlindMode: (enabled) => set({ colorBlindMode: enabled }),
      toggleColorBlindMode: () => set((state) => ({ colorBlindMode: !state.colorBlindMode })),
    }),
    {
      name: 'arc-settings',
    }
  )
)
