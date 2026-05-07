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
 * Uses China timezone (UTC+8) for date calculation
 */
export function getDailyCompletionCount(userId: string): number {
  const result = queryOne<{ completion_count: number }>(
    `SELECT completion_count FROM daily_completions
     WHERE user_id = ? AND completion_date = date('now', '+8 hours')`,
    [userId]
  );
  return result?.completion_count ?? 0;
}

/**
 * Increment the daily completion count for a user
 * Uses China timezone (UTC+8) for date calculation
 */
export function incrementDailyCompletion(userId: string): number {
  const db = getDb();
  
  db.prepare(`
    INSERT INTO daily_completions (user_id, completion_date, completion_count)
    VALUES (?, date('now', '+8 hours'), 1)
    ON CONFLICT (user_id, completion_date) DO UPDATE SET
      completion_count = completion_count + 1
  `).run(userId);
  
  const result = queryOne<{ completion_count: number }>(
    `SELECT completion_count FROM daily_completions
     WHERE user_id = ? AND completion_date = date('now', '+8 hours')`,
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
 * Uses China timezone (UTC+8) for date calculation
 */
export function resetDailyCompletion(userId: string): void {
  execute(
    `DELETE FROM daily_completions WHERE user_id = ? AND completion_date = date('now', '+8 hours')`,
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
 * Get the most recent N distinct puzzle IDs that a user has submitted
 * Ordered by most recent submission first
 */
export function getUserRecentSubmittedPuzzleIds(userId: string, limit: number): string[] {
  const results = query<{ puzzle_id: string }>(
    `SELECT puzzle_id FROM (
       SELECT puzzle_id, MAX(submitted_at) as last_submitted
       FROM submission_records
       WHERE user_id = ?
       GROUP BY puzzle_id
       ORDER BY last_submitted DESC
       LIMIT ?
     )`,
    [userId, limit]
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


// ============================================================================
// Gift Box System Types
// ============================================================================

export interface UserPoints {
  user_id: string;
  balance: number;
  total_earned: number;
  updated_at: string;
}

export interface PointTransaction {
  id: number;
  user_id: string;
  amount: number;
  type: string;
  reference_id: string | null;
  description: string | null;
  created_at: string;
}

export interface GiftProject {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  price: number;
  total_count: number;
  remaining_count: number;
  status: string;
  created_at: string;
}

export interface GiftItem {
  id: number;
  project_id: string;
  content: string;
  buyer_id: string | null;
  purchased_at: string | null;
  status: string;
}

export interface AdminLog {
  id: number;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: string | null;
  created_at: string;
}

// ============================================================================
// User Points CRUD Operations
// ============================================================================

/**
 * Get user's point balance
 */
export function getUserPoints(userId: string): UserPoints | null {
  return queryOne<UserPoints>(
    `SELECT user_id, balance, total_earned, updated_at FROM user_points WHERE user_id = ?`,
    [userId]
  );
}

/**
 * Initialize user points record if not exists
 */
export function ensureUserPoints(userId: string): UserPoints {
  const db = getDb();
  
  db.prepare(`
    INSERT OR IGNORE INTO user_points (user_id, balance, total_earned, updated_at)
    VALUES (?, 0, 0, datetime('now'))
  `).run(userId);
  
  return getUserPoints(userId)!;
}

/**
 * Add points to user (for puzzle rewards)
 */
export function addUserPoints(
  userId: string,
  amount: number,
  type: string,
  referenceId?: string,
  description?: string
): UserPoints {
  return transaction(() => {
    ensureUserPoints(userId);
    
    const db = getDb();
    
    // Update balance
    db.prepare(`
      UPDATE user_points 
      SET balance = balance + ?, 
          total_earned = total_earned + ?,
          updated_at = datetime('now')
      WHERE user_id = ?
    `).run(amount, amount > 0 ? amount : 0, userId);
    
    // Record transaction
    db.prepare(`
      INSERT INTO point_transactions (user_id, amount, type, reference_id, description, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(userId, amount, type, referenceId || null, description || null);
    
    return getUserPoints(userId)!;
  });
}

/**
 * Deduct points from user (for gift purchases)
 */
export function deductUserPoints(
  userId: string,
  amount: number,
  type: string,
  referenceId?: string,
  description?: string
): { success: boolean; points?: UserPoints; error?: string } {
  return transaction(() => {
    const points = ensureUserPoints(userId);
    
    if (points.balance < amount) {
      return { success: false, error: "积分不足" };
    }
    
    const db = getDb();
    
    // Update balance
    db.prepare(`
      UPDATE user_points 
      SET balance = balance - ?,
          updated_at = datetime('now')
      WHERE user_id = ?
    `).run(amount, userId);
    
    // Record transaction (negative amount)
    db.prepare(`
      INSERT INTO point_transactions (user_id, amount, type, reference_id, description, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(userId, -amount, type, referenceId || null, description || null);
    
    return { success: true, points: getUserPoints(userId)! };
  });
}

/**
 * Get user's point transaction history
 */
export function getPointTransactions(userId: string, limit: number = 50): PointTransaction[] {
  return query<PointTransaction>(
    `SELECT id, user_id, amount, type, reference_id, description, created_at
     FROM point_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
    [userId, limit]
  );
}

// ============================================================================
// Gift Project CRUD Operations
// ============================================================================

/**
 * Create a new gift project with items
 */
export function createGiftProject(
  id: string,
  creatorId: string,
  title: string,
  description: string | null,
  price: number,
  contents: string[]
): GiftProject {
  return transaction(() => {
    const db = getDb();
    
    // Create project
    db.prepare(`
      INSERT INTO gift_projects (id, creator_id, title, description, price, total_count, remaining_count, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'active', datetime('now'))
    `).run(id, creatorId, title, description, price, contents.length, contents.length);
    
    // Create items
    const insertItem = db.prepare(`
      INSERT INTO gift_items (project_id, content, status) VALUES (?, ?, 'available')
    `);
    
    for (const content of contents) {
      insertItem.run(id, content);
    }
    
    return getGiftProject(id)!;
  });
}

/**
 * Get a gift project by ID
 */
export function getGiftProject(id: string): GiftProject | null {
  return queryOne<GiftProject>(
    `SELECT id, creator_id, title, description, price, total_count, remaining_count, status, created_at
     FROM gift_projects WHERE id = ?`,
    [id]
  );
}

/**
 * Get active gift projects (for marketplace)
 */
export function getActiveGiftProjects(limit: number = 50, offset: number = 0): GiftProject[] {
  return query<GiftProject>(
    `SELECT id, creator_id, title, description, price, total_count, remaining_count, status, created_at
     FROM gift_projects WHERE status = 'active' AND remaining_count > 0
     ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
}

/**
 * Get gift projects by creator
 */
export function getGiftProjectsByCreator(creatorId: string): GiftProject[] {
  return query<GiftProject>(
    `SELECT id, creator_id, title, description, price, total_count, remaining_count, status, created_at
     FROM gift_projects WHERE creator_id = ? ORDER BY created_at DESC`,
    [creatorId]
  );
}

/**
 * Get all gift projects (for admin)
 */
export function getAllGiftProjects(limit: number = 100, offset: number = 0): GiftProject[] {
  return query<GiftProject>(
    `SELECT id, creator_id, title, description, price, total_count, remaining_count, status, created_at
     FROM gift_projects ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
}

/**
 * Update gift project status
 */
export function updateGiftProjectStatus(id: string, status: string): boolean {
  const affected = execute(
    `UPDATE gift_projects SET status = ? WHERE id = ?`,
    [status, id]
  );
  return affected > 0;
}

/**
 * Purchase a gift item from a project
 */
export function purchaseGiftItem(
  projectId: string,
  buyerId: string
): { success: boolean; item?: GiftItem; error?: string } {
  return transaction(() => {
    const db = getDb();
    
    // Get project
    const project = getGiftProject(projectId);
    if (!project) {
      return { success: false, error: "项目不存在" };
    }
    
    if (project.status !== "active") {
      return { success: false, error: "项目已关闭" };
    }
    
    if (project.remaining_count <= 0) {
      return { success: false, error: "礼盒已售罄" };
    }
    
    // Check user points
    const points = getUserPoints(buyerId);
    if (!points || points.balance < project.price) {
      return { success: false, error: "积分不足" };
    }
    
    // Get an available item
    const item = queryOne<GiftItem>(
      `SELECT id, project_id, content, buyer_id, purchased_at, status
       FROM gift_items WHERE project_id = ? AND status = 'available' LIMIT 1`,
      [projectId]
    );
    
    if (!item) {
      return { success: false, error: "没有可用的礼盒" };
    }
    
    // Deduct points
    db.prepare(`
      UPDATE user_points SET balance = balance - ?, updated_at = datetime('now') WHERE user_id = ?
    `).run(project.price, buyerId);
    
    // Record transaction
    db.prepare(`
      INSERT INTO point_transactions (user_id, amount, type, reference_id, description, created_at)
      VALUES (?, ?, 'gift_purchase', ?, ?, datetime('now'))
    `).run(buyerId, -project.price, projectId, `购买礼盒: ${project.title}`);
    
    // Update item
    db.prepare(`
      UPDATE gift_items SET buyer_id = ?, purchased_at = datetime('now'), status = 'sold' WHERE id = ?
    `).run(buyerId, item.id);
    
    // Update project remaining count
    db.prepare(`
      UPDATE gift_projects SET remaining_count = remaining_count - 1 WHERE id = ?
    `).run(projectId);
    
    // Check if sold out
    const updatedProject = getGiftProject(projectId);
    if (updatedProject && updatedProject.remaining_count <= 0) {
      db.prepare(`UPDATE gift_projects SET status = 'sold_out' WHERE id = ?`).run(projectId);
    }
    
    // Return updated item
    const purchasedItem = queryOne<GiftItem>(
      `SELECT id, project_id, content, buyer_id, purchased_at, status FROM gift_items WHERE id = ?`,
      [item.id]
    );
    
    return { success: true, item: purchasedItem! };
  });
}

/**
 * Get gift items purchased by a user
 */
export function getUserPurchasedGifts(userId: string): (GiftItem & { project_title: string; project_price: number })[] {
  return query<GiftItem & { project_title: string; project_price: number }>(
    `SELECT gi.id, gi.project_id, gi.content, gi.buyer_id, gi.purchased_at, gi.status,
            gp.title as project_title, gp.price as project_price
     FROM gift_items gi
     JOIN gift_projects gp ON gi.project_id = gp.id
     WHERE gi.buyer_id = ?
     ORDER BY gi.purchased_at DESC`,
    [userId]
  );
}

/**
 * Get purchase records for a project (for project creator)
 */
export function getProjectPurchaseRecords(projectId: string): {
  id: number;
  buyer_id: string;
  buyer_username: string;
  purchased_at: string;
}[] {
  return query<{
    id: number;
    buyer_id: string;
    buyer_username: string;
    purchased_at: string;
  }>(
    `SELECT gi.id, gi.buyer_id, u.username as buyer_username, gi.purchased_at
     FROM gift_items gi
     JOIN users u ON gi.buyer_id = u.id
     WHERE gi.project_id = ? AND gi.status = 'sold'
     ORDER BY gi.purchased_at DESC`,
    [projectId]
  );
}

// ============================================================================
// Admin Operations
// ============================================================================

/**
 * Create admin log entry
 */
export function createAdminLog(
  action: string,
  targetType?: string,
  targetId?: string,
  details?: object
): void {
  execute(
    `INSERT INTO admin_logs (action, target_type, target_id, details, created_at)
     VALUES (?, ?, ?, ?, datetime('now'))`,
    [action, targetType || null, targetId || null, details ? JSON.stringify(details) : null]
  );
}

/**
 * Get admin logs
 */
export function getAdminLogs(limit: number = 100): AdminLog[] {
  return query<AdminLog>(
    `SELECT id, action, target_type, target_id, details, created_at
     FROM admin_logs ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
}

/**
 * Get all users (for admin)
 */
export function getAllUsers(limit: number = 100, offset: number = 0): User[] {
  return query<User>(
    `SELECT id, username, created_at, last_login_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
}

/**
 * Get user count
 */
export function getUserCount(): number {
  const result = queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM users`);
  return result?.cnt ?? 0;
}

/**
 * Admin adjust user points
 */
export function adminAdjustPoints(
  userId: string,
  amount: number,
  description: string
): UserPoints {
  return addUserPoints(userId, amount, "admin_adjust", undefined, description);
}

/**
 * Get system statistics for admin
 */
export function getSystemStats(): {
  totalUsers: number;
  totalPoints: number;
  totalProjects: number;
  totalPurchases: number;
} {
  const users = queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM users`);
  const points = queryOne<{ total: number }>(`SELECT COALESCE(SUM(balance), 0) as total FROM user_points`);
  const projects = queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM gift_projects`);
  const purchases = queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM gift_items WHERE status = 'sold'`);
  
  return {
    totalUsers: users?.cnt ?? 0,
    totalPoints: points?.total ?? 0,
    totalProjects: projects?.cnt ?? 0,
    totalPurchases: purchases?.cnt ?? 0,
  };
}
