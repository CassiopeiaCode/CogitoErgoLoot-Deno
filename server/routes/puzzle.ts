/**
 * Puzzle Routes
 * 
 * Handles puzzle loading, submission, and answer retrieval.
 * 
 * Requirements: 2.1, 4.4, 4.5, 4.6, 5.4
 */

import { Router, Context, RouterContext } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  loadRandomPuzzle,
  validatePuzzleAnswer,
  getTransformedAnswer,
  clearSession,
  type TransformedPuzzle,
} from "../services/puzzle_service.ts";
import {
  getRemainingAttempts,
  recordCompletion,
  canStartNewPuzzle,
  getDailyLimit,
} from "../services/daily_limit_service.ts";
import { awardPuzzleReward, getPuzzleRewardPoints } from "../services/points_service.ts";
import { 
  recordPuzzleSubmit, 
  recordPuzzleSuccess,
  getUserRecentPuzzleIds,
  createSubmissionRecord,
} from "../db/queries.ts";
import { hasValidPow, PowError } from "../services/pow_service.ts";

const router = new Router<AuthState>();

// Path to ARC-AGI training data
const PUZZLE_DATA_DIR = Deno.env.get("PUZZLE_DATA_DIR") || "./ARC-AGI-2/data/training";

// In-memory storage for active puzzle sessions per user
// Maps userId -> { puzzleId, remainingAttempts, colorPermutation }
interface UserPuzzleSession {
  puzzleId: string;
  remainingAttempts: number;
  colorPermutation: number[];
  transformedPuzzle: TransformedPuzzle;
  startedAt: Date;
}

const userSessions = new Map<string, UserPuzzleSession>();

/**
 * GET /api/puzzle/new
 * Loads a new random puzzle with color permutation applied
 * 
 * Requirements: 2.1 - Randomly select a puzzle from ARC-AGI dataset
 */
router.get("/new", requireAuth, async (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  // Check daily limit
  const canStart = canStartNewPuzzle(userId);
  if (!canStart) {
    ctx.response.status = 403;
    ctx.response.body = {
      error: "今日次数已达上限",
      message: `你今天已完成 ${getDailyLimit()} 道谜题，请明天再来。`,
      code: "DAILY_LIMIT_REACHED",
    };
    return;
  }
  
  try {
    // Get puzzle IDs that user has submitted in the last 3 days
    const recentPuzzleIds = getUserRecentPuzzleIds(userId, 3);
    
    // Load a random puzzle excluding recently submitted ones
    const puzzle: TransformedPuzzle = await loadRandomPuzzle(PUZZLE_DATA_DIR, recentPuzzleIds);
    
    // Store session for this user
    userSessions.set(userId, {
      puzzleId: puzzle.id,
      remainingAttempts: 2, // Requirement 5.1: Set remaining attempts to 2
      colorPermutation: puzzle.colorPermutation,
      transformedPuzzle: puzzle,
      startedAt: new Date(),
    });
    
    // Get daily status
    const dailyRemaining = getRemainingAttempts(userId);
    
    ctx.response.body = {
      puzzle: {
        id: puzzle.id,
        train: puzzle.train,
        testInput: puzzle.testInput,
        colorPermutation: puzzle.colorPermutation,
        hints: puzzle.hints,
      },
      remainingAttempts: 2,
      dailyRemaining,
      dailyLimit: getDailyLimit(),
    };
  } catch (err) {
    console.error("Failed to load puzzle:", err);
    
    // Check if error is due to no available puzzles
    if (err instanceof Error && err.message === "NO_AVAILABLE_PUZZLES") {
      ctx.response.status = 503;
      ctx.response.body = {
        error: "没有可用的谜题",
        message: "你已经做过所有可用的谜题了，请3天后再来。",
        code: "NO_AVAILABLE_PUZZLES",
      };
      return;
    }
    
    ctx.response.status = 500;
    ctx.response.body = {
      error: "加载谜题失败",
      message: "加载谜题时出错，请重试。",
      code: "PUZZLE_LOAD_ERROR",
    };
  }
});

/**
 * POST /api/puzzle/submit
 * Submits an answer for the current puzzle
 */
