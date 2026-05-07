/**
 * Daily Limit Routes
 * 
 * Handles daily puzzle limit tracking and status.
 * 
 * Requirements: 7.5
 */

import { Router, Context } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  getRemainingAttempts,
  getDailyLimit,
  getDailyStatus,
} from "../services/daily_limit_service.ts";

const router = new Router<AuthState>();

/**
 * GET /api/daily/remaining
 * Gets the remaining daily attempts for the current user
 * 
 * Requirements: 7.5 - Display remaining daily attempts
 */
router.get("/remaining", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  try {
    const status = getDailyStatus(userId);
    
    ctx.response.body = {
      remaining: status.remaining,
      completed: status.completed,
      limit: status.limit,
    };
  } catch (err) {
    console.error("Failed to get daily status:", err);
    ctx.response.status = 500;
    ctx.response.body = {
      error: "获取每日状态失败",
      message: "获取每日状态时出错。",
      code: "DAILY_STATUS_ERROR",
    };
  }
});

/**
 * GET /api/daily/status
 * Gets detailed daily status for the current user
 */
router.get("/status", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  try {
    const status = getDailyStatus(userId);
    const canStart = status.remaining > 0;
    
    ctx.response.body = {
      ...status,
      canStartNewPuzzle: canStart,
      message: canStart 
        ? `今日还剩 ${status.remaining} 道谜题。`
        : "今日次数已达上限，请明天再来。",
    };
  } catch (err) {
    console.error("Failed to get daily status:", err);
    ctx.response.status = 500;
    ctx.response.body = {
      error: "获取每日状态失败",
      message: "获取每日状态时出错。",
      code: "DAILY_STATUS_ERROR",
    };
  }
});

export default router;
