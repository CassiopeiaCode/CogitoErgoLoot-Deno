/**
 * Points Routes
 * 
 * Handles user points balance and transaction history.
 */

import { Router, Context } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  getBalance,
  getPointsInfo,
  getHistory,
  getPuzzleRewardPoints,
} from "../services/points_service.ts";

const router = new Router<AuthState>();

/**
 * GET /api/points/balance
 * Get current user's point balance
 */
router.get("/balance", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  const points = getPointsInfo(userId);
  
  ctx.response.body = {
    balance: points.balance,
    totalEarned: points.total_earned,
    puzzleReward: getPuzzleRewardPoints(),
  };
});

/**
 * GET /api/points/history
 * Get current user's point transaction history
 */
router.get("/history", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  const url = ctx.request.url;
  const limit = parseInt(url.searchParams.get("limit") || "50", 10);
  
  const transactions = getHistory(userId, Math.min(limit, 100));
  
  ctx.response.body = {
    transactions: transactions.map(t => ({
      id: t.id,
      amount: t.amount,
      type: t.type,
      referenceId: t.reference_id,
      description: t.description,
      createdAt: t.created_at,
    })),
  };
});

export default router;
