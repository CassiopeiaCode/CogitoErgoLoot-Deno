/**
 * Database Query Module - SQLite
 * 
 * Implements CRUD operations for all database entities.
 * Uses parameterized queries to prevent SQL injection.
 * 
 * Requirements: 9.1, 9.2, 9.3, 9.5
 */

import { query, queryOne, execute, transaction, getDb } from "./client.ts";

// ============================================================================
// Type Definitions
// ============================================================================

export interface User {
  id: string;
  username: string;
  created_at: string;
  last_login_at: string;
}

export interface RedemptionCode {
  code: string;
  user_id: string;
  puzzle_id: string;
  created_at: string;
  used_at: string | null;
  is_used: number; // SQLite uses 0/1 for boolean
}

export interface DailyCompletion {
  user_id: string;
  completion_date: string;
  completion_count: number;
}

export interface PuzzleStats {
  puzzle_id: string;
  submit_count: number;
  success_count: number;
  first_submitted_at: string;
  last_submitted_at: string;
}

export interface SubmissionRecord {
  id: number;
  user_id: string;
  puzzle_id: string;
  transformed_puzzle: string;
  user_answer: string;
  is_correct: number;
  submitted_at: string;
}

// ============================================================================
// User CRUD Operations
// Requirements: 9.1 - Store user_id and username in the database
// ============================================================================

/**
 * Create a new user or update existing user's last login time
 */
export function upsertUser(id: string, username: string): User {
  const db = getDb();
  
  // Try to insert, on conflict update
  db.prepare(`
    INSERT INTO users (id, username, created_at, last_login_at)
    VALUES (?, ?, datetime('now'), datetime('now'))
    ON CONFLICT (id) DO UPDATE SET
      username = excluded.username,
      last_login_at = datetime('now')
  `).run(id, username);
  
  const result = queryOne<User>(
    `SELECT id, username, created_at, last_login_at FROM users WHERE id = ?`,
    [id]
  );
  
  if (!result) {
    throw new Error("Failed to upsert user");
  }
  return result;
}

/**
 * Get a user by ID
 */
export function getUserById(id: string): User | null {
  return queryOne<User>(
    `SELECT id, username, created_at, last_login_at FROM users WHERE id = ?`,
    [id]
  );
}

/**
 * Get a user by username
 */
export function getUserByUsername(username: string): User | null {
  return queryOne<User>(
    `SELECT id, username, created_at, last_login_at FROM users WHERE username = ?`,
    [username]
  );
}

/**
 * Update user's last login time
 */
export function updateUserLastLogin(id: string): void {
  execute(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`, [id]);
}

/**
 * Delete a user (cascades to related records)
 */
export function deleteUser(id: string): boolean {
  const affected = execute(`DELETE FROM users WHERE id = ?`, [id]);
  return affected > 0;
}

// ============================================================================
// Redemption Code CRUD Operations
// Requirements: 9.2 - Persist redemption codes to the database
// ============================================================================

/**
 * Create a new redemption code
 */
export function createRedemptionCode(
  code: string,
  userId: string,
  puzzleId: string
): RedemptionCode {
  execute(
    `INSERT INTO redemption_codes (code, user_id, puzzle_id, created_at, is_used)
     VALUES (?, ?, ?, datetime('now'), 0)`,
    [code, userId, puzzleId]
  );
  
  const result = queryOne<RedemptionCode>(
    `SELECT code, user_id, puzzle_id, created_at, used_at, is_used
     FROM redemption_codes WHERE code = ?`,
    [code]
  );
  
  if (!result) {
    throw new Error("Failed to create redemption code");
  }
  return result;
}

/**
 * Get a redemption code by code string
 */
export function getRedemptionCode(code: string): RedemptionCode | null {
  return queryOne<RedemptionCode>(
    `SELECT code, user_id, puzzle_id, created_at, used_at, is_used
     FROM redemption_codes WHERE code = ?`,
    [code]
  );
}

/**
 * Get all redemption codes for a user
 */
export function getRedemptionCodesByUser(userId: string): RedemptionCode[] {
  return query<RedemptionCode>(
    `SELECT code, user_id, puzzle_id, created_at, used_at, is_used
     FROM redemption_codes WHERE user_id = ? ORDER BY created_at DESC`,
    [userId]
  );
}

/**
 * Mark a redemption code as used
 */
export function markRedemptionCodeUsed(code: string): boolean {
  const affected = execute(
    `UPDATE redemption_codes SET is_used = 1, used_at = datetime('now')
     WHERE code = ? AND is_used = 0`,
    [code]
  );
  return affected > 0;
}

/**
 * Check if a redemption code exists
 */
export function redemptionCodeExists(code: string): boolean {
  const result = queryOne<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM redemption_codes WHERE code = ?`,
    [code]
  );
  return (result?.cnt ?? 0) > 0;
}

/**
 * Delete a redemption code
 */
