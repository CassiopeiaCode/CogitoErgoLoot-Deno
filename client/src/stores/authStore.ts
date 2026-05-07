import { create } from 'zustand'
import { authApi } from '@/lib/api'
import { toast } from 'sonner'

export interface User {
  id: string
  username: string
  createdAt?: string
  lastLoginAt?: string
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  
  // Actions
  setUser: (user: User | null) => void
  setIsLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  
  // Async actions
  checkAuth: () => Promise<void>
  login: () => void
  logout: () => Promise<void>
}

/**
 * Auth Store - Manages authentication state
 * 
 * Requirements:
 * - 4.5: Game state management (auth is part of game state)
 * - 4.6: State updates on user actions
 * - 5.1: Track remaining attempts (requires auth)
 * - 5.2: Decrement attempts on incorrect answer (requires auth)
 */
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // Start with loading to check auth status
  error: null,
  
  setUser: (user) => set({ 
    user, 
    isAuthenticated: !!user,
    isLoading: false 
  }),
  
  setIsLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error, isLoading: false }),
  
  /**
   * Check authentication status on app load
   * Requirement 1.4: Handle OAuth authentication failures
   */
  checkAuth: async () => {
    const { isAuthenticated: wasAuthenticated } = get()
    
    set({ isLoading: true, error: null })
    try {
      const currentUser = await authApi.getCurrentUser()
      set({ 
        user: currentUser, 
        isAuthenticated: !!currentUser,
        isLoading: false 
      })
      // Only show welcome message if user just logged in (wasn't authenticated before)
      if (currentUser && !wasAuthenticated) {
        toast.success(`欢迎回来，${currentUser.username}！`, {
          duration: 2000,
        })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '检查登录状态失败'
      set({ 
        user: null, 
        isAuthenticated: false, 
        isLoading: false,
        error: message 
      })
    }
  },
  
  /**
   * Redirect to OAuth login
   * Requirement 1.1: Redirect to linux.do OAuth login
   */
  login: () => {
    toast.info('正在跳转登录...', {
      duration: 1500,
    })
    window.location.href = authApi.getLoginUrl()
  },
  
  /**
   * Logout and clear session
   * Requirement 1.3: Display username in interface (clear on logout)
   */
  logout: async () => {
    set({ isLoading: true, error: null })
    try {
      await authApi.logout()
      set({ 
        user: null, 
        isAuthenticated: false, 
        isLoading: false,
        error: null 
      })
      toast.success('已退出登录', {
        duration: 2000,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '退出登录失败'
      set({ 
        isLoading: false,
        error: message 
      })
    }
  },
}))
