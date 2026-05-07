/**
 * GridTransform Module
 * 
 * Handles grid transformations (rotation, flip) for ARC-AGI puzzles.
 * Used to further randomize puzzles and prevent memorization.
 */

/**
 * Transformation types
 * - rotate: 0, 90, 180, 270 degrees clockwise
 * - flipH: horizontal flip (mirror left-right)
 * - flipV: vertical flip (mirror top-bottom)
 */
export interface GridTransformation {
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
}

/**
 * Generate a random transformation
 */
export function generateRandomTransformation(): GridTransformation {
  const rotations: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];
  return {
    rotation: rotations[Math.floor(Math.random() * 4)],
    flipH: Math.random() < 0.5,
    flipV: Math.random() < 0.5,
  };
}

/**
 * Rotate a grid 90 degrees clockwise
 */
function rotate90(grid: number[][]): number[][] {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const result: number[][] = [];
  
  for (let c = 0; c < cols; c++) {
    const newRow: number[] = [];
    for (let r = rows - 1; r >= 0; r--) {
      newRow.push(grid[r][c]);
    }
    result.push(newRow);
  }
  
  return result;
}

/**
 * Rotate a grid by specified degrees clockwise
 */
function rotateGrid(grid: number[][], degrees: 0 | 90 | 180 | 270): number[][] {
  let result = grid;
  const times = degrees / 90;
  
  for (let i = 0; i < times; i++) {
    result = rotate90(result);
  }
  
  return result;
}

/**
 * Flip a grid horizontally (mirror left-right)
 */
function flipHorizontal(grid: number[][]): number[][] {
  return grid.map(row => [...row].reverse());
}

/**
 * Flip a grid vertically (mirror top-bottom)
 */
function flipVertical(grid: number[][]): number[][] {
  return [...grid].reverse();
}

/**
 * Apply transformation to a grid
 * Order: rotation first, then flipH, then flipV
 */
export function applyTransformation(
  grid: number[][],
  transform: GridTransformation
): number[][] {
  let result = grid;
  
  // Apply rotation
  if (transform.rotation !== 0) {
    result = rotateGrid(result, transform.rotation);
  }
  
  // Apply horizontal flip
  if (transform.flipH) {
    result = flipHorizontal(result);
  }
  
  // Apply vertical flip
  if (transform.flipV) {
    result = flipVertical(result);
  }
  
  return result;
}

/**
 * Get the inverse transformation
 * To reverse: undo flipV, undo flipH, undo rotation (rotate opposite direction)
 */
export function getInverseTransformation(transform: GridTransformation): GridTransformation {
  // Inverse rotation: 90 -> 270, 180 -> 180, 270 -> 90, 0 -> 0
  const inverseRotation: Record<number, 0 | 90 | 180 | 270> = {
    0: 0,
    90: 270,
    180: 180,
    270: 90,
  };
  
  return {
    rotation: inverseRotation[transform.rotation],
    flipH: transform.flipH,
    flipV: transform.flipV,
  };
}

/**
 * Apply inverse transformation to a grid
 * Order is reversed: undo flipV, undo flipH, undo rotation
 */
export function applyInverseTransformation(
  grid: number[][],
  transform: GridTransformation
): number[][] {
  let result = grid;
  
  // Undo vertical flip first
  if (transform.flipV) {
    result = flipVertical(result);
  }
  
  // Undo horizontal flip
  if (transform.flipH) {
    result = flipHorizontal(result);
  }
  
  // Undo rotation (rotate in opposite direction)
  if (transform.rotation !== 0) {
    const inverse = getInverseTransformation(transform);
    result = rotateGrid(result, inverse.rotation);
  }
  
  return result;
}