export function deleteRedemptionCode(code: string): boolean {
  const affected = execute(`DELETE FROM redemption_codes WHERE code = ?`, [code]);
  return affected > 0;
}

// ============================================================================
// Daily Completion CRUD Operations
// Requirements: 9.3 - Persist completion counts
// ============================================================================

/**
 * Get today's completion count for a user
 */
export function getDailyCompletionCount(userId: string): number {
  const result = queryOne<{ completion_count: number }>(
    `SELECT completion_count FROM daily_completions
     WHERE user_id = ? AND completion_date = date('now')`,
    [userId]
  );
  return result?.completion_count ?? 0;
}

/**
 * Increment the daily completion count for a user
 */
export function incrementDailyCompletion(userId: string): number {
  const db = getDb();
  
  db.prepare(`
    INSERT INTO daily_completions (user_id, completion_date, completion_count)
    VALUES (?, date('now'), 1)
    ON CONFLICT (user_id, completion_date) DO UPDATE SET
      completion_count = completion_count + 1
  `).run(userId);
  
  const result = queryOne<{ completion_count: number }>(
    `SELECT completion_count FROM daily_completions
     WHERE user_id = ? AND completion_date = date('now')`,
    [userId]
  );
  
  return result?.completion_count ?? 0;
}

/**
 * Get daily completion record for a user on a specific date
 */
export function getDailyCompletion(
  userId: string,
  date: Date
): DailyCompletion | null {
  const dateStr = date.toISOString().split("T")[0];
  return queryOne<DailyCompletion>(
    `SELECT user_id, completion_date, completion_count
     FROM daily_completions WHERE user_id = ? AND completion_date = ?`,
    [userId, dateStr]
  );
}

/**
 * Get all daily completions for a user
 */
