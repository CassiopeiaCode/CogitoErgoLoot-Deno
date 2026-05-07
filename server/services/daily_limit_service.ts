/**
 * Daily Limit Service
 * 
 * Manages daily puzzle completion limits for users.
 * Each user can complete up to 5 puzzles per day (UTC time).
 * 
 * Requirements: 7.1, 7.2, 7.4
 */

import {
  getDailyCompletionCount,
  incrementDailyCompletion,
} from "../db/queries.ts";

// Daily limit constant - users can complete 5 puzzles per day
const DAILY_LIMIT = 5;

/**
 * Get the remaining attempts for a user today
 * 
 * @param userId - The user's ID
 * @returns Number of remaining attempts (0 to DAILY_LIMIT)
 * 
 * Requirements: 7.5 - Display remaining daily attempts
 */
export function getRemainingAttempts(userId: string): number {
  const completedCount = getDailyCompletionCount(userId);
  const remaining = DAILY_LIMIT - completedCount;
  return Math.max(0, remaining);
}

/**
 * Record a puzzle completion (success or failure)
 * Increments the user's daily completion count by 1
 * 
 * @param userId - The user's ID
 * @returns The new completion count for today
 * 
 * Requirements: 7.1 - Increment daily count when puzzle is completed
 */
export function recordCompletion(userId: string): number {
  return incrementDailyCompletion(userId);
}

/**
 * Check if a user can start a new puzzle
 * Returns false if the user has reached their daily limit
 * 
 * @param userId - The user's ID
 * @returns true if user can start a new puzzle, false otherwise
 * 
 * Requirements: 7.2 - Prevent starting new puzzles when limit reached
 */
export function canStartNewPuzzle(userId: string): boolean {
  const remaining = getRemainingAttempts(userId);
  return remaining > 0;
}

/**
 * Get the daily limit constant
 * Useful for displaying to users
 */
export function getDailyLimit(): number {
  return DAILY_LIMIT;
}

/**
 * Get detailed daily status for a user
 * Returns both completed count and remaining attempts
 * 
 * @param userId - The user's ID
 * @returns Object with completed and remaining counts
 */
export function getDailyStatus(userId: string): {
  completed: number;
  remaining: number;
  limit: number;
} {
  const completed = getDailyCompletionCount(userId);
  const remaining = Math.max(0, DAILY_LIMIT - completed);
  
  return {
    completed,
    remaining,
    limit: DAILY_LIMIT,
  };
}
