/**
 * Authentication Routes
 * 
 * Handles OAuth authentication with linux.do.
 */

import { Router, Context } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { setSessionCookie, clearSessionCookie } from "../middleware/auth.ts";
import {
  getAuthorizationUrl,
  handleCallback,
  invalidateSession,
  isOAuthConfigured,
  AuthError,
} from "../services/auth_service.ts";

const router = new Router<AuthState>();

/**
 * GET /api/auth/login
 * Redirects to linux.do OAuth authorization page
 */
router.get("/login", async (ctx: Context<AuthState>) => {
  if (!isOAuthConfigured()) {
    ctx.response.status = 503;
    ctx.response.body = {
      error: "OAuth 未配置",
      message: "OAuth 凭证未设置，请配置 OAUTH_CLIENT_ID 和 OAUTH_CLIENT_SECRET。",
    };
    return;
  }
  
  const { url, state } = getAuthorizationUrl();
  
  // 在反向代理后面时，使用 TRUST_PROXY 环境变量
  const isProduction = Deno.env.get("DENO_ENV") === "production";
  const trustProxy = Deno.env.get("TRUST_PROXY") === "true";
  const useSecureCookie = isProduction && !trustProxy;
  
  // Store state in cookie for validation
  await ctx.cookies.set("oauth_state", state, {
    httpOnly: true,
    secure: useSecureCookie,
    sameSite: "lax",
    maxAge: 600, // 10 minutes
    path: "/",
  });
  
  ctx.response.redirect(url);
});

/**
 * GET /api/auth/callback
 * Handles OAuth callback from linux.do
 */
router.get("/callback", async (ctx: Context<AuthState>) => {
  const url = ctx.request.url;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");
  
  // Handle OAuth errors
  if (error) {
    console.error("OAuth error:", error, errorDescription);
    ctx.response.status = 400;
    ctx.response.body = {
      error: "OAuth 认证失败",
      message: errorDescription || error,
      code: "OAUTH_ERROR",
    };
    return;
  }
  
  // Validate required parameters
  if (!code || !state) {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "无效的回调",
      message: "缺少 code 或 state 参数",
      code: "INVALID_CALLBACK",
    };
    return;
  }
  
  // Validate state matches cookie
  const storedState = await ctx.cookies.get("oauth_state");
  if (storedState !== state) {
    ctx.response.status = 400;
    ctx.response.body = {
      error: "状态无效",
      message: "状态参数不匹配，请重新登录。",
      code: "STATE_MISMATCH",
    };
    return;
  }
  
  // Clear state cookie
  await ctx.cookies.delete("oauth_state", { path: "/" });
  
  try {
    // Exchange code for tokens and get user info
    const { sessionToken, user } = await handleCallback(code, state);
    
    // Set session cookie
    await setSessionCookie(ctx, sessionToken);
    
    // Redirect to frontend or return success
    const frontendUrl = Deno.env.get("FRONTEND_URL") || "http://localhost:5173";
    ctx.response.redirect(`${frontendUrl}?login=success`);
  } catch (err) {
    console.error("OAuth callback error:", err);
    
    const authError = err instanceof AuthError ? err : null;
    
    ctx.response.status = 401;
    ctx.response.body = {
      error: "认证失败",
      message: authError?.message || "完成认证时出错",
      code: authError?.code || "AUTH_FAILED",
    };
  }
});

/**
 * GET /api/auth/me
 * Returns current authenticated user information
 */
router.get("/me", (ctx: Context<AuthState>) => {
  if (!ctx.state.user) {
    ctx.response.status = 401;
    ctx.response.body = {
      error: "未登录",
      message: "请先登录",
      code: "NOT_AUTHENTICATED",
    };
    return;
  }
  
  ctx.response.body = {
    user: {
      id: ctx.state.user.id,
      username: ctx.state.user.username,
      createdAt: ctx.state.user.created_at,
      lastLoginAt: ctx.state.user.last_login_at,
    },
  };
});

/**
 * POST /api/auth/logout
 * Logs out the current user
 */
router.post("/logout", async (ctx: Context<AuthState>) => {
  if (ctx.state.sessionToken) {
    invalidateSession(ctx.state.sessionToken);
  }
  
  await clearSessionCookie(ctx);
  
  ctx.response.body = {
    success: true,
    message: "已退出登录",
  };
});

export default router;
