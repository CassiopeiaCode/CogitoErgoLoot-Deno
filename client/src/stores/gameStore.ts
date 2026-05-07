import { create } from 'zustand'
import { puzzleApi, dailyApi } from '@/lib/api'
import { toast } from 'sonner'
import type { PaintMode } from '@/components/ColorPalette'

// Types
export interface TrainingPair {
  input: number[][]
  output: number[][]
}

export interface TransformedPuzzle {
  id: string
  train: TrainingPair[]
  testInput: number[][]
  hints?: {
    backgroundColor: number
    answerSize: { width: number; height: number }
  }
}

export type GameStatus = 'idle' | 'loading' | 'playing' | 'success' | 'failed' | 'limit_reached' | 'points_cap_reached'

interface GameState {
  // Puzzle state
  currentPuzzle: TransformedPuzzle | null
  answerGrid: number[][]
  selectedColor: number
  paintMode: PaintMode
  
  // Game status
  gameStatus: GameStatus
  remainingAttempts: number
  dailyRemaining: number
  
  // Result
  pointsAwarded: number | null
  pointsBalance: number | null
  correctAnswer: number[][] | null
  
  // Loading states
  isLoading: boolean
  isSubmitting: boolean
  error: string | null
  
  // Basic setters
  setCurrentPuzzle: (puzzle: TransformedPuzzle | null) => void
  setAnswerGrid: (grid: number[][]) => void
  setSelectedColor: (color: number) => void
  setPaintMode: (mode: PaintMode) => void
  setGameStatus: (status: GameStatus) => void
  setRemainingAttempts: (attempts: number) => void
  setDailyRemaining: (remaining: number) => void
  setPointsAwarded: (points: number | null) => void
  setPointsBalance: (balance: number | null) => void
  setCorrectAnswer: (answer: number[][] | null) => void
  setIsLoading: (loading: boolean) => void
  setIsSubmitting: (submitting: boolean) => void
  setError: (error: string | null) => void
  
  // Cell click handler
  handleCellClick: (row: number, col: number) => void
  
  // Cell smear handler (for smear mode)
  handleCellSmear: (row: number, col: number) => void
  
  // Resize answer grid
  resizeAnswerGrid: (width: number, height: number) => void
  
  // Async actions
  loadNewPuzzle: () => Promise<void>
  submitAnswer: () => Promise<void>
  fetchCorrectAnswer: () => Promise<void>
  fetchDailyRemaining: () => Promise<void>
  
  // Reset game state
  resetGame: () => void
}

const createEmptyGrid = (height: number, width: number): number[][] => {
  return Array(height).fill(null).map(() => Array(width).fill(0))
}

const initialAnswerGrid = (): number[][] => {
  return createEmptyGrid(3, 3)
}

/**
 * Flood fill algorithm - fills all connected cells with the same color
 */
function floodFill(grid: number[][], row: number, col: number, newColor: number): number[][] {
  const rows = grid.length
  const cols = grid[0]?.length || 0
  const originalColor = grid[row][col]
  
  // If the color is the same, no need to fill
  if (originalColor === newColor) {
    return grid
  }
  
  // Create a copy of the grid
  const newGrid = grid.map(r => [...r])
  
  // BFS flood fill
  const queue: [number, number][] = [[row, col]]
  const visited = new Set<string>()
  
  while (queue.length > 0) {
    const [r, c] = queue.shift()!
    const key = `${r},${c}`
    
    if (visited.has(key)) continue
    if (r < 0 || r >= rows || c < 0 || c >= cols) continue
    if (newGrid[r][c] !== originalColor) continue
    
    visited.add(key)
    newGrid[r][c] = newColor
    
    // Add adjacent cells (4-directional)
    queue.push([r - 1, c]) // up
    queue.push([r + 1, c]) // down
    queue.push([r, c - 1]) // left
    queue.push([r, c + 1]) // right
  }
  
  return newGrid
}

/**
 * Game Store - Manages game state and puzzle interactions
 * 
 * Requirements:
 * - 4.5: Mark puzzle as solved on correct answer
 * - 4.6: Decrement remaining attempts on incorrect answer
 * - 5.1: Set remaining attempts to 2 when new puzzle starts
 * - 5.2: Decrement remaining attempts by 1 on incorrect answer
 */
