/**
 * Redemption Service
 * 
 * Manages redemption code generation and persistence.
 * Generates unique codes when users successfully solve puzzles.
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.5
 */

import {
  createRedemptionCode,
  redemptionCodeExists,
  getRedemptionCode,
  markRedemptionCodeUsed,
  getRedemptionCodesByUser,
  type RedemptionCode,
} from "../db/queries.ts";

// Code generation constants
const CODE_LENGTH = 16;
const CODE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes confusing chars: 0, O, I, 1

/**
 * Generate a random string of specified length using the charset
 * 
 * @param length - Length of the code to generate
 * @returns Random string
 */
function generateRandomString(length: number): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  
  let result = "";
  for (let i = 0; i < length; i++) {
    result += CODE_CHARSET[array[i] % CODE_CHARSET.length];
  }
  return result;
}

/**
 * Generate a unique redemption code and persist it to the database
 * 
 * @param userId - The user who earned the code
 * @param puzzleId - The puzzle that was solved
 * @returns The generated redemption code string
 * 
 * Requirements: 
 * - 6.1: Create unique code when puzzle is solved
 * - 6.2: Connect to remote database
 * - 6.3: Execute SQL to insert code with user_id and timestamp
 * - 6.5: Code must be unique and not reusable
 */
export function generateCode(userId: string, puzzleId: string): string {
  // Generate a unique code with retry logic
  const maxRetries = 10;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const code = generateRandomString(CODE_LENGTH);
    
    // Check if code already exists
    const exists = redemptionCodeExists(code);
    
    if (!exists) {
      // Persist to database
      createRedemptionCode(code, userId, puzzleId);
      return code;
    }
    
    // Code collision - retry with new code
    console.warn(`Redemption code collision on attempt ${attempt + 1}, retrying...`);
  }
  
  throw new Error("Failed to generate unique redemption code after maximum retries");
}

/**
 * Validate if a redemption code exists and is unused
 * 
 * @param code - The redemption code to validate
 * @returns true if code exists and is unused, false otherwise
 */
export function validateCode(code: string): boolean {
  const redemptionCode = getRedemptionCode(code);
  
  if (!redemptionCode) {
    return false;
  }
  
  return !redemptionCode.is_used;
}

/**
 * Mark a redemption code as used
 * 
 * @param code - The redemption code to mark as used
 * @returns true if successfully marked, false if code not found or already used
 */
export function markAsUsed(code: string): boolean {
  return markRedemptionCodeUsed(code);
}

/**
 * Get redemption code details
 * 
 * @param code - The redemption code
 * @returns RedemptionCode object or null if not found
 */
export function getCodeDetails(code: string): RedemptionCode | null {
  return getRedemptionCode(code);
}

/**
 * Get all redemption codes for a user
 * 
 * @param userId - The user's ID
 * @returns Array of RedemptionCode objects
 */
export function getUserCodes(userId: string): RedemptionCode[] {
  return getRedemptionCodesByUser(userId);
}

/**
 * Format a redemption code for display (add dashes for readability)
 * Example: "ABCD1234EFGH5678" -> "ABCD-1234-EFGH-5678"
 * 
 * @param code - The raw redemption code
 * @returns Formatted code with dashes
 */
export function formatCodeForDisplay(code: string): string {
  if (code.length !== CODE_LENGTH) {
    return code;
  }
  
  // Split into groups of 4
  const groups: string[] = [];
  for (let i = 0; i < code.length; i += 4) {
    groups.push(code.slice(i, i + 4));
  }
  
  return groups.join("-");
}

/**
 * Parse a formatted code back to raw format
 * Example: "ABCD-1234-EFGH-5678" -> "ABCD1234EFGH5678"
 * 
 * @param formattedCode - The formatted code with dashes
 * @returns Raw code without dashes
 */
export function parseFormattedCode(formattedCode: string): string {
  return formattedCode.replace(/-/g, "").toUpperCase();
}