router.post("/submit", requireAuth, async (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  // Get user's current puzzle session
  const session = userSessions.get(userId);
  if (!session) {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "没有进行中的谜题",
      message: "请先开始一道新谜题。",
      code: "NO_ACTIVE_PUZZLE",
    };
    return;
  }
  
  // Check if user has remaining attempts
  if (session.remainingAttempts <= 0) {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "没有剩余尝试次数",
      message: "你已用完此谜题的所有尝试次数。",
      code: "NO_ATTEMPTS_REMAINING",
    };
    return;
  }
  
  // Check PoW validation (15 minutes)
  if (!hasValidPow(userId)) {
    ctx.response.status = 403;
    ctx.response.body = {
      error: "需要完成人机验证",
      message: "请先完成人机验证后再提交��案。",
      code: "POW_REQUIRED",
    };
    return;
  }
  
  // Parse request body
  let body;
  try {
    body = await ctx.request.body.json();
  } catch {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "无效的请求体",
      message: "请求体必须是有效的 JSON。",
      code: "INVALID_JSON",
    };
    return;
  }
  
  const { answer } = body;
  
  // Validate answer format
  if (!answer || !Array.isArray(answer)) {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "答案格式无效",
      message: "答案必须是二维数字数组。",
      code: "INVALID_ANSWER_FORMAT",
    };
    return;
  }
  
  // Validate answer is a 2D array of numbers
  if (!answer.every((row: unknown) => 
    Array.isArray(row) && row.every((cell: unknown) => typeof cell === "number")
  )) {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "答案格式无效",
      message: "答案必须是二维数字数组。",
      code: "INVALID_ANSWER_FORMAT",
    };
    return;
  }
  
  // Validate the answer
  const validationResult = validatePuzzleAnswer(session.puzzleId, answer);
  
  if (!validationResult) {
    ctx.response.status = 500;
    ctx.response.body = {
      error: "验证错误",
      message: "验证答案时出错，请重试。",
      code: "VALIDATION_ERROR",
    };
    return;
  }
  
  if (validationResult.isCorrect) {
    // Puzzle solved! Award points instead of redemption code
    try {
      // Record completion and award points
      recordCompletion(userId);
      const { points, awarded } = awardPuzzleReward(userId, session.puzzleId);
      
      // Record puzzle statistics (success)
      recordPuzzleSuccess(session.puzzleId);
      
      // Record detailed submission
      createSubmissionRecord(
        userId,
        session.puzzleId,
        session.transformedPuzzle,
        answer,
        true
      );
      
      // Clear the session
      userSessions.delete(userId);
      clearSession(session.puzzleId);
      
      const dailyRemaining = getRemainingAttempts(userId);
      
      ctx.response.body = {
        success: true,
        correct: true,
        message: "恭喜！你成功解开了谜题！",
        pointsAwarded: awarded,
        pointsBalance: points.balance,
        dailyRemaining,
        dailyLimit: getDailyLimit(),
      };
    } catch (err) {
      console.error("Failed to award points:", err);
      ctx.response.status = 500;
      ctx.response.body = {
        error: "发放积分失败",
        message: "你解开了谜题，但我们无法发放积分，请联系管理员。",
        code: "POINTS_AWARD_ERROR",
      };
    }
  } else {
    // Incorrect answer - decrement attempts
    session.remainingAttempts -= 1;
    
    // Record puzzle statistics (submit only, not success)
    recordPuzzleSubmit(session.puzzleId);
    
    // Record detailed submission
    createSubmissionRecord(
      userId,
      session.puzzleId,
      session.transformedPuzzle,
      answer,
      false
    );
    
    if (session.remainingAttempts <= 0) {
      // No more attempts - puzzle failed
      // Record completion (failure counts too)
      recordCompletion(userId);
      
      // Get the correct answer to show
      const correctAnswer = getTransformedAnswer(session.puzzleId);
      
      // Clear the session
      userSessions.delete(userId);
      clearSession(session.puzzleId);
      
      const dailyRemaining = getRemainingAttempts(userId);
      
      ctx.response.body = {
        success: true,
        correct: false,
        message: "挑战失败，没有剩余尝试次数。",
        remainingAttempts: 0,
        correctAnswer,
        dailyRemaining,
        dailyLimit: getDailyLimit(),
        details: validationResult.details,
      };
    } else {
      // Still have attempts left
      ctx.response.body = {
        success: true,
        correct: false,
        message: `答案错误，还剩 ${session.remainingAttempts} 次尝试机会。`,
        remainingAttempts: session.remainingAttempts,
        details: validationResult.details,
      };
    }
  }
});

/**
 * GET /api/puzzle/answer/:id
 * Gets the correct answer for a puzzle (only available after failure)
 */
router.get("/answer/:id", requireAuth, (ctx: RouterContext<"/answer/:id", { id: string }, AuthState>) => {
  const puzzleId = ctx.params.id;
  
  if (!puzzleId) {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "缺少谜题 ID",
      message: "需要提供谜题 ID。",
      code: "MISSING_PUZZLE_ID",
    };
    return;
  }
  
  // Check if user has an active session for this puzzle
  const userId = ctx.state.user!.id;
  const session = userSessions.get(userId);
  
  // Only allow viewing answer if:
  // 1. User has no active session (puzzle was completed/failed)
  // 2. Or user's session is for a different puzzle
  if (session && session.puzzleId === puzzleId && session.remainingAttempts > 0) {
    ctx.response.status = 403;
    ctx.response.body = {
      error: "答案不可用",
      message: "在还有尝试次数时无法查看答案。",
      code: "ANSWER_NOT_AVAILABLE",
    };
    return;
  }
  
  const answer = getTransformedAnswer(puzzleId);
  
  if (!answer) {
    ctx.response.status = 404;
    ctx.response.body = {
      error: "答案未找到",
      message: "此谜题的答案不可用。",
      code: "ANSWER_NOT_FOUND",
    };
    return;
  }
  
  ctx.response.body = {
    puzzleId,
    answer,
  };
});

/**
 * GET /api/puzzle/status
 * Gets the current puzzle status for the user
 */
router.get("/status", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  const session = userSessions.get(userId);
  const dailyRemaining = getRemainingAttempts(userId);
  
  if (!session) {
    ctx.response.body = {
      hasActivePuzzle: false,
      dailyRemaining,
      dailyLimit: getDailyLimit(),
    };
    return;
  }
  
  ctx.response.body = {
    hasActivePuzzle: true,
    puzzleId: session.puzzleId,
    remainingAttempts: session.remainingAttempts,
    startedAt: session.startedAt,
    dailyRemaining,
    dailyLimit: getDailyLimit(),
  };
});

export default router;
