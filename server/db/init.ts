/**
 * Database Initialization Script - SQLite
 * 
 * Creates the required database tables for the ARC Puzzle Game.
 * Run this script to set up a fresh database or reset an existing one.
 * 
 * Requirements: 9.2, 9.4
 */

import { getDb, initializePool, closePool } from "./client.ts";

/**
 * SQL schema for the ARC Puzzle Game database (SQLite compatible)
 */
const SCHEMA_SQL = `
-- Users table: stores linux.do OAuth user information
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  last_login_at TEXT DEFAULT (datetime('now'))
);

-- Redemption codes table: stores generated reward codes (legacy, kept for history)
CREATE TABLE IF NOT EXISTS redemption_codes (
  code TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  puzzle_id TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  used_at TEXT NULL,
  is_used INTEGER DEFAULT 0
);

-- Daily completions table: tracks puzzle completion counts per user per day
CREATE TABLE IF NOT EXISTS daily_completions (
  user_id TEXT NOT NULL REFERENCES users(id),
  completion_date TEXT NOT NULL,
  completion_count INTEGER DEFAULT 0,
  PRIMARY KEY (user_id, completion_date)
);

-- Puzzle statistics table: tracks submission and success counts per puzzle
CREATE TABLE IF NOT EXISTS puzzle_stats (
  puzzle_id TEXT PRIMARY KEY,
  submit_count INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  first_submitted_at TEXT DEFAULT (datetime('now')),
  last_submitted_at TEXT DEFAULT (datetime('now'))
);

-- User submission records table: detailed submission history
CREATE TABLE IF NOT EXISTS submission_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  puzzle_id TEXT NOT NULL,
  transformed_puzzle TEXT NOT NULL,
  user_answer TEXT NOT NULL,
  is_correct INTEGER NOT NULL,
  submitted_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================================
-- Gift Box System Tables
-- ============================================================================

-- User points table: tracks user gift box points balance
CREATE TABLE IF NOT EXISTS user_points (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  balance INTEGER DEFAULT 0,
  total_earned INTEGER DEFAULT 0,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Point transactions table: records all point changes
CREATE TABLE IF NOT EXISTS point_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL,
  type TEXT NOT NULL,
  reference_id TEXT,
  description TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Gift projects table: a project contains multiple gift items at same price
CREATE TABLE IF NOT EXISTS gift_projects (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL,
  total_count INTEGER NOT NULL,
  remaining_count INTEGER NOT NULL,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now'))
);

-- Gift items table: individual gift contents (usually redemption codes)
CREATE TABLE IF NOT EXISTS gift_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id TEXT NOT NULL REFERENCES gift_projects(id),
  content TEXT NOT NULL,
  buyer_id TEXT REFERENCES users(id),
  purchased_at TEXT,
  status TEXT DEFAULT 'available'
);

-- Admin operation logs table
CREATE TABLE IF NOT EXISTS admin_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_redemption_user ON redemption_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_redemption_created ON redemption_codes(created_at);
CREATE INDEX IF NOT EXISTS idx_daily_user_date ON daily_completions(user_id, completion_date);
CREATE INDEX IF NOT EXISTS idx_puzzle_stats_success ON puzzle_stats(success_count);
CREATE INDEX IF NOT EXISTS idx_submission_user ON submission_records(user_id);
CREATE INDEX IF NOT EXISTS idx_submission_puzzle ON submission_records(puzzle_id);
CREATE INDEX IF NOT EXISTS idx_submission_user_puzzle_time ON submission_records(user_id, puzzle_id, submitted_at);
CREATE INDEX IF NOT EXISTS idx_point_transactions_user ON point_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_point_transactions_type ON point_transactions(type);
CREATE INDEX IF NOT EXISTS idx_gift_projects_creator ON gift_projects(creator_id);
CREATE INDEX IF NOT EXISTS idx_gift_projects_status ON gift_projects(status);
CREATE INDEX IF NOT EXISTS idx_gift_items_project ON gift_items(project_id);
CREATE INDEX IF NOT EXISTS idx_gift_items_buyer ON gift_items(buyer_id);
CREATE INDEX IF NOT EXISTS idx_gift_items_status ON gift_items(status);
`;

/**
 * Initialize the database schema
 * Creates all required tables if they don't exist
 */
export function initializeSchema(): void {
  const db = getDb();
  
  try {
    console.log("🔧 Initializing database schema...");
    db.exec(SCHEMA_SQL);
    console.log("✅ Database schema initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize database schema:", error);
    throw error;
  }
}

/**
 * Drop all tables (use with caution!)
 * Only for development/testing purposes
 */
export function dropAllTables(): void {
  const db = getDb();
  
  try {
    console.log("⚠️ Dropping all tables...");
    db.exec(`
      DROP TABLE IF EXISTS admin_logs;
      DROP TABLE IF EXISTS gift_items;
      DROP TABLE IF EXISTS gift_projects;
      DROP TABLE IF EXISTS point_transactions;
      DROP TABLE IF EXISTS user_points;
      DROP TABLE IF EXISTS submission_records;
      DROP TABLE IF EXISTS puzzle_stats;
      DROP TABLE IF EXISTS daily_completions;
      DROP TABLE IF EXISTS redemption_codes;
      DROP TABLE IF EXISTS users;
    `);
    console.log("✅ All tables dropped");
  } catch (error) {
    console.error("❌ Failed to drop tables:", error);
    throw error;
  }
}

/**
 * Reset the database (drop and recreate all tables)
 * Only for development/testing purposes
 */
export function resetDatabase(): void {
  dropAllTables();
  initializeSchema();
}

// Run initialization if this script is executed directly
if (import.meta.main) {
  const args = Deno.args;
  
  try {
    initializePool();
    
    if (args.includes("--reset")) {
      console.log("🔄 Resetting database...");
      resetDatabase();
    } else if (args.includes("--drop")) {
      console.log("🗑️ Dropping all tables...");
      dropAllTables();
    } else {
      initializeSchema();
    }
    
    console.log("✅ Database initialization complete");
  } catch (error) {
    console.error("❌ Database initialization failed:", error);
    Deno.exit(1);
  } finally {
    closePool();
  }
}
