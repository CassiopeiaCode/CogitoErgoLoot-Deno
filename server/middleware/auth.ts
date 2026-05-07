/**
 * Authentication Middleware
 * 
 * Provides session management and authentication protection for routes.
 * 
 * Requirements: 1.1, 1.3
 */

import type { Context, Middleware, State } from "../deps.ts";
import {
  validateSession,
  getSessionData,
  type AuthError,
} from "../services/auth_service.ts";
import type { User } from "../db/queries.ts";

// Session cookie name
const SESSION_COOKIE_NAME = "arc_session";

// Extended state interface with user information
export interface AuthState extends State {
  user?: User;
  sessionToken?: string;
}

/**
 * Extract session token from request
 * Checks both cookies and Authorization header
 */
async function extractSessionToken(ctx: Context): Promise<string | null> {
  // First, try to get from cookie
  const cookieToken = await ctx.cookies.get(SESSION_COOKIE_NAME);
  if (cookieToken) {
    return cookieToken;
  }
  
  // Then, try Authorization header (Bearer token)
  const authHeader = ctx.request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  
  return null;
}

/**
 * Session middleware
 * 
 * Attaches user information to the context state if a valid session exists.
 * Does NOT block requests without authentication - use requireAuth for that.
 * 
 * Usage:
 * ```typescript
 * app.use(sessionMiddleware);
 * ```
 * 
 * Requirements: 1.3 - Display username in interface (requires session data)
 */
export const sessionMiddleware: Middleware<AuthState> = async (ctx, next) => {
  const sessionToken = await extractSessionToken(ctx);
  
  if (sessionToken) {
    try {
      const user = validateSession(sessionToken);
      if (user) {
        ctx.state.user = user;
        ctx.state.sessionToken = sessionToken;
      }
    } catch (error) {
      // Log but don't block - session validation failed
      console.warn("Session validation error:", error);
    }
  }
  
  await next();
};

/**
 * Authentication required middleware
 * 
 * Blocks requests without valid authentication.
 * Should be used after sessionMiddleware on protected routes.
 * 
 * Usage:
 * ```typescript
 * router.get("/api/protected", requireAuth, (ctx) => {
 *   // ctx.state.user is guaranteed to exist
 * });
 * ```
 * 
 * Requirements: 1.1 - Redirect to OAuth login when not authenticated
 */
export const requireAuth: Middleware<AuthState> = async (ctx, next) => {
  if (!ctx.state.user) {
    // Check if this is an API request or browser request
    const acceptHeader = ctx.request.headers.get("Accept") || "";
    const isApiRequest = acceptHeader.includes("application/json") ||
      ctx.request.url.pathname.startsWith("/api/");
    
    if (isApiRequest) {
      // Return JSON error for API requests
      ctx.response.status = 401;
      ctx.response.body = {
        error: "Unauthorized",
        message: "Authentication required",
        code: "AUTH_REQUIRED",
      };
    } else {
      // Redirect to login for browser requests
      ctx.response.redirect("/api/auth/login");
    }
    return;
  }
  
  await next();
};

/**
 * Optional authentication middleware
 * 
 * Similar to sessionMiddleware but explicitly marks that auth is optional.
 * Useful for routes that behave differently for authenticated vs anonymous users.
 */
export const optionalAuth: Middleware<AuthState> = sessionMiddleware;

/**
 * Set session cookie
 * 
 * @param ctx - Oak context
 * @param sessionToken - Session token to set
 * @param maxAge - Cookie max age in seconds (default: 7 days)
 */
export async function setSessionCookie(
  ctx: Context,
  sessionToken: string,
  maxAge: number = 7 * 24 * 60 * 60
): Promise<void> {
  // 在反向代理后面时，使用 TRUST_PROXY 环境变量
  const isProduction = Deno.env.get("DENO_ENV") === "production";
  const trustProxy = Deno.env.get("TRUST_PROXY") === "true";
  const useSecureCookie = isProduction && !trustProxy;
  
  await ctx.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: useSecureCookie,
    sameSite: "lax",
    maxAge,
    path: "/",
  });
}

/**
 * Clear session cookie
 * 
 * @param ctx - Oak context
 */
export async function clearSessionCookie(ctx: Context): Promise<void> {
  await ctx.cookies.delete(SESSION_COOKIE_NAME, {
    path: "/",
  });
}

/**
 * Get current user from context
 * Throws if user is not authenticated
 * 
 * @param ctx - Oak context with AuthState
 * @returns User object
 * @throws Error if not authenticated
 */
export function getCurrentUser(ctx: Context<AuthState>): User {
  if (!ctx.state.user) {
    throw new Error("User not authenticated");
  }
  return ctx.state.user;
}

/**
 * Check if current request is authenticated
 * 
 * @param ctx - Oak context with AuthState
 * @returns true if authenticated, false otherwise
 */
export function isAuthenticated(ctx: Context<AuthState>): boolean {
  return ctx.state.user !== undefined;
}

/**
 * Create a middleware that requires specific user conditions
 * 
 * @param condition - Function that checks if user meets requirements
 * @param errorMessage - Error message if condition fails
 * @returns Middleware that enforces the condition
 */
export function requireUserCondition(
  condition: (user: User) => boolean,
  errorMessage: string = "Access denied"
): Middleware<AuthState> {
  return async (ctx, next) => {
    if (!ctx.state.user) {
      ctx.response.status = 401;
      ctx.response.body = {
        error: "Unauthorized",
        message: "Authentication required",
        code: "AUTH_REQUIRED",
      };
      return;
    }
    
    if (!condition(ctx.state.user)) {
      ctx.response.status = 403;
      ctx.response.body = {
        error: "Forbidden",
        message: errorMessage,
        code: "ACCESS_DENIED",
      };
      return;
    }
    
    await next();
  };
}
