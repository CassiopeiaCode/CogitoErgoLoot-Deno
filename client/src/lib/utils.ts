import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * ARC color mapping - maps color index (0-9) to CSS variable
 */
export const arcColors: Record<number, string> = {
  0: 'var(--arc-0)',
  1: 'var(--arc-1)',
  2: 'var(--arc-2)',
  3: 'var(--arc-3)',
  4: 'var(--arc-4)',
  5: 'var(--arc-5)',
  6: 'var(--arc-6)',
  7: 'var(--arc-7)',
  8: 'var(--arc-8)',
  9: 'var(--arc-9)',
}

/**
 * Get CSS class for ARC cell color
 */
export function getArcCellClass(colorIndex: number): string {
  return `arc-cell-${colorIndex}`
}
