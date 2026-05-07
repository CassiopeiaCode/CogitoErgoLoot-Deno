/**
 * ARC Puzzle Game - Main Entry Point
 * 
 * A geek-oriented puzzle game based on the ARC-AGI dataset.
 * Uses Deno + Oak for the backend server.
 * 
 * Requirements: 1.1, 1.2 - OAuth authentication flow
 */

// Load .env file before anything else
import { load } from "https://deno.land/std@0.224.0/dotenv/mod.ts";
await load({ export: true });

import { Application, Router, Context, send } from "./deps.ts";
import {
  sessionMiddleware,
  getEnvCors,
  type AuthState,
} from "./middleware/mod.ts";
import {
  isOAuthConfigured,
  AuthError,
} from "./services/auth_service.ts";
import {
  authRouter,
  puzzleRouter,
  dailyRouter,
  redemptionRouter,
  pointsRouter,
  giftsRouter,
  adminRouter,
  powRouter,
} from "./routes/mod.ts";
import statsRouter from "./routes/stats.ts";
import { initializePool, initializeSchema } from "./db/mod.ts";

// Initialize database
try {
  initializePool();
  initializeSchema();
} catch (err) {
  console.error("Failed to initialize database:", err);
  console.warn("⚠️  Running without database - some features will be unavailable");
}

// Create Oak application
const app = new Application<AuthState>();

// Create main router
const router = new Router<AuthState>();

// Health check endpoint
router.get("/api/health", (ctx: Context<AuthState>) => {
  ctx.response.body = { 
    status: "ok", 
    timestamp: new Date().toISOString(),
    oauthConfigured: isOAuthConfigured(),
  };
});

// ============================================================================
// Mount Route Modules
// ============================================================================

// Auth routes: /api/auth/*
router.use("/api/auth", authRouter.routes(), authRouter.allowedMethods());

// Puzzle routes: /api/puzzle/*
router.use("/api/puzzle", puzzleRouter.routes(), puzzleRouter.allowedMethods());

// Daily limit routes: /api/daily/*
router.use("/api/daily", dailyRouter.routes(), dailyRouter.allowedMethods());

// Redemption routes: /api/redemption/*
router.use("/api/redemption", redemptionRouter.routes(), redemptionRouter.allowedMethods());

// Stats routes: /api/stats/*
router.use("/api/stats", statsRouter.routes(), statsRouter.allowedMethods());

// Points routes: /api/points/*
router.use("/api/points", pointsRouter.routes(), pointsRouter.allowedMethods());

// Gifts routes: /api/gifts/*
router.use("/api/gifts", giftsRouter.routes(), giftsRouter.allowedMethods());

// Admin routes: /api/admin/*
router.use("/api/admin", adminRouter.routes(), adminRouter.allowedMethods());

// PoW routes: /api/pow/*
router.use("/api/pow", powRouter.routes(), powRouter.allowedMethods());

// ============================================================================
// Middleware Setup
// ============================================================================

// Environment-aware CORS middleware
// Requirements: 1.1, 1.2 - Proper CORS for OAuth flow
app.use(getEnvCors());

// Logger middleware
app.use(async (ctx: Context<AuthState>, next: () => Promise<unknown>) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  const user = ctx.state.user?.username || "anonymous";
  console.log(`[${user}] ${ctx.request.method} ${ctx.request.url.pathname} - ${ms}ms`);
});

// Global error handling middleware
// Requirements: 1.4, 9.4 - Handle errors gracefully
app.use(async (ctx: Context<AuthState>, next: () => Promise<unknown>) => {
  try {
    await next();
  } catch (err) {
    console.error("Server error:", err);
    
    if (err instanceof AuthError) {
      ctx.response.status = 401;
      ctx.response.body = {
        error: "Authentication error",
        message: err.message,
        code: err.code,
      };
    } else if (err instanceof Error) {
      // Check for database errors
      const isDatabaseError = err.message.toLowerCase().includes("database") ||
                              err.message.toLowerCase().includes("connection") ||
                              err.message.toLowerCase().includes("postgres");
      
      if (isDatabaseError) {
        ctx.response.status = 503;
        ctx.response.body = {
          error: "Service temporarily unavailable",
          message: "Database connection error. Please try again later.",
          code: "DATABASE_ERROR",
        };
      } else {
        ctx.response.status = 500;
        ctx.response.body = {
          error: "Internal server error",
          message: Deno.env.get("DENO_ENV") === "production" 
            ? "An unexpected error occurred" 
            : err.message,
          code: "INTERNAL_ERROR",
        };
      }
    } else {
      ctx.response.status = 500;
      ctx.response.body = { 
        error: "Internal server error",
        code: "UNKNOWN_ERROR",
      };
    }
  }
});

// Session middleware - attaches user to context if authenticated
app.use(sessionMiddleware);

// Register API routes
app.use(router.routes());
app.use(router.allowedMethods());

// ============================================================================
// Static File Serving (Production)
// ============================================================================

// Serve static files from client/dist in production
const staticPath = Deno.env.get("STATIC_PATH") || "../client/dist";
const serveStatic = Deno.env.get("SERVE_STATIC") === "true";

if (serveStatic) {
  // Serve static files
  app.use(async (ctx, next) => {
    const path = ctx.request.url.pathname;
    
    // Skip API routes
    if (path.startsWith("/api")) {
      await next();
      return;
    }
    
    try {
      await send(ctx, path, {
        root: staticPath,
        index: "index.html",
      });
    } catch {
      // If file not found, serve index.html for SPA routing
      await send(ctx, "/index.html", {
        root: staticPath,
      });
    }
  });
  
  console.log(`📁 Serving static files from: ${staticPath}`);
}

// Start server
const port = parseInt(Deno.env.get("PORT") || "8000");
const hostname = Deno.env.get("HOST") || "0.0.0.0";
console.log(`🧩 Cogito Ergo Loot 服务器启动于 http://${hostname}:${port}`);
console.log(`   OAuth 已配置: ${isOAuthConfigured()}`);
console.log(`   运行环境: ${Deno.env.get("DENO_ENV") || "development"}`);
if (serveStatic) {
  console.log(`   静态文件: ${staticPath}`);
}

await app.listen({ port, hostname });
