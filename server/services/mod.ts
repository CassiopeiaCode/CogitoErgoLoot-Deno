/**
 * Services Module
 * 
 * Re-exports all services for easy importing.
 */

// Auth Service
export {
  getAuthorizationUrl,
  handleCallback,
  validateSession,
  getSessionData,
  invalidateSession,
  getActiveSessionCount,
  isOAuthConfigured,
  AuthError,
} from "./auth_service.ts";

// Color Mapper
export {
  generatePermutation,
  applyPermutation,
  applyInversePermutation,
  getInversePermutation,
} from "./color_mapper.ts";

// Puzzle Service
export {
  loadRandomPuzzle,
  getPuzzleById,
  getOriginalAnswer,
  type Puzzle,
  type TransformedPuzzle,
} from "./puzzle_service.ts";

// Answer Validator
export {
  validateAnswer,
  validateDimensions,
  type ValidationResult,
} from "./answer_validator.ts";

// Daily Limit Service
export {
  getRemainingAttempts,
  recordCompletion,
  canStartNewPuzzle,
  getDailyLimit,
  getDailyStatus,
} from "./daily_limit_service.ts";

// Redemption Service
export {
  generateCode,
  validateCode,
  markAsUsed,
  getCodeDetails,
  getUserCodes,
  formatCodeForDisplay,
  parseFormattedCode,
} from "./redemption_service.ts";
