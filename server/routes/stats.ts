/**
 * Stats Routes
 * 
 * Provides puzzle statistics endpoints.
 */

import { Router, Context, RouterContext } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  getPuzzleStats,
  getAllPuzzleStats,
  getHardestPuzzles,
  getEasiestPuzzles,
  getPuzzleStatsSummary,
} from "../db/queries.ts";

const router = new Router<AuthState>();

/**
 * GET /api/stats/summary
 * Get overall statistics summary
 */
router.get("/summary", (ctx: Context<AuthState>) => {
  const summary = getPuzzleStatsSummary();
  
  ctx.response.body = {
    totalSubmits: summary.totalSubmits,
    totalSuccesses: summary.totalSuccesses,
    uniquePuzzles: summary.uniquePuzzles,
    overallSuccessRate: summary.totalSubmits > 0 
      ? (summary.totalSuccesses / summary.totalSubmits * 100).toFixed(2) + '%'
      : '0%',
  };
});

/**
 * GET /api/stats/puzzle/:id
 * Get statistics for a specific puzzle
 */
router.get("/puzzle/:id", (ctx: RouterContext<"/puzzle/:id", { id: string }, AuthState>) => {
  const puzzleId = ctx.params.id;
  
  if (!puzzleId) {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少谜题 ID" };
    return;
  }
  
  const stats = getPuzzleStats(puzzleId);
  
  if (!stats) {
    ctx.response.body = {
      puzzleId,
      submitCount: 0,
      successCount: 0,
      successRate: '0%',
    };
    return;
  }
  
  ctx.response.body = {
    puzzleId: stats.puzzle_id,
    submitCount: stats.submit_count,
    successCount: stats.success_count,
    successRate: stats.submit_count > 0 
      ? (stats.success_count / stats.submit_count * 100).toFixed(2) + '%'
      : '0%',
    firstSubmittedAt: stats.first_submitted_at,
    lastSubmittedAt: stats.last_submitted_at,
  };
});

/**
 * GET /api/stats/hardest
 * Get the hardest puzzles (lowest success rate)
 */
router.get("/hardest", (ctx: Context<AuthState>) => {
  const limit = parseInt(ctx.request.url.searchParams.get("limit") || "10");
  const minSubmits = parseInt(ctx.request.url.searchParams.get("minSubmits") || "5");
  
  const puzzles = getHardestPuzzles(minSubmits, limit);
  
  ctx.response.body = {
    puzzles: puzzles.map(p => ({
      puzzleId: p.puzzle_id,
      submitCount: p.submit_count,
      successCount: p.success_count,
      successRate: p.submit_count > 0 
        ? (p.success_count / p.submit_count * 100).toFixed(2) + '%'
        : '0%',
    })),
  };
});

/**
 * GET /api/stats/easiest
 * Get the easiest puzzles (highest success rate)
 */
router.get("/easiest", (ctx: Context<AuthState>) => {
  const limit = parseInt(ctx.request.url.searchParams.get("limit") || "10");
  const minSubmits = parseInt(ctx.request.url.searchParams.get("minSubmits") || "5");
  
  const puzzles = getEasiestPuzzles(minSubmits, limit);
  
  ctx.response.body = {
    puzzles: puzzles.map(p => ({
      puzzleId: p.puzzle_id,
      submitCount: p.submit_count,
      successCount: p.success_count,
      successRate: p.submit_count > 0 
        ? (p.success_count / p.submit_count * 100).toFixed(2) + '%'
        : '0%',
    })),
  };
});

/**
 * GET /api/stats/all
 * Get all puzzle statistics (requires auth)
 */
router.get("/all", requireAuth, (ctx: Context<AuthState>) => {
  const limit = parseInt(ctx.request.url.searchParams.get("limit") || "100");
  
  const puzzles = getAllPuzzleStats(limit);
  
  ctx.response.body = {
    puzzles: puzzles.map(p => ({
      puzzleId: p.puzzle_id,
      submitCount: p.submit_count,
      successCount: p.success_count,
      successRate: p.submit_count > 0 
        ? (p.success_count / p.submit_count * 100).toFixed(2) + '%'
        : '0%',
      firstSubmittedAt: p.first_submitted_at,
      lastSubmittedAt: p.last_submitted_at,
    })),
  };
});

export default router;
