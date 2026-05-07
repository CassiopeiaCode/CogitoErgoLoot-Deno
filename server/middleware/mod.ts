/**
 * Middleware Module
 * 
 * Re-exports all middleware for easy importing.
 */

export {
  sessionMiddleware,
  requireAuth,
  optionalAuth,
  setSessionCookie,
  clearSessionCookie,
  getCurrentUser,
  isAuthenticated,
  requireUserCondition,
  type AuthState,
} from "./auth.ts";

export {
  cors,
  corsMiddleware,
  devCors,
  prodCors,
  getEnvCors,
} from "./cors.ts";

export {
  isAdminConfigured,
  validateAdminCredentials,
  createAdminSession,
  validateAdminSession,
  invalidateAdminSession,
  requireAdmin,
  type AdminAuthState,
} from "./admin_auth.ts";
