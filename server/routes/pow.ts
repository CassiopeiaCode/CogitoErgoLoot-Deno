/**
 * PoW (Proof of Work) Routes
 * 
 * Handles PoW challenge generation and verification.
 */

import { Router, Context } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  createChallenge,
  verifySolution,
  getPowStatus,
} from "../services/pow_service.ts";

const router = new Router<AuthState>();

/**
 * GET /api/pow/status
 * Get current PoW status for the user
 */
router.get("/status", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  const status = getPowStatus(userId);
  
  ctx.response.body = {
    hasValidPow: status.hasValidPow,
    powExpiresAt: status.powExpiresAt,
    hasOngoingChallenge: status.hasOngoingChallenge,
    challengeExpiresAt: status.challengeExpiresAt,
  };
});

/**
 * POST /api/pow/challenge
 * Request a new PoW challenge
 */
router.post("/challenge", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  const challenge = createChallenge(userId);
  
  ctx.response.body = {
    challenge: challenge.challenge,
    difficulty: challenge.difficulty,
    expiresAt: challenge.expiresAt,
  };
});

/**
 * POST /api/pow/verify
 * Submit a PoW solution for verification
 */
router.post("/verify", requireAuth, async (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  let body;
  try {
    body = await ctx.request.body.json();
  } catch {
    ctx.response.status = 400;
    ctx.response.body = { error: "无效的请求体", code: "INVALID_JSON" };
    return;
  }
  
  const { challenge, nonce } = body;
  
  if (!challenge || typeof challenge !== "string") {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少挑战字符串", code: "MISSING_CHALLENGE" };
    return;
  }
  
  if (!nonce || typeof nonce !== "string") {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少 nonce", code: "MISSING_NONCE" };
    return;
  }
  
  const result = await verifySolution(userId, challenge, nonce);
  
  if (!result.valid) {
    ctx.response.status = 400;
    ctx.response.body = { 
      error: result.error, 
      code: "VERIFICATION_FAILED",
      valid: false,
    };
    return;
  }
  
  // Get updated status
  const status = getPowStatus(userId);
  
  ctx.response.body = {
    valid: true,
    message: "验证成功",
    powExpiresAt: status.powExpiresAt,
  };
});

export default router;