export function getDailyCompletionHistory(
  userId: string,
  limit: number = 30
): DailyCompletion[] {
  return query<DailyCompletion>(
    `SELECT user_id, completion_date, completion_count
     FROM daily_completions WHERE user_id = ?
     ORDER BY completion_date DESC LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Reset daily completion count for a user (for testing purposes)
 */
export function resetDailyCompletion(userId: string): void {
  execute(
    `DELETE FROM daily_completions WHERE user_id = ? AND completion_date = date('now')`,
    [userId]
  );
}

// ============================================================================
// Transaction-based Operations
// ============================================================================

/**
 * Create a redemption code with user validation in a transaction
 */
export function createRedemptionCodeWithValidation(
  code: string,
  userId: string,
  puzzleId: string
): RedemptionCode {
  return transaction(() => {
    // Verify user exists
    const user = getUserById(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }
    
    // Create redemption code
    return createRedemptionCode(code, userId, puzzleId);
  });
}

/**
 * Record puzzle completion and create redemption code in a transaction
 */
export function recordCompletionAndCreateCode(
  userId: string,
  puzzleId: string,
  code: string
): { redemptionCode: RedemptionCode; dailyCount: number } {
  return transaction(() => {
    const dailyCount = incrementDailyCompletion(userId);
    const redemptionCode = createRedemptionCode(code, userId, puzzleId);
    
    return { redemptionCode, dailyCount };
  });
}

// ============================================================================
// Puzzle Statistics CRUD Operations
// ============================================================================

/**
 * Record a puzzle submission (increment submit_count)
 */
export function recordPuzzleSubmit(puzzleId: string): void {
  const db = getDb();
  
  db.prepare(`
    INSERT INTO puzzle_stats (puzzle_id, submit_count, success_count, first_submitted_at, last_submitted_at)
    VALUES (?, 1, 0, datetime('now'), datetime('now'))
    ON CONFLICT (puzzle_id) DO UPDATE SET
      submit_count = submit_count + 1,
      last_submitted_at = datetime('now')
  `).run(puzzleId);
}

/**
 * Record a puzzle success (increment both submit_count and success_count)
 */
export function recordPuzzleSuccess(puzzleId: string): void {
  const db = getDb();
  
  db.prepare(`
    INSERT INTO puzzle_stats (puzzle_id, submit_count, success_count, first_submitted_at, last_submitted_at)
    VALUES (?, 1, 1, datetime('now'), datetime('now'))
    ON CONFLICT (puzzle_id) DO UPDATE SET
      submit_count = submit_count + 1,
      success_count = success_count + 1,
      last_submitted_at = datetime('now')
  `).run(puzzleId);
}

/**
 * Get statistics for a specific puzzle
 */
export function getPuzzleStats(puzzleId: string): PuzzleStats | null {
  return queryOne<PuzzleStats>(
    `SELECT puzzle_id, submit_count, success_count, first_submitted_at, last_submitted_at
     FROM puzzle_stats WHERE puzzle_id = ?`,
    [puzzleId]
  );
}

/**
 * Get all puzzle statistics ordered by success rate (descending)
 */
export function getAllPuzzleStats(limit: number = 100): PuzzleStats[] {
  return query<PuzzleStats>(
    `SELECT puzzle_id, submit_count, success_count, first_submitted_at, last_submitted_at
     FROM puzzle_stats
     ORDER BY CAST(success_count AS REAL) / NULLIF(submit_count, 0) DESC
     LIMIT ?`,
    [limit]
  );
}

/**
 * Get hardest puzzles (lowest success rate with minimum submissions)
 */
export function getHardestPuzzles(minSubmits: number = 5, limit: number = 10): PuzzleStats[] {
  return query<PuzzleStats>(
    `SELECT puzzle_id, submit_count, success_count, first_submitted_at, last_submitted_at
     FROM puzzle_stats
     WHERE submit_count >= ?
     ORDER BY CAST(success_count AS REAL) / submit_count ASC
     LIMIT ?`,
    [minSubmits, limit]
  );
}

/**
 * Get easiest puzzles (highest success rate with minimum submissions)
 */
export function getEasiestPuzzles(minSubmits: number = 5, limit: number = 10): PuzzleStats[] {
  return query<PuzzleStats>(
    `SELECT puzzle_id, submit_count, success_count, first_submitted_at, last_submitted_at
     FROM puzzle_stats
     WHERE submit_count >= ?
     ORDER BY CAST(success_count AS REAL) / submit_count DESC
     LIMIT ?`,
    [minSubmits, limit]
  );
}

/**
 * Get total statistics summary
 */
export function getPuzzleStatsSummary(): { totalSubmits: number; totalSuccesses: number; uniquePuzzles: number } {
  const result = queryOne<{ total_submits: number; total_successes: number; unique_puzzles: number }>(
    `SELECT 
       COALESCE(SUM(submit_count), 0) as total_submits,
       COALESCE(SUM(success_count), 0) as total_successes,
       COUNT(*) as unique_puzzles
     FROM puzzle_stats`
  );
  
  return {
    totalSubmits: result?.total_submits ?? 0,
    totalSuccesses: result?.total_successes ?? 0,
    uniquePuzzles: result?.unique_puzzles ?? 0,
  };
}


// ============================================================================
// Submission Records CRUD Operations
// ============================================================================

/**
 * Record a user submission with full details
 */
export function createSubmissionRecord(
  userId: string,
  puzzleId: string,
  transformedPuzzle: object,
  userAnswer: number[][],
  isCorrect: boolean
): void {
  execute(
    `INSERT INTO submission_records (user_id, puzzle_id, transformed_puzzle, user_answer, is_correct, submitted_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))`,
    [
      userId,
      puzzleId,
      JSON.stringify(transformedPuzzle),
      JSON.stringify(userAnswer),
      isCorrect ? 1 : 0,
    ]
  );
}

/**
 * Get puzzle IDs that a user has submitted in the last N days
 */
export function getUserRecentPuzzleIds(userId: string, days: number = 3): string[] {
  const results = query<{ puzzle_id: string }>(
    `SELECT DISTINCT puzzle_id FROM submission_records
     WHERE user_id = ? AND submitted_at >= datetime('now', '-' || ? || ' days')`,
    [userId, days]
  );
  return results.map(r => r.puzzle_id);
}

/**
 * Check if a user has submitted a specific puzzle in the last N days
 */
export function hasUserSubmittedPuzzleRecently(
  userId: string,
  puzzleId: string,
  days: number = 3
): boolean {
  const result = queryOne<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM submission_records
     WHERE user_id = ? AND puzzle_id = ? AND submitted_at >= datetime('now', '-' || ? || ' days')`,
    [userId, puzzleId, days]
  );
  return (result?.cnt ?? 0) > 0;
}

/**
 * Get submission history for a user
 */
export function getUserSubmissionHistory(
  userId: string,
  limit: number = 50
): SubmissionRecord[] {
  return query<SubmissionRecord>(
    `SELECT id, user_id, puzzle_id, transformed_puzzle, user_answer, is_correct, submitted_at
     FROM submission_records
     WHERE user_id = ?
     ORDER BY submitted_at DESC
     LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get all submissions for a specific puzzle
 */
export function getPuzzleSubmissions(
  puzzleId: string,
  limit: number = 100
): SubmissionRecord[] {
  return query<SubmissionRecord>(
    `SELECT id, user_id, puzzle_id, transformed_puzzle, user_answer, is_correct, submitted_at
     FROM submission_records
     WHERE puzzle_id = ?
     ORDER BY submitted_at DESC
     LIMIT ?`,
    [puzzleId, limit]
  );
}

/**
 * Get recent submissions across all users
 */
export function getRecentSubmissions(limit: number = 50): SubmissionRecord[] {
  return query<SubmissionRecord>(
    `SELECT id, user_id, puzzle_id, transformed_puzzle, user_answer, is_correct, submitted_at
     FROM submission_records
     ORDER BY submitted_at DESC
     LIMIT ?`,
    [limit]
  );
}
