import { useState, useCallback } from 'react'
import { cn, getArcCellClass } from '@/lib/utils'
import { useSettingsStore } from '@/stores/settingsStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Copy, RotateCcw, Maximize2, Minimize2 } from 'lucide-react'
import type { PaintMode } from '@/components/ColorPalette'

interface GridEditorProps {
  grid: number[][]
  selectedColor: number
  paintMode: PaintMode
  onCellClick: (row: number, col: number) => void
  onCellSmear: (row: number, col: number) => void
  onGridChange: (grid: number[][]) => void
  cellSize?: number
  maxSize?: number
  // For copy input and reset functionality
  testInput?: number[][]
  hints?: {
    backgroundColor: number
    answerSize: { width: number; height: number }
  }
}

/**
 * GridEditor - An editable grid component for users to construct their answers.
 * Supports cell click to change color and grid dimension adjustment.
 * 
 * Requirements: 4.1, 4.2, 4.3
 */
export function GridEditor({
  grid,
  selectedColor,
  paintMode,
  onCellClick,
  onCellSmear,
  onGridChange,
  cellSize = 24,
  maxSize = 30,
  testInput,
  hints,
}: GridEditorProps) {
  const colorBlindMode = useSettingsStore((state) => state.colorBlindMode)
  const [isSmearing, setIsSmearing] = useState(false)
  const rows = grid.length
  const cols = grid[0]?.length || 1

  const handleWidthChange = (newWidth: number) => {
    if (newWidth < 1 || newWidth > maxSize) return
    
    const bgColor = hints?.backgroundColor ?? 0
    const newGrid = grid.map(row => {
      if (newWidth > row.length) {
        // Add columns with background color
        return [...row, ...Array(newWidth - row.length).fill(bgColor)]
      } else {
        // Remove columns
        return row.slice(0, newWidth)
      }
    })
    onGridChange(newGrid)
  }

  const handleHeightChange = (newHeight: number) => {
    if (newHeight < 1 || newHeight > maxSize) return
    
    const currentCols = grid[0]?.length || 1
    const bgColor = hints?.backgroundColor ?? 0
    let newGrid: number[][]
    
    if (newHeight > rows) {
      // Add rows with background color
      const newRows = Array(newHeight - rows)
        .fill(null)
        .map(() => Array(currentCols).fill(bgColor))
      newGrid = [...grid, ...newRows]
    } else {
      // Remove rows
      newGrid = grid.slice(0, newHeight)
    }
    onGridChange(newGrid)
  }

  // Reset grid to hint dimensions filled with background color
  const handleResetGrid = () => {
    if (hints) {
      const { width, height } = hints.answerSize
      const bgColor = hints.backgroundColor
      const resetGrid = Array(height)
        .fill(null)
        .map(() => Array(width).fill(bgColor))
      onGridChange(resetGrid)
    } else {
      // Fallback: clear to 0
      const clearedGrid = grid.map(row => row.map(() => 0))
      onGridChange(clearedGrid)
    }
  }

  // Copy test input to answer grid
  const handleCopyInput = () => {
    if (testInput && testInput.length > 0) {
      // Deep copy the test input
      const copiedGrid = testInput.map(row => [...row])
      onGridChange(copiedGrid)
    }
  }

  // Handle mouse down on cell
  const handleMouseDown = useCallback((row: number, col: number, e: React.MouseEvent) => {
    e.preventDefault()
    if (paintMode === 'smear') {
      setIsSmearing(true)
      onCellSmear(row, col)
    } else {
      onCellClick(row, col)
    }
  }, [paintMode, onCellClick, onCellSmear])

  // Handle mouse enter on cell (for smearing)
  const handleMouseEnter = useCallback((row: number, col: number) => {
    if (isSmearing && paintMode === 'smear') {
      onCellSmear(row, col)
    }
  }, [isSmearing, paintMode, onCellSmear])

  // Handle mouse up (stop smearing)
  const handleMouseUp = useCallback(() => {
    setIsSmearing(false)
  }, [])

  // Handle mouse leave from grid (stop smearing)
  const handleMouseLeave = useCallback(() => {
    setIsSmearing(false)
  }, [])

  return (
    <div className="flex flex-col gap-4">
      {/* Dimension Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
          <Maximize2 className="w-3.5 h-3.5 text-muted-foreground" />
          <label className="text-sm text-muted-foreground">宽:</label>
          <Input
            type="number"
            min={1}
            max={maxSize}
            value={cols}
            onChange={(e) => handleWidthChange(parseInt(e.target.value) || 1)}
            className="w-14 h-7 text-center bg-transparent border-white/10 text-sm"
          />
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
          <Minimize2 className="w-3.5 h-3.5 text-muted-foreground rotate-90" />
          <label className="text-sm text-muted-foreground">高:</label>
          <Input
            type="number"
            min={1}
            max={maxSize}
            value={rows}
            onChange={(e) => handleHeightChange(parseInt(e.target.value) || 1)}
            className="w-14 h-7 text-center bg-transparent border-white/10 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyInput}
            disabled={!testInput}
            title="复制测试输入到答案区"
            className="border-white/10 hover:bg-white/5 h-8"
          >
            <Copy className="w-3.5 h-3.5 mr-1.5" />
            复制输入
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetGrid}
            title="重置为初始状态"
            className="border-white/10 hover:bg-white/5 h-8"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            重置
          </Button>
        </div>
      </div>

      {/* Grid Display with Dimensions */}
      <div className="flex items-center gap-2">
        <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400">
          {rows}×{cols}
        </span>
      </div>

      {/* Editable Grid */}
      <div
        className="inline-grid gap-[1px] bg-white/10 rounded-lg overflow-hidden cursor-pointer shadow-lg ring-2 ring-purple-500/30 select-none"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        }}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        {grid.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={cn(
                'transition-all duration-100 hover:brightness-125 hover:scale-105 active:scale-95 flex items-center justify-center',
                getArcCellClass(cell)
              )}
              style={{
                width: cellSize,
                height: cellSize,
              }}
              onMouseDown={(e) => handleMouseDown(rowIndex, colIndex, e)}
              onMouseEnter={() => handleMouseEnter(rowIndex, colIndex)}
              title={paintMode === 'smear' ? `按住拖动涂抹颜色 ${selectedColor}` : `点击设置颜色 ${selectedColor}`}
            >
              {colorBlindMode && (
                <span 
                  className="text-xs font-bold drop-shadow-md pointer-events-none text-gray-800"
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

export default GridEditor
