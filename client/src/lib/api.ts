import type { TransformedPuzzle } from '@/stores/gameStore'
import type { User } from '@/stores/authStore'
import { toast } from 'sonner'

const API_BASE = '/api'

/**
 * Custom error class for API errors
 * Requirement 9.4: Handle database connection failures gracefully
 */
export class ApiError extends Error {
  status: number
  code?: string
  
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/**
 * Show error toast notification
 * Requirements: 1.4, 9.4 - Display error messages to user
 */
function showErrorToast(error: ApiError) {
  const title = getErrorTitle(error)
  toast.error(title, {
    description: error.message,
    duration: 5000,
  })
}

/**
 * Get user-friendly error title based on error type
 */
function getErrorTitle(error: ApiError): string {
  switch (error.code) {
    case 'NETWORK_ERROR':
      return 'Connection Error'
    case 'DATABASE_ERROR':
      return 'Service Unavailable'
    case 'AUTH_ERROR':
      return 'Authentication Error'
    case 'DAILY_LIMIT_REACHED':
      return 'Daily Limit Reached'
    default:
      if (error.status === 401 || error.status === 403) {
        return 'Authentication Required'
      }
      if (error.status === 404) {
        return 'Not Found'
      }
      if (error.status >= 500) {
        return 'Server Error'
      }
      return 'Error'
  }
}

/**
 * Helper function for API calls with error handling
 * Requirements:
 * - 1.4: Display error message and allow retry on OAuth failure
 * - 9.4: Display error and prevent code generation on database failure
 */
async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit & { showToast?: boolean }
): Promise<T> {
  const { showToast = true, ...fetchOptions } = options || {}
  
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...fetchOptions,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...fetchOptions?.headers,
      },
    })

    // Handle non-OK responses
    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}`
      let errorCode: string | undefined
      
      try {
        const errorData = await response.json()
        errorMessage = errorData.message || errorData.error || errorMessage
        errorCode = errorData.code
      } catch {
        // Response body is not JSON, use status text
        errorMessage = response.statusText || errorMessage
      }
      
      const error = new ApiError(errorMessage, response.status, errorCode)
      if (showToast) {
        showErrorToast(error)
      }
      throw error
    }

    // Handle empty responses
    const contentType = response.headers.get('content-type')
    if (!contentType || !contentType.includes('application/json')) {
      return {} as T
    }

    return response.json()
  } catch (err) {
    // Re-throw ApiError as-is
    if (err instanceof ApiError) {
      throw err
    }
    
    // Handle network errors
    if (err instanceof TypeError && err.message.includes('fetch')) {
      const error = new ApiError('Network error. Please check your connection.', 0, 'NETWORK_ERROR')
      if (showToast) {
        showErrorToast(error)
      }
      throw error
    }
    
    // Handle other errors
    const error = new ApiError(
      err instanceof Error ? err.message : 'An unexpected error occurred',
      0,
      'UNKNOWN_ERROR'
    )
    if (showToast) {
      showErrorToast(error)
    }
    throw error
  }
}

// ============================================================================
// Auth API
// Requirements: 1.1, 1.2, 1.3, 1.4
// ============================================================================

export const authApi = {
  /**
   * Get OAuth login URL
   * Requirement 1.1: Redirect to linux.do OAuth login
   */
  getLoginUrl: () => `${API_BASE}/auth/login`,
  
  /**
   * Get current authenticated user
   * Requirement 1.3: Display username in interface
   */
  getCurrentUser: async (): Promise<User | null> => {
    try {
      const response = await fetchApi<{ user: User }>('/auth/me')
      return response.user || null
    } catch (err) {
      // Return null for auth errors (user not logged in)
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        return null
      }
      throw err
    }
  },
  
  /**
   * Logout current user
   * Requirement 1.3: Clear session on logout
   */
  logout: async (): Promise<void> => {
    await fetchApi('/auth/logout', { method: 'POST' })
  },
}

// ============================================================================
// Puzzle API
// Requirements: 2.1, 4.4, 4.5, 4.6, 5.4
// ============================================================================

export interface NewPuzzleResponse {
  puzzle: TransformedPuzzle
  remainingAttempts: number
  dailyRemaining: number
}

export interface SubmitAnswerResponse {
  correct: boolean
  remainingAttempts: number
  redemptionCode?: string
  correctAnswer?: number[][]
  message?: string
}

export interface CorrectAnswerResponse {
  answer: number[][]
}

export const puzzleApi = {
  /**
   * Get a new puzzle
   * Requirement 2.1: Randomly select a puzzle from ARC-AGI dataset
   */
  getNewPuzzle: async (): Promise<NewPuzzleResponse> => {
    return fetchApi<NewPuzzleResponse>('/puzzle/new')
  },
  
  /**
   * Submit answer for validation
   * Requirements:
   * - 4.4: Compare answer with expected output
   * - 4.5: Mark puzzle as solved on correct answer
   * - 4.6: Decrement remaining attempts on incorrect answer
   */
  submitAnswer: async (
    puzzleId: string,
    answer: number[][],
    colorPermutation: number[]
  ): Promise<SubmitAnswerResponse> => {
    return fetchApi<SubmitAnswerResponse>('/puzzle/submit', {
      method: 'POST',
      body: JSON.stringify({ puzzleId, answer, colorPermutation }),
    })
  },
  
  /**
   * Get correct answer after puzzle failure
   * Requirement 5.4: Reveal correct answer on failure
   */
  getCorrectAnswer: async (puzzleId: string): Promise<CorrectAnswerResponse> => {
    return fetchApi<CorrectAnswerResponse>(`/puzzle/answer/${puzzleId}`)
  },
}

// ============================================================================
// Daily Limit API
// Requirement 7.5: Show remaining daily attempts
// ============================================================================

export interface DailyRemainingResponse {
  remaining: number
}

export const dailyApi = {
  /**
   * Get remaining daily attempts
   * Requirement 7.5: Display remaining daily attempts
   */
  getRemaining: async (): Promise<DailyRemainingResponse> => {
    return fetchApi<DailyRemainingResponse>('/daily/remaining')
  },
}

// ============================================================================
// Redemption API
// Requirement 6.4: Display redemption code to user
// ============================================================================

export interface RedemptionCode {
  code: string
  puzzleId: string
  createdAt: string
  isUsed: boolean
}

export interface RedemptionHistoryResponse {
  codes: RedemptionCode[]
}

export const redemptionApi = {
  /**
   * Get user's redemption code history
   * Requirement 6.4: Display redemption codes
   */
  getHistory: async (): Promise<RedemptionHistoryResponse> => {
    return fetchApi<RedemptionHistoryResponse>('/redemption/history')
  },
}
