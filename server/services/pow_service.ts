/**
 * PoW (Proof of Work) Service
 * 
 * Implements a simple PoW mechanism to prevent automated abuse.
 * - Server generates challenges with a target difficulty
 * - Client must find a nonce that produces a hash with required leading zeros
 * - Server tracks ongoing and successful PoW per user
 */

// PoW challenge structure
interface PowChallenge {
  challenge: string;      // Random challenge string
  difficulty: number;     // Number of leading zeros required
  createdAt: number;      // Timestamp when challenge was created
  expiresAt: number;      // Timestamp when challenge expires
}

// Successful PoW record
interface PowSuccess {
  challenge: string;
  nonce: string;
  solvedAt: number;
  expiresAt: number;      // Valid for 15 minutes
}

// Configuration
const CHALLENGE_EXPIRY_MS = 5 * 60 * 1000;      // Challenge valid for 5 minutes
const SUCCESS_VALIDITY_MS = 15 * 60 * 1000;     // Success valid for 15 minutes
const DEFAULT_DIFFICULTY = 4;                    // 4 leading zeros (adjustable)

// In-memory storage (per user)
const ongoingChallenges = new Map<string, PowChallenge>();
const successfulPows = new Map<string, PowSuccess>();

/**
 * Generate a random challenge string
 */
function generateChallenge(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Create a new PoW challenge for a user
 */
export function createChallenge(userId: string): {
  challenge: string;
  difficulty: number;
  expiresAt: number;
} {
  const now = Date.now();
  const challenge = generateChallenge();
  
  const powChallenge: PowChallenge = {
    challenge,
    difficulty: DEFAULT_DIFFICULTY,
    createdAt: now,
    expiresAt: now + CHALLENGE_EXPIRY_MS,
  };
  
  // Store challenge for this user (replaces any existing)
  ongoingChallenges.set(userId, powChallenge);
  
  return {
    challenge: powChallenge.challenge,
    difficulty: powChallenge.difficulty,
    expiresAt: powChallenge.expiresAt,
  };
}

/**
 * Get current challenge for a user (if any)
 */
export function getCurrentChallenge(userId: string): PowChallenge | null {
  const challenge = ongoingChallenges.get(userId);
  
  if (!challenge) {
    return null;
  }
  
  // Check if expired
  if (Date.now() > challenge.expiresAt) {
    ongoingChallenges.delete(userId);
    return null;
  }
  
  return challenge;
}

/**
 * Verify a PoW solution
 * The hash of (challenge + nonce) must have the required number of leading zeros
 */
export async function verifySolution(
  userId: string,
  challenge: string,
  nonce: string
): Promise<{ valid: boolean; error?: string }> {
  const storedChallenge = ongoingChallenges.get(userId);
  
  // Check if challenge exists
  if (!storedChallenge) {
    return { valid: false, error: "没有进行中的挑战" };
  }
  
  // Check if challenge matches
  if (storedChallenge.challenge !== challenge) {
    return { valid: false, error: "挑战不匹配" };
  }
  
  // Check if challenge expired
  if (Date.now() > storedChallenge.expiresAt) {
    ongoingChallenges.delete(userId);
    return { valid: false, error: "挑战已过期" };
  }
  
  // Verify the hash
  const data = challenge + nonce;
  const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  
  // Check leading zeros
  const requiredPrefix = "0".repeat(storedChallenge.difficulty);
  if (!hashHex.startsWith(requiredPrefix)) {
    return { valid: false, error: "无效的解答" };
  }
  
  // Solution is valid! Record success
  const now = Date.now();
  const success: PowSuccess = {
    challenge,
    nonce,
    solvedAt: now,
    expiresAt: now + SUCCESS_VALIDITY_MS,
  };
  
  successfulPows.set(userId, success);
  ongoingChallenges.delete(userId);
  
  return { valid: true };
}

/**
 * Check if user has a valid (non-expired) successful PoW
 */
export function hasValidPow(userId: string): boolean {
  const success = successfulPows.get(userId);
  
  if (!success) {
    return false;
  }
  
  // Check if expired
  if (Date.now() > success.expiresAt) {
    successfulPows.delete(userId);
    return false;
  }
  
  return true;
}

/**
 * Get PoW status for a user
 */
export function getPowStatus(userId: string): {
  hasValidPow: boolean;
  powExpiresAt?: number;
  hasOngoingChallenge: boolean;
  challengeExpiresAt?: number;
} {
  const success = successfulPows.get(userId);
  const challenge = ongoingChallenges.get(userId);
  const now = Date.now();
  
  let validPow = false;
  let powExpiresAt: number | undefined;
  
  if (success && now < success.expiresAt) {
    validPow = true;
    powExpiresAt = success.expiresAt;
  } else if (success) {
    successfulPows.delete(userId);
  }
  
  let hasChallenge = false;
  let challengeExpiresAt: number | undefined;
  
  if (challenge && now < challenge.expiresAt) {
    hasChallenge = true;
    challengeExpiresAt = challenge.expiresAt;
  } else if (challenge) {
    ongoingChallenges.delete(userId);
  }
  
  return {
    hasValidPow: validPow,
    powExpiresAt,
    hasOngoingChallenge: hasChallenge,
    challengeExpiresAt,
  };
}

/**
 * Require valid PoW - throws error if not valid
 * Use this in routes that need PoW protection
 */
export function requireValidPow(userId: string): void {
  if (!hasValidPow(userId)) {
    throw new PowError("需要完成人机验证", "POW_REQUIRED");
  }
}

/**
 * Custom error class for PoW errors
 */
export class PowError extends Error {
  code: string;
  
  constructor(message: string, code: string) {
    super(message);
    this.name = "PowError";
    this.code = code;
  }
}

/**
 * Cleanup expired entries (call periodically)
 */
export function cleanupExpired(): void {
  const now = Date.now();
  
  for (const [userId, challenge] of ongoingChallenges.entries()) {
    if (now > challenge.expiresAt) {
      ongoingChallenges.delete(userId);
    }
  }
  
  for (const [userId, success] of successfulPows.entries()) {
    if (now > success.expiresAt) {
      successfulPows.delete(userId);
    }
  }
}

/**
 * Get statistics (for monitoring)
 */
export function getStats(): {
  ongoingChallenges: number;
  successfulPows: number;
} {
  cleanupExpired();
  return {
    ongoingChallenges: ongoingChallenges.size,
    successfulPows: successfulPows.size,
  };
}
