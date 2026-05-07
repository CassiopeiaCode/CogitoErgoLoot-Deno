/**
 * Points Service
 * 
 * Manages user gift box points - earning from puzzles and spending on gifts.
 */

import {
  getUserPoints,
  ensureUserPoints,
  addUserPoints,
  deductUserPoints,
  getPointTransactions,
  type UserPoints,
  type PointTransaction,
} from "../db/queries.ts";

// Default reward points for solving a puzzle
const DEFAULT_PUZZLE_REWARD = 10;

// Maximum points a user can hold
const MAX_POINTS_BALANCE = 100;

/**
 * Get puzzle reward points from environment or use default
 */
export function getPuzzleRewardPoints(): number {
  const envValue = Deno.env.get("PUZZLE_REWARD_POINTS");
  if (envValue) {
    const parsed = parseInt(envValue, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return DEFAULT_PUZZLE_REWARD;
}

/**
 * Get maximum points balance
 */
export function getMaxPointsBalance(): number {
  return MAX_POINTS_BALANCE;
}

/**
 * Get user's current point balance
 */
export function getBalance(userId: string): number {
  const points = getUserPoints(userId);
  return points?.balance ?? 0;
}

/**
 * Get user's full points info
 */
export function getPointsInfo(userId: string): UserPoints {
  return ensureUserPoints(userId);
}

/**
 * Check if user has reached the points cap
 */
export function hasReachedPointsCap(userId: string): boolean {
  return getBalance(userId) >= MAX_POINTS_BALANCE;
}

/**
 * Award points for solving a puzzle
 */
export function awardPuzzleReward(userId: string, puzzleId: string): {
  points: UserPoints;
  awarded: number;
} {
  const rewardAmount = getPuzzleRewardPoints();
  const points = addUserPoints(
    userId,
    rewardAmount,
    "puzzle_reward",
    puzzleId,
    `解谜奖励: ${puzzleId}`
  );
  
  return { points, awarded: rewardAmount };
}

/**
 * Spend points (for gift purchases)
 */
export function spendPoints(
  userId: string,
  amount: number,
  referenceId: string,
  description: string
): { success: boolean; points?: UserPoints; error?: string } {
  return deductUserPoints(userId, amount, "gift_purchase", referenceId, description);
}

/**
 * Get user's transaction history
 */
export function getHistory(userId: string, limit: number = 50): PointTransaction[] {
  return getPointTransactions(userId, limit);
}

/**
 * Check if user has enough points
 */
export function hasEnoughPoints(userId: string, amount: number): boolean {
  return getBalance(userId) >= amount;
}
