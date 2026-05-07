import { cn, getArcCellClass } from '@/lib/utils'
import { useSettingsStore } from '@/stores/settingsStore'

interface GridDisplayProps {
  grid: number[][]
  label?: string
  cellSize?: number
}

/**
 * GridDisplay - A read-only grid display component for showing ARC puzzle grids.
 * Uses CSS Grid layout and applies ARC color mapping.
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */
export function GridDisplay({ grid, label, cellSize = 24 }: GridDisplayProps) {
  const colorBlindMode = useSettingsStore((state) => state.colorBlindMode)

  if (!grid || grid.length === 0) {
    return (
      <div className="flex items-center justify-center p-4 text-muted-foreground">
        Empty grid
      </div>
    )
  }

  const rows = grid.length
  const cols = grid[0]?.length || 0

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-muted-foreground">
            {rows}×{cols}
          </span>
        </div>
      )}
      <div
        className="inline-grid gap-[1px] bg-white/10 rounded-lg overflow-hidden shadow-lg"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        }}
      >
        {grid.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={cn(
                'transition-all duration-150 hover:brightness-110 flex items-center justify-center',
                getArcCellClass(cell)
              )}
              style={{
                width: cellSize,
                height: cellSize,
              }}
              title={`(${rowIndex}, ${colIndex}): ${cell}`}
            >
              {colorBlindMode && (
                <span 
                  className={cn(
                    'text-xs font-bold drop-shadow-md',
                    cell === 0 ? 'text-white/90' : 'text-gray-800'
                  )}
                  style={{ fontSize: Math.max(cellSize * 0.5, 10) }}
                >
                  {cell}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default GridDisplay
