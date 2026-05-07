/**
 * CORS Middleware
 * 
 * Handles Cross-Origin Resource Sharing for the API.
 * Supports both development and production environments.
 * 
 * Requirements: 1.1, 1.2 - OAuth authentication flow requires proper CORS
 */

import type { Middleware } from "../deps.ts";

interface CorsOptions {
  origin?: string | string[] | ((origin: string) => boolean);
  methods?: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  credentials?: boolean;
  maxAge?: number;
}

const defaultOptions: CorsOptions = {
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept", "X-Requested-With"],
  exposedHeaders: [],
  credentials: true,
  maxAge: 86400, // 24 hours
};

/**
 * Check if origin is allowed
 */
function isOriginAllowed(
  requestOrigin: string,
  allowedOrigin: CorsOptions["origin"]
): boolean {
  if (allowedOrigin === "*") {
    return true;
  }
  
  if (typeof allowedOrigin === "string") {
    return requestOrigin === allowedOrigin;
  }
  
  if (Array.isArray(allowedOrigin)) {
    return allowedOrigin.includes(requestOrigin);
  }
  
  if (typeof allowedOrigin === "function") {
    return allowedOrigin(requestOrigin);
  }
  
  return false;
}

/**
 * Create CORS middleware with custom options
 * 
 * @param options - CORS configuration options
 * @returns Middleware function
 */
export function cors(options: CorsOptions = {}): Middleware {
  const config = { ...defaultOptions, ...options };
  
  return async (ctx, next) => {
    const requestOrigin = ctx.request.headers.get("Origin") || "";
    
    // Check if origin is allowed
    const originAllowed = isOriginAllowed(requestOrigin, config.origin);
    
    if (originAllowed) {
      // Set the specific origin if credentials are enabled, otherwise use *
      const originHeader = config.credentials ? requestOrigin : (config.origin === "*" ? "*" : requestOrigin);
      ctx.response.headers.set("Access-Control-Allow-Origin", originHeader);
    }
    
    // Set other CORS headers
    if (config.credentials) {
      ctx.response.headers.set("Access-Control-Allow-Credentials", "true");
    }
    
    if (config.exposedHeaders && config.exposedHeaders.length > 0) {
      ctx.response.headers.set(
        "Access-Control-Expose-Headers",
        config.exposedHeaders.join(", ")
      );
    }
    
    // Handle preflight requests
    if (ctx.request.method === "OPTIONS") {
      if (config.methods) {
        ctx.response.headers.set(
          "Access-Control-Allow-Methods",
          config.methods.join(", ")
        );
      }
      
      if (config.allowedHeaders) {
        ctx.response.headers.set(
          "Access-Control-Allow-Headers",
          config.allowedHeaders.join(", ")
        );
      }
      
      if (config.maxAge) {
        ctx.response.headers.set(
          "Access-Control-Max-Age",
          String(config.maxAge)
        );
      }
      
      ctx.response.status = 204;
      return;
    }
    
    await next();
  };
}

/**
 * Default CORS middleware with sensible defaults
 */
export const corsMiddleware: Middleware = cors();

/**
 * Create CORS middleware for development (allows localhost origins)
 */
export function devCors(): Middleware {
  return cors({
    origin: (origin) => {
      // Allow localhost origins for development
      return origin.includes("localhost") || origin.includes("127.0.0.1");
    },
    credentials: true,
  });
}

/**
 * Create CORS middleware for production with specific origins
 */
export function prodCors(allowedOrigins: string[]): Middleware {
  return cors({
    origin: allowedOrigins,
    credentials: true,
  });
}

/**
 * Get environment-aware CORS middleware
 * Uses CORS_ORIGINS env var for production, allows localhost for development
 */
export function getEnvCors(): Middleware {
  const corsOrigins = Deno.env.get("CORS_ORIGINS");
  const isDev = Deno.env.get("DENO_ENV") !== "production";
  
  if (isDev) {
    // Development: allow localhost origins
    return cors({
      origin: (origin) => {
        return origin.includes("localhost") || 
               origin.includes("127.0.0.1") ||
               origin === "";
      },
      credentials: true,
    });
  }
  
  if (corsOrigins) {
    // Production with specific origins
    const origins = corsOrigins.split(",").map(o => o.trim());
    return prodCors(origins);
  }
  
  // Fallback: allow all origins (not recommended for production)
  console.warn("⚠️ CORS_ORIGINS not set, allowing all origins");
  return cors({
    origin: "*",
    credentials: false,
  });
}
