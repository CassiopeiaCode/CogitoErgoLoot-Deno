/**
 * ColorMapper Module
 * 
 * Handles color permutation for ARC-AGI puzzles.
 * Ensures each game session has unique color mappings to prevent memorization.
 * 
 * Requirements: 2.2, 2.3, 2.4, 8.4
 */

/**
 * Generates a random permutation of integers 0-9.
 * Uses Fisher-Yates shuffle algorithm for uniform distribution.
 * 
 * @returns A bijective permutation array where permutation[i] is the new value for color i
 */
export function generatePermutation(): number[] {
  const permutation = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  
  // Fisher-Yates shuffle
  for (let i = permutation.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [permutation[i], permutation[j]] = [permutation[j], permutation[i]];
  }
  
  return permutation;
}

/**
 * Applies a color permutation to a grid.
 * Each cell value is replaced with permutation[original_value].
 * 
 * @param grid - The original grid (2D array of integers 0-9)
 * @param permutation - The permutation array to apply
 * @returns A new grid with permuted colors
 */
export function applyPermutation(grid: number[][], permutation: number[]): number[][] {
  return grid.map(row => 
    row.map(cell => permutation[cell])
  );
}

/**
 * Computes the inverse of a permutation.
 * If permutation[i] = j, then inverse[j] = i.
 * 
 * @param permutation - The original permutation array
 * @returns The inverse permutation array
 */
export function getInversePermutation(permutation: number[]): number[] {
  const inverse = new Array(permutation.length);
  
  for (let i = 0; i < permutation.length; i++) {
    inverse[permutation[i]] = i;
  }
  
  return inverse;
}

/**
 * Applies the inverse permutation to a grid.
 * This reverses the effect of applyPermutation.
 * 
 * @param grid - The permuted grid
 * @param permutation - The original permutation that was applied
 * @returns The original grid with colors restored
 */
export function applyInversePermutation(grid: number[][], permutation: number[]): number[][] {
  const inverse = getInversePermutation(permutation);
  return applyPermutation(grid, inverse);
}
