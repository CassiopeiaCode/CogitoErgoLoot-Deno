/**
 * Redemption Routes
 * 
 * Handles redemption code history and management.
 * 
 * Requirements: 7.5 (related to displaying user's earned codes)
 */

import { Router, Context } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  getUserCodes,
  formatCodeForDisplay,
} from "../services/redemption_service.ts";

const router = new Router<AuthState>();

/**
 * GET /api/redemption/history
 * Gets all redemption codes earned by the current user
 * Note: puzzleId is hidden to prevent cheating
 */
router.get("/history", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  try {
    const codes = getUserCodes(userId);
    
    // Format codes for display (hide puzzleId to prevent cheating)
    const formattedCodes = codes.map(code => ({
      code: formatCodeForDisplay(code.code),
      createdAt: code.created_at,
      isUsed: code.is_used,
      usedAt: code.used_at,
    }));
    
    ctx.response.body = {
      codes: formattedCodes,
      total: formattedCodes.length,
    };
  } catch (err) {
    console.error("Failed to get redemption history:", err);
    ctx.response.status = 500;
    ctx.response.body = {
      error: "获取兑换记录失败",
      message: "获取兑换码记录时出错。",
      code: "REDEMPTION_HISTORY_ERROR",
    };
  }
});

/**
 * GET /api/redemption/stats
 * Gets statistics about the user's redemption codes
 */
router.get("/stats", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  try {
    const codes = getUserCodes(userId);
    
    const total = codes.length;
    const used = codes.filter(c => c.is_used).length;
    const unused = total - used;
    
    ctx.response.body = {
      total,
      used,
      unused,
    };
  } catch (err) {
    console.error("Failed to get redemption stats:", err);
    ctx.response.status = 500;
    ctx.response.body = {
      error: "获取兑换统计失败",
      message: "获取兑换码统计时出错。",
      code: "REDEMPTION_STATS_ERROR",
    };
  }
});

export default router;
