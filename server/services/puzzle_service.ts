/**
 * PuzzleService Module
 * 
 * Handles puzzle loading, transformation, and answer validation for ARC-AGI puzzles.
 * 
 * Requirements: 2.1, 2.3, 2.5, 4.4, 8.1, 8.2, 8.3, 8.5
 */

import { 
  generatePermutation, 
  applyPermutation, 
  applyInversePermutation 
} from "./color_mapper.ts";
import {
  generateRandomTransformation,
  applyTransformation,
  applyInverseTransformation,
  type GridTransformation,
} from "./grid_transform.ts";
import { validateAnswer, ValidationResult } from "./answer_validator.ts";

export type { ValidationResult } from "./answer_validator.ts";

/**
 * Raw puzzle format from ARC-AGI JSON files
 */
export interface Puzzle {
  id: string;
  train: Array<{
    input: number[][];
    output: number[][];
  }>;
  test: Array<{
    input: number[][];
    output: number[][];
  }>;
}

/**
 * Transformed puzzle with color permutation applied.
 * The test output is NOT exposed to the frontend.
 */
export interface TransformedPuzzle {
  id: string;
  colorPermutation: number[];
  train: Array<{
    input: number[][];
    output: number[][];
  }>;
  testInput: number[][];
  // Hints to help user solve the puzzle
  hints: {
    backgroundColor: number;  // What color 0 maps to after permutation
    answerSize: { width: number; height: number };  // Expected answer dimensions
  };
}

/**
 * Internal puzzle state including the hidden test output
 */
interface PuzzleState {
  puzzle: Puzzle;
  colorPermutation: number[];
  gridTransform: GridTransformation;
}

// In-memory cache of loaded puzzles
const puzzleCache: Map<string, Puzzle> = new Map();

// Active puzzle sessions (puzzleId -> state)
const activeSessions: Map<string, PuzzleState> = new Map();

/**
 * Loads all puzzle files from the ARC-AGI data directory.
 * Caches puzzles in memory for faster access.
 * 
 * @param dataDir - Path to the ARC-AGI data directory
 * @returns Array of puzzle IDs
 */
export async function loadPuzzles(dataDir: string): Promise<string[]> {
  const puzzleIds: string[] = [];
  
  for await (const entry of Deno.readDir(dataDir)) {
    if (entry.isFile && entry.name.endsWith(".json")) {
      const puzzleId = entry.name.replace(".json", "");
      puzzleIds.push(puzzleId);
    }
  }
  
  return puzzleIds;
}

/**
 * Loads a specific puzzle from file or cache.
 * 
 * @param dataDir - Path to the ARC-AGI data directory
 * @param puzzleId - The puzzle ID (filename without .json)
 * @returns The loaded puzzle
 */
export async function loadPuzzle(dataDir: string, puzzleId: string): Promise<Puzzle> {
  // Check cache first
  if (puzzleCache.has(puzzleId)) {
    return puzzleCache.get(puzzleId)!;
  }
  
  // Load from file
  const filePath = `${dataDir}/${puzzleId}.json`;
  const content = await Deno.readTextFile(filePath);
  const data = JSON.parse(content);
  
  const puzzle: Puzzle = {
    id: puzzleId,
    train: data.train,
    test: data.test,
  };
  
  // Cache the puzzle
  puzzleCache.set(puzzleId, puzzle);
  
  return puzzle;
}

/**
 * Selects a random puzzle from the available puzzles.
 * 
 * @param dataDir - Path to the ARC-AGI data directory
 * @param excludeIds - Optional array of puzzle IDs to exclude
 * @returns A randomly selected puzzle
 */
export async function selectRandomPuzzle(
  dataDir: string,
  excludeIds: string[] = []
): Promise<Puzzle> {
  const allPuzzleIds = await loadPuzzles(dataDir);
  
  if (allPuzzleIds.length === 0) {
    throw new Error("No puzzles available in the data directory");
  }
  
  // Filter out excluded puzzle IDs
  const excludeSet = new Set(excludeIds);
  const availablePuzzleIds = allPuzzleIds.filter(id => !excludeSet.has(id));
  
  if (availablePuzzleIds.length === 0) {
    throw new Error("NO_AVAILABLE_PUZZLES");
  }
  
  const randomIndex = Math.floor(Math.random() * availablePuzzleIds.length);
  const selectedId = availablePuzzleIds[randomIndex];
  
  return await loadPuzzle(dataDir, selectedId);
}

/**
 * Transforms a puzzle by applying a random color permutation and grid transformation.
 * Stores the session state for later answer validation.
 * 
 * @param puzzle - The original puzzle
 * @returns The transformed puzzle (without test output)
 */
