import { cn, getArcCellClass } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Copy, RotateCcw } from 'lucide-react'

interface GridEditorProps {
  grid: number[][]
  selectedColor: number
  onCellClick: (row: number, col: number) => void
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
  onCellClick,
  onGridChange,
  cellSize = 24,
  maxSize = 30,
  testInput,
  hints,
}: GridEditorProps) {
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

  return (
    <div className="flex flex-col gap-3">
      {/* Dimension Controls */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">宽度:</label>
          <Input
            type="number"
            min={1}
            max={maxSize}
            value={cols}
            onChange={(e) => handleWidthChange(parseInt(e.target.value) || 1)}
            className="w-16 h-8 text-center"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">高度:</label>
          <Input
            type="number"
            min={1}
            max={maxSize}
            value={rows}
            onChange={(e) => handleHeightChange(parseInt(e.target.value) || 1)}
            className="w-16 h-8 text-center"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyInput}
            disabled={!testInput}
            title="复制测试输入到答案区"
          >
            <Copy className="w-4 h-4 mr-1" />
            复制输入
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetGrid}
            title="重置为初始状态"
          >
            <RotateCcw className="w-4 h-4 mr-1" />
            重置
          </Button>
        </div>
      </div>

      {/* Grid Display with Dimensions */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">
          {rows}×{cols}
        </span>
      </div>

      {/* Editable Grid */}
      <div
        className="inline-grid gap-px bg-border rounded overflow-hidden cursor-pointer"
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
                'transition-colors hover:opacity-80 active:opacity-60',
                getArcCellClass(cell)
              )}
              style={{
                width: cellSize,
                height: cellSize,
              }}
              onClick={() => onCellClick(rowIndex, colIndex)}
              title={`点击设置颜色 ${selectedColor}`}
            />
          ))
        )}
      </div>
    </div>
  )
}

export default GridEditor
