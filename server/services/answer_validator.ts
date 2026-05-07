/**
 * AnswerValidator Module
 * 
 * Handles answer validation for ARC-AGI puzzles.
 * Compares user submissions against expected outputs after applying inverse transformations.
 * 
 * Requirements: 4.4, 8.1, 8.2, 8.3, 8.5
 */

import { applyInversePermutation } from "./color_mapper.ts";
import { applyInverseTransformation, type GridTransformation } from "./grid_transform.ts";

/**
 * Result of answer validation
 */
export interface ValidationResult {
  isCorrect: boolean;
  reason?: 'dimension_mismatch' | 'cell_mismatch' | 'correct';
  details?: {
    expectedWidth?: number;
    expectedHeight?: number;
    actualWidth?: number;
    actualHeight?: number;
    mismatchCount?: number;
  };
}

/**
 * Compares grid dimensions.
 * 
 * @param expected - The expected grid
 * @param actual - The actual grid
 * @returns True if dimensions match, false otherwise
 */
export function compareDimensions(expected: number[][], actual: number[][]): boolean {
  // Check height (number of rows)
  if (expected.length !== actual.length) {
    return false;
  }
  
  // Check width (number of columns in each row)
  for (let i = 0; i < expected.length; i++) {
    if (expected[i].length !== actual[i].length) {
      return false;
    }
  }
  
  return true;
}

/**
 * Compares two grids cell by cell.
 * Assumes dimensions have already been verified to match.
 * 
 * @param expected - The expected grid
 * @param actual - The actual grid
 * @returns True if all cells match, false otherwise
 */
export function compareCells(expected: number[][], actual: number[][]): boolean {
  for (let row = 0; row < expected.length; row++) {
    for (let col = 0; col < expected[row].length; col++) {
      if (expected[row][col] !== actual[row][col]) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Counts the number of mismatched cells between two grids.
 * Assumes dimensions have already been verified to match.
 * 
 * @param expected - The expected grid
 * @param actual - The actual grid
 * @returns The number of cells that differ
 */
export function countMismatches(expected: number[][], actual: number[][]): number {
  let count = 0;
  for (let row = 0; row < expected.length; row++) {
    for (let col = 0; col < expected[row].length; col++) {
      if (expected[row][col] !== actual[row][col]) {
        count++;
      }
    }
  }
  return count;
}

/**
 * Gets grid dimensions.
 * 
 * @param grid - The grid to measure
 * @returns Object with width and height
 */
export function getGridDimensions(grid: number[][]): { width: number; height: number } {
  const height = grid.length;
  const width = height > 0 ? grid[0].length : 0;
  return { width, height };
}

/**
 * Validates a user's answer against the expected output.
 * 
 * The validation process:
 * 1. Apply inverse grid transformation to user's answer
 * 2. Apply inverse color permutation to get original colors
 * 3. Compare dimensions - reject if they don't match
 * 4. Compare each cell with the expected output
 * 
 * @param userAnswer - The user's submitted answer grid (with permuted colors and transformed)
 * @param expectedOutput - The original expected output grid (unpermuted, untransformed)
 * @param colorPermutation - The color permutation that was applied to the puzzle
 * @param gridTransform - The grid transformation that was applied (optional for backward compatibility)
 * @returns ValidationResult indicating if the answer is correct
 */
export function validateAnswer(
  userAnswer: number[][],
  expectedOutput: number[][],
  colorPermutation: number[],
  gridTransform?: GridTransformation
): ValidationResult {
  // Step 1: Apply inverse grid transformation if provided
  let untransformedAnswer = userAnswer;
  if (gridTransform) {
    untransformedAnswer = applyInverseTransformation(userAnswer, gridTransform);
  }
  
  // Step 2: Apply inverse color permutation
  const unpermutedAnswer = applyInversePermutation(untransformedAnswer, colorPermutation);
  
  // Step 3: Compare dimensions
  if (!compareDimensions(expectedOutput, unpermutedAnswer)) {
    const expected = getGridDimensions(expectedOutput);
    const actual = getGridDimensions(unpermutedAnswer);
    
    return {
      isCorrect: false,
      reason: 'dimension_mismatch',
      details: {
        expectedWidth: expected.width,
        expectedHeight: expected.height,
        actualWidth: actual.width,
        actualHeight: actual.height,
      },
    };
  }
  
  // Step 4: Compare cells
  if (compareCells(expectedOutput, unpermutedAnswer)) {
    return {
      isCorrect: true,
      reason: 'correct',
    };
  }
  
  // Answer is incorrect - count mismatches for feedback
  const mismatchCount = countMismatches(expectedOutput, unpermutedAnswer);
  
  return {
    isCorrect: false,
    reason: 'cell_mismatch',
    details: {
      mismatchCount,
    },
  };
}

/**
 * Validates an answer for a specific puzzle session.
 * This is a convenience function that retrieves the session state and validates.
 * 
 * @param puzzleId - The puzzle ID
 * @param userAnswer - The user's submitted answer grid
 * @param getSessionFn - Function to retrieve session state
 * @returns ValidationResult or null if session not found
 */
export function validatePuzzleAnswer(
  puzzleId: string,
  userAnswer: number[][],
  getSessionFn: (id: string) => { expectedOutput: number[][]; colorPermutation: number[] } | null
): ValidationResult | null {
  const session = getSessionFn(puzzleId);
  
  if (!session) {
    return null;
  }
  
  return validateAnswer(userAnswer, session.expectedOutput, session.colorPermutation);
}