export function transformPuzzle(puzzle: Puzzle): TransformedPuzzle {
  const colorPermutation = generatePermutation();
  const gridTransform = generateRandomTransformation();
  
  // Store session state for validation
  activeSessions.set(puzzle.id, {
    puzzle,
    colorPermutation,
    gridTransform,
  });
  
  // Transform training pairs: apply color permutation then grid transform
  const transformedTrain = puzzle.train.map(pair => ({
    input: applyTransformation(applyPermutation(pair.input, colorPermutation), gridTransform),
    output: applyTransformation(applyPermutation(pair.output, colorPermutation), gridTransform),
  }));
  
  // Transform test input (output is hidden)
  const transformedTestInput = applyTransformation(
    applyPermutation(puzzle.test[0].input, colorPermutation),
    gridTransform
  );
  
  // Calculate hints for the user (after transformation)
  // Need to apply grid transform to get the actual dimensions user will see
  const transformedOutput = applyTransformation(puzzle.test[0].output, gridTransform);
  const answerHeight = transformedOutput.length;
  const answerWidth = answerHeight > 0 ? transformedOutput[0].length : 0;
  const backgroundColor = colorPermutation[0]; // What 0 maps to
  
  return {
    id: puzzle.id,
    colorPermutation,
    train: transformedTrain,
    testInput: transformedTestInput,
    hints: {
      backgroundColor,
      answerSize: { width: answerWidth, height: answerHeight },
    },
  };
}

/**
 * Loads a random puzzle and transforms it with color permutation.
 * 
 * @param dataDir - Path to the ARC-AGI data directory
 * @param excludeIds - Optional array of puzzle IDs to exclude
 * @returns A transformed puzzle ready for the game
 */
export async function loadRandomPuzzle(
  dataDir: string,
  excludeIds: string[] = []
): Promise<TransformedPuzzle> {
  const puzzle = await selectRandomPuzzle(dataDir, excludeIds);
  return transformPuzzle(puzzle);
}

/**
 * Gets the original (untransformed) answer for a puzzle.
 * Used to reveal the answer after the user fails.
 * 
 * @param puzzleId - The puzzle ID
 * @returns The original test output grid, or null if not found
 */
export function getOriginalAnswer(puzzleId: string): number[][] | null {
  const session = activeSessions.get(puzzleId);
  if (!session) {
    return null;
  }
  return session.puzzle.test[0].output;
}

/**
 * Gets the transformed answer for display after failure.
 * 
 * @param puzzleId - The puzzle ID
 * @returns The transformed test output grid, or null if not found
 */
export function getTransformedAnswer(puzzleId: string): number[][] | null {
  const session = activeSessions.get(puzzleId);
  if (!session) {
    return null;
  }
  const { puzzle, colorPermutation, gridTransform } = session;
  // Apply color permutation then grid transform
  return applyTransformation(
    applyPermutation(puzzle.test[0].output, colorPermutation),
    gridTransform
  );
}

/**
 * Clears a puzzle session from memory.
 * 
 * @param puzzleId - The puzzle ID to clear
 */
export function clearSession(puzzleId: string): void {
  activeSessions.delete(puzzleId);
}

/**
 * Clears all cached puzzles and sessions.
 * Useful for testing.
 */
export function clearAllCaches(): void {
  puzzleCache.clear();
  activeSessions.clear();
}


/**
 * Validates a user's answer for a puzzle.
 * 
 * @param puzzleId - The puzzle ID
 * @param userAnswer - The user's submitted answer grid (with permuted colors and transformed)
 * @returns ValidationResult or null if session not found
 */
export function validatePuzzleAnswer(
  puzzleId: string,
  userAnswer: number[][]
): ValidationResult | null {
  const session = activeSessions.get(puzzleId);
  
  if (!session) {
    return null;
  }
  
  const { puzzle, colorPermutation, gridTransform } = session;
  const expectedOutput = puzzle.test[0].output;
  
  return validateAnswer(userAnswer, expectedOutput, colorPermutation, gridTransform);
}

/**
 * Gets session info for a puzzle (for external validation).
 * 
 * @param puzzleId - The puzzle ID
 * @returns Session info or null if not found
 */
export function getSessionInfo(puzzleId: string): { 
  expectedOutput: number[][]; 
  colorPermutation: number[] 
} | null {
  const session = activeSessions.get(puzzleId);
  
  if (!session) {
    return null;
  }
  
  return {
    expectedOutput: session.puzzle.test[0].output,
    colorPermutation: session.colorPermutation,
  };
}
