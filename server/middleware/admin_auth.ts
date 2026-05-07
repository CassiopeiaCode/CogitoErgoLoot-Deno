/**
 * Admin Authentication Middleware
 * 
 * Provides ENV-based authentication for admin routes.
 * Uses ADMIN_USERNAME and ADMIN_PASSWORD from environment.
 */

import { Context, Middleware } from "../deps.ts";

// Admin session storage (in-memory, simple implementation)
const adminSessions = new Map<string, { expiresAt: number }>();

// Session duration: 24 hours
const SESSION_DURATION = 24 * 60 * 60 * 1000;

/**
 * Generate a random session token
 */
function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Get admin credentials from environment
 */
function getAdminCredentials(): { username: string; password: string } | null {
  const username = Deno.env.get("ADMIN_USERNAME");
  const password = Deno.env.get("ADMIN_PASSWORD");
  
  if (!username || !password) {
    return null;
  }
  
  return { username, password };
}

/**
 * Check if admin is configured
 */
export function isAdminConfigured(): boolean {
  return getAdminCredentials() !== null;
}

/**
 * Validate admin credentials
 */
export function validateAdminCredentials(username: string, password: string): boolean {
  const credentials = getAdminCredentials();
  
  if (!credentials) {
    return false;
  }
  
  return credentials.username === username && credentials.password === password;
}

/**
 * Create admin session
 */
export function createAdminSession(): string {
  const token = generateSessionToken();
  const expiresAt = Date.now() + SESSION_DURATION;
  
  adminSessions.set(token, { expiresAt });
  
  // Clean up expired sessions
  cleanupExpiredSessions();
  
  return token;
}

/**
 * Validate admin session token
 */
export function validateAdminSession(token: string): boolean {
  const session = adminSessions.get(token);
  
  if (!session) {
    return false;
  }
  
  if (Date.now() > session.expiresAt) {
    adminSessions.delete(token);
    return false;
  }
  
  return true;
}

/**
 * Invalidate admin session
 */
export function invalidateAdminSession(token: string): void {
  adminSessions.delete(token);
}

/**
 * Clean up expired sessions
 */
function cleanupExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of adminSessions.entries()) {
    if (now > session.expiresAt) {
      adminSessions.delete(token);
    }
  }
}

/**
 * Extract admin token from request
 */
function getAdminToken(ctx: Context): string | null {
  // Check Authorization header
  const authHeader = ctx.request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  
  // Check cookie
  const cookies = ctx.request.headers.get("Cookie");
  if (cookies) {
    const match = cookies.match(/admin_token=([^;]+)/);
    if (match) {
      return match[1];
    }
  }
  
  return null;
}

/**
 * Admin authentication state
 */
export interface AdminAuthState {
  isAdmin: boolean;
}

/**
 * Middleware to require admin authentication
 */
export function requireAdmin(): Middleware<AdminAuthState> {
  return async (ctx: Context<AdminAuthState>, next: () => Promise<unknown>) => {
    if (!isAdminConfigured()) {
      ctx.response.status = 503;
      ctx.response.body = {
        error: "管理功能未配置",
        message: "请在环境变量中配置 ADMIN_USERNAME 和 ADMIN_PASSWORD",
        code: "ADMIN_NOT_CONFIGURED",
      };
      return;
    }
    
    const token = getAdminToken(ctx);
    
    if (!token || !validateAdminSession(token)) {
      ctx.response.status = 401;
      ctx.response.body = {
        error: "未授权",
        message: "请先登录管理后台",
        code: "ADMIN_UNAUTHORIZED",
      };
      return;
    }
    
    ctx.state.isAdmin = true;
    await next();
  };
}