export const useGameStore = create<GameState>((set, get) => ({
  // Initial state
  currentPuzzle: null,
  answerGrid: initialAnswerGrid(),
  selectedColor: 0,
  paintMode: 'tap',
  gameStatus: 'idle',
  remainingAttempts: 2,
  dailyRemaining: 5,
  pointsAwarded: null,
  pointsBalance: null,
  correctAnswer: null,
  isLoading: false,
  isSubmitting: false,
  error: null,

  // Basic setters
  setCurrentPuzzle: (puzzle) => set({ currentPuzzle: puzzle }),
  setAnswerGrid: (grid) => set({ answerGrid: grid }),
  setSelectedColor: (color) => set({ selectedColor: color }),
  setPaintMode: (mode) => set({ paintMode: mode }),
  setGameStatus: (status) => set({ gameStatus: status }),
  setRemainingAttempts: (attempts) => set({ remainingAttempts: attempts }),
  setDailyRemaining: (remaining) => set({ dailyRemaining: remaining }),
  setPointsAwarded: (points) => set({ pointsAwarded: points }),
  setPointsBalance: (balance) => set({ pointsBalance: balance }),
  setCorrectAnswer: (answer) => set({ correctAnswer: answer }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setIsSubmitting: (submitting) => set({ isSubmitting: submitting }),
  setError: (error) => set({ error: error }),
  
  /**
   * Handle cell click in answer grid
   * Requirement 4.3: Allow clicking cells to change colors
   * Supports tap mode (single cell) and fill mode (flood fill)
   */
  handleCellClick: (row, col) => {
    const { answerGrid, selectedColor, paintMode } = get()
    
    if (paintMode === 'fill') {
      // Flood fill mode
      const newGrid = floodFill(answerGrid, row, col, selectedColor)
      set({ answerGrid: newGrid })
    } else {
      // Tap mode (single cell)
      const newGrid = answerGrid.map((r, ri) =>
        r.map((c, ci) => (ri === row && ci === col ? selectedColor : c))
      )
      set({ answerGrid: newGrid })
    }
  },
  
  /**
   * Handle cell smear in answer grid (for smear mode)
   * Paints a single cell without any flood fill logic
   */
  handleCellSmear: (row, col) => {
    const { answerGrid, selectedColor } = get()
    
    // Only update if the cell color is different
    if (answerGrid[row][col] !== selectedColor) {
      const newGrid = answerGrid.map((r, ri) =>
        r.map((c, ci) => (ri === row && ci === col ? selectedColor : c))
      )
      set({ answerGrid: newGrid })
    }
  },
  
  /**
   * Resize answer grid
   * Requirement 4.2: Allow setting grid dimensions
   */
  resizeAnswerGrid: (width, height) => {
    const { answerGrid, currentPuzzle } = get()
    // 使用 hints 中的背景色，如果没有则默认为 0
    const bgColor = currentPuzzle?.hints?.backgroundColor ?? 0
    const newGrid = Array(height).fill(null).map(() => Array(width).fill(bgColor))
    
    // Copy existing values where possible
    for (let r = 0; r < Math.min(height, answerGrid.length); r++) {
      for (let c = 0; c < Math.min(width, answerGrid[r]?.length || 0); c++) {
        newGrid[r][c] = answerGrid[r][c]
      }
    }
    
    set({ answerGrid: newGrid })
  },
  
  /**
   * Load a new puzzle from the API
   * Requirement 5.1: Set remaining attempts to 2 when new puzzle starts
   */
  loadNewPuzzle: async () => {
    set({ isLoading: true, error: null, gameStatus: 'loading' })
    
    try {
      const response = await puzzleApi.getNewPuzzle()
      
      // 使用后端返回的 hints 来初始化答案网格
      const puzzle = response.puzzle
      let answerGrid: number[][]
      
      if (puzzle.hints) {
        // 使用后端提供的正确答案尺寸和背景色
        const { width, height } = puzzle.hints.answerSize
        const bgColor = puzzle.hints.backgroundColor
        answerGrid = Array(height).fill(null).map(() => Array(width).fill(bgColor))
      } else {
        // 兜底：使用第一个训练样例的输出大小
        const firstTrainOutput = puzzle.train[0]?.output
        if (firstTrainOutput && firstTrainOutput.length > 0) {
          const height = firstTrainOutput.length
          const width = firstTrainOutput[0]?.length || 3
          answerGrid = Array(height).fill(null).map(() => Array(width).fill(0))
        } else {
          answerGrid = initialAnswerGrid()
        }
      }
      
      set({
        currentPuzzle: puzzle,
        remainingAttempts: response.remainingAttempts,
        dailyRemaining: response.dailyRemaining,
        gameStatus: 'playing',
        answerGrid,
        pointsAwarded: null,
        pointsBalance: null,
        correctAnswer: null,
        isLoading: false,
        error: null,
      })
      toast.success('谜题已加载！', {
        description: '祝你好运！',
        duration: 2000,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载谜题失败'
      let status: GameStatus = 'idle'
      if (message.toLowerCase().includes('limit')) {
        status = 'limit_reached'
      } else if (message.includes('积分已达上限') || message.toLowerCase().includes('points_cap')) {
        status = 'points_cap_reached'
      }
      set({ 
        isLoading: false, 
        error: message,
        gameStatus: status
      })
    }
  },
  
  /**
   * Submit answer to the API
   * Requirements:
   * - 4.5: Mark puzzle as solved on correct answer
   * - 4.6: Decrement remaining attempts on incorrect answer
   * - 5.2: Decrement remaining attempts by 1 on incorrect answer
   */
  submitAnswer: async () => {
    const { currentPuzzle, answerGrid, isSubmitting } = get()
    
    if (!currentPuzzle || isSubmitting) return
    
    set({ isSubmitting: true, error: null })
    
    try {
      const response = await puzzleApi.submitAnswer(
        currentPuzzle.id,
        answerGrid
      )
      
      set({ remainingAttempts: response.remainingAttempts })
      
      if (response.correct) {
        // Requirement 4.5: Mark puzzle as solved
        set({ 
          gameStatus: 'success',
          pointsAwarded: response.pointsAwarded || null,
          pointsBalance: response.pointsBalance || null,
          isSubmitting: false,
        })
        toast.success('🎉 回答正确！', {
          description: `你成功解开了谜题！获得 ${response.pointsAwarded || 0} 积分`,
          duration: 3000,
        })
        // Update daily remaining after success
        await get().fetchDailyRemaining()
      } else {
        // Requirement 4.6, 5.2: Decrement attempts on incorrect answer
        if (response.remainingAttempts <= 0) {
          // 直接使用响应中返回的正确答案
          set({ 
            gameStatus: 'failed', 
            isSubmitting: false,
            correctAnswer: response.correctAnswer || null,
          })
          toast.error('挑战失败', {
            description: '没有剩余尝试次数了。',
            duration: 3000,
          })
          // Update daily remaining after failure
          await get().fetchDailyRemaining()
        } else {
          set({ isSubmitting: false })
          toast.warning('答案错误', {
            description: `还剩 ${response.remainingAttempts} 次尝试机会。`,
            duration: 3000,
          })
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '提交答案失败'
      set({ isSubmitting: false, error: message })
    }
  },
  
  /**
   * Fetch correct answer after puzzle failure
   * Requirement 5.4: Reveal correct answer on failure
   */
  fetchCorrectAnswer: async () => {
    const { currentPuzzle } = get()
    if (!currentPuzzle) return
    
    try {
      const response = await puzzleApi.getCorrectAnswer(currentPuzzle.id)
      set({ correctAnswer: response.answer })
    } catch (err) {
      console.error('Failed to fetch correct answer:', err)
    }
  },
  
  /**
   * Fetch daily remaining attempts
   * Requirement 7.5: Show remaining daily attempts
   */
  fetchDailyRemaining: async () => {
    try {
      const response = await dailyApi.getRemaining()
      set({ dailyRemaining: response.remaining })
    } catch (err) {
      console.error('Failed to fetch daily remaining:', err)
    }
  },
  
  /**
   * Reset game state for new puzzle
   */
  resetGame: () => set({
    currentPuzzle: null,
    answerGrid: initialAnswerGrid(),
    selectedColor: 0,
    paintMode: 'tap',
    gameStatus: 'idle',
    remainingAttempts: 2,
    pointsAwarded: null,
    pointsBalance: null,
    correctAnswer: null,
    isLoading: false,
    isSubmitting: false,
    error: null,
  }),
}))
