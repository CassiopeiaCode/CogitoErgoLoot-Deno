import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const API_BASE = '/api'

// PoW configuration
const POW_CHECK_INTERVAL_MS = 30 * 1000  // Check every 30 seconds

interface PowState {
  // State
  hasValidPow: boolean
  powExpiresAt: number | null
  isWorking: boolean
  lastError: string | null
  
  // Internal
  timerId: number | null
  
  // Actions
  startPowTimer: () => void
  stopPowTimer: () => void
  checkAndRefreshPow: () => Promise<void>
  solvePow: () => Promise<boolean>
  getStatus: () => Promise<void>
}

/**
 * Solve PoW challenge by finding a nonce
 * Hash(challenge + nonce) must have `difficulty` leading zeros
 */
async function findNonce(challenge: string, difficulty: number): Promise<string> {
  const requiredPrefix = '0'.repeat(difficulty)
  let nonce = 0
  
  while (true) {
    const nonceStr = nonce.toString()
    const data = challenge + nonceStr
    const hashBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data))
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
    
    if (hashHex.startsWith(requiredPrefix)) {
      return nonceStr
    }
    
    nonce++
    // Yield to UI every 10000 iterations
    if (nonce % 10000 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0))
    }
  }
}

export const usePowStore = create<PowState>()(
  persist(
    (set, get) => ({
      hasValidPow: false,
      powExpiresAt: null,
      isWorking: false,
      lastError: null,
      timerId: null,
      
      /**
       * Start the PoW timer - runs every 10 minutes
       */
      startPowTimer: () => {
        const { timerId, checkAndRefreshPow } = get()
        
        // Clear existing timer
        if (timerId) {
          clearInterval(timerId)
        }
        
        // Initial check
        checkAndRefreshPow()
        
        // Set up interval - check every 30 seconds, refresh if needed
        const newTimerId = window.setInterval(() => {
          checkAndRefreshPow()
        }, POW_CHECK_INTERVAL_MS)
        
        set({ timerId: newTimerId })
      },
      
      /**
       * Stop the PoW timer
       */
      stopPowTimer: () => {
        const { timerId } = get()
        if (timerId) {
          clearInterval(timerId)
          set({ timerId: null })
        }
      },
      
      /**
       * Check PoW status and refresh if needed
       */
      checkAndRefreshPow: async () => {
        const { isWorking, solvePow, getStatus } = get()
        
        // Don't run if already working
        if (isWorking) return
        
        // First get current status from server
        await getStatus()
        
        const { hasValidPow, powExpiresAt } = get()
        const now = Date.now()
        
        // If no valid PoW or expires in less than 2 minutes, refresh
        const needsRefresh = !hasValidPow || 
          (powExpiresAt && powExpiresAt - now < 2 * 60 * 1000)
        
        if (needsRefresh) {
          await solvePow()
        }
      },
      
      /**
       * Get PoW status from server
       */
      getStatus: async () => {
        try {
          const response = await fetch(`${API_BASE}/pow/status`, {
            credentials: 'include',
          })
          
          if (!response.ok) {
            // Not authenticated or other error
            set({ hasValidPow: false, powExpiresAt: null })
            return
          }
          
          const data = await response.json()
          set({
            hasValidPow: data.hasValidPow,
            powExpiresAt: data.powExpiresAt || null,
          })
        } catch (err) {
          console.error('Failed to get PoW status:', err)
        }
      },
      
      /**
       * Request a challenge and solve it
       */
      solvePow: async () => {
        set({ isWorking: true, lastError: null })
        
        try {
          // Request challenge
          const challengeResponse = await fetch(`${API_BASE}/pow/challenge`, {
            method: 'POST',
            credentials: 'include',
          })
          
          if (!challengeResponse.ok) {
            const error = await challengeResponse.json()
            throw new Error(error.error || '获取挑战失败')
          }
          
          const { challenge, difficulty } = await challengeResponse.json()
          
          // Solve the challenge
          console.log(`[PoW] Solving challenge with difficulty ${difficulty}...`)
          const startTime = Date.now()
          const nonce = await findNonce(challenge, difficulty)
          const solveTime = Date.now() - startTime
          console.log(`[PoW] Found nonce in ${solveTime}ms`)
          
          // Submit solution
          const verifyResponse = await fetch(`${API_BASE}/pow/verify`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ challenge, nonce }),
          })
          
          if (!verifyResponse.ok) {
            const error = await verifyResponse.json()
            throw new Error(error.error || '验证失败')
          }
          
          const result = await verifyResponse.json()
          
          set({
            hasValidPow: true,
            powExpiresAt: result.powExpiresAt,
            isWorking: false,
          })
          
          console.log('[PoW] Verification successful')
          return true
        } catch (err) {
          const message = err instanceof Error ? err.message : '未知错误'
          console.error('[PoW] Error:', message)
          set({ isWorking: false, lastError: message })
          return false
        }
      },
    }),
    {
      name: 'pow-storage',
      partialize: (state) => ({
        hasValidPow: state.hasValidPow,
        powExpiresAt: state.powExpiresAt,
      }),
    }
  )
)
