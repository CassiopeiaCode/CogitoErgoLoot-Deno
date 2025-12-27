/**
 * Database Module - Main Export
 * 
 * Re-exports all database functionality for convenient imports.
 */

// Connection pool and utilities
export {
  initializePool,
  closePool,
  getDb,
  query,
  queryOne,
  execute,
  transaction,
  isHealthy,
} from "./client.ts";

// Schema initialization
export {
  initializeSchema,
  dropAllTables,
  resetDatabase,
} from "./init.ts";

// Query functions and types
export {
  // Types
  type User,
  type RedemptionCode,
  type DailyCompletion,
  
  // User operations
  upsertUser,
  getUserById,
  getUserByUsername,
  updateUserLastLogin,
  deleteUser,
  
  // Redemption code operations
  createRedemptionCode,
  getRedemptionCode,
  getRedemptionCodesByUser,
  markRedemptionCodeUsed,
  redemptionCodeExists,
  deleteRedemptionCode,
  
  // Daily completion operations
  getDailyCompletionCount,
  incrementDailyCompletion,
  getDailyCompletion,
  getDailyCompletionHistory,
  resetDailyCompletion,
  
  // Transaction operations
  createRedemptionCodeWithValidation,
  recordCompletionAndCreateCode,
} from "./queries.ts";
