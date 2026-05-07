import { create } from 'zustand'
import { pointsApi, type PointTransaction } from '@/lib/api'

interface PointsState {
  balance: number
  totalEarned: number
  puzzleReward: number
  transactions: PointTransaction[]
  isLoading: boolean
  error: string | null
  
  fetchBalance: () => Promise<void>
  fetchHistory: (limit?: number) => Promise<void>
  reset: () => void
}

export const usePointsStore = create<PointsState>((set) => ({
  balance: 0,
  totalEarned: 0,
  puzzleReward: 10,
  transactions: [],
  isLoading: false,
  error: null,
  
  fetchBalance: async () => {
    set({ isLoading: true, error: null })
    try {
      const response = await pointsApi.getBalance()
      set({
        balance: response.balance,
        totalEarned: response.totalEarned,
        puzzleReward: response.puzzleReward,
        isLoading: false,
      })
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : '获取积分失败',
      })
    }
  },
  
  fetchHistory: async (limit = 50) => {
    set({ isLoading: true, error: null })
    try {
      const response = await pointsApi.getHistory(limit)
      set({
        transactions: response.transactions,
        isLoading: false,
      })
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : '获取记录失败',
      })
    }
  },
  
  reset: () => set({
    balance: 0,
    totalEarned: 0,
    transactions: [],
    isLoading: false,
    error: null,
  }),
}))
