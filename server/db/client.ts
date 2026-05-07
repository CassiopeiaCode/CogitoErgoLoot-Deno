/**
 * Database Connection Module - SQLite
 * 
 * Implements SQLite database for the ARC Puzzle Game.
 * Uses Deno's built-in SQLite support.
 * 
 * Requirements: 9.2, 9.4
 */

import { Database, type BindValue } from "jsr:@db/sqlite@0.12";

// Database configuration
const DB_PATH = Deno.env.get("DB_PATH") || "./data/arc_puzzle.db";

// Singleton database instance
let db: Database | null = null;

/**
 * Initialize the database connection
 * Should be called once at application startup
 */
export function initializePool(): void {
  if (db) {
    console.warn("Database already initialized");
    return;
  }

  try {
    // Ensure data directory exists
    const dir = DB_PATH.substring(0, DB_PATH.lastIndexOf("/"));
    if (dir) {
      try {
        Deno.mkdirSync(dir, { recursive: true });
      } catch {
        // Directory might already exist
      }
    }

    db = new Database(DB_PATH);
    
    // Enable WAL mode for better concurrency
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA foreign_keys = ON");
    
    console.log(`✅ SQLite database initialized: ${DB_PATH}`);
  } catch (error) {
    console.error("❌ Failed to initialize database:", error);
    throw new Error(`Database initialization failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Get the database instance
 */
export function getDb(): Database {
  if (!db) {
    throw new Error("Database not initialized. Call initializePool() first.");
  }
  return db;
}

/**
 * Execute a query and return all rows
 */
export function query<T>(sql: string, params?: BindValue[]): T[] {
  const database = getDb();
  const stmt = database.prepare(sql);
  return stmt.all(...(params || [])) as T[];
}

/**
 * Execute a query and return a single row or null
 */
export function queryOne<T>(sql: string, params?: BindValue[]): T | null {
  const database = getDb();
  const stmt = database.prepare(sql);
  const row = stmt.get(...(params || []));
  return row as T | null;
}

/**
 * Execute a query that doesn't return rows (INSERT, UPDATE, DELETE)
 * Returns the number of affected rows
 */
export function execute(sql: string, params?: BindValue[]): number {
  const database = getDb();
  const stmt = database.prepare(sql);
  stmt.run(...(params || []));
  return database.changes;
}

/**
 * Execute multiple queries in a transaction
 */
export function transaction<T>(callback: () => T): T {
  const database = getDb();
  database.exec("BEGIN TRANSACTION");
  
  try {
    const result = callback();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

/**
 * Close the database connection
 */
export function closePool(): void {
  if (db) {
    db.close();
    db = null;
    console.log("Database connection closed");
  }
}

/**
 * Check if the database connection is healthy
 */
export function isHealthy(): boolean {
  if (!db) {
    return false;
  }
  
  try {
    db.prepare("SELECT 1").get();
    return true;
  } catch {
    return false;
  }
}

// Legacy exports for compatibility
export async function getClient(): Promise<Database> {
  return getDb();
}
