import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn, arcColors } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Paintbrush, PaintBucket } from 'lucide-react'

export type PaintMode = 'paint' | 'fill'

interface ColorPaletteProps {
  selectedColor: number
  onColorSelect: (color: number) => void
  paintMode: PaintMode
  onPaintModeChange: (mode: PaintMode) => void
}

/**
 * ColorPalette - A color selector component for ARC puzzle colors (0-9).
 * Uses shadcn/ui ToggleGroup for selection.
 * Supports paint (single cell) and fill (flood fill) modes.
 * 
 * Requirements: 4.3
 */
export function ColorPalette({ 
  selectedColor, 
  onColorSelect,
  paintMode,
  onPaintModeChange,
}: ColorPaletteProps) {
  const colors = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

  return (
    <div className="flex flex-col gap-4">
      {/* Paint Mode Toggle */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">模式:</span>
        <div className="flex gap-1 p-1 rounded-lg bg-white/5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onPaintModeChange('paint')}
            title="涂抹模式：点击填充单个格子"
            className={cn(
              'h-8 px-3 transition-all',
              paintMode === 'paint' 
                ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' 
                : 'text-muted-foreground hover:text-white hover:bg-white/5'
            )}
          >
            <Paintbrush className="w-4 h-4 mr-1.5" />
            涂抹
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onPaintModeChange('fill')}
            title="填充模式：点击填充相邻同色区域"
            className={cn(
              'h-8 px-3 transition-all',
              paintMode === 'fill' 
                ? 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30' 
                : 'text-muted-foreground hover:text-white hover:bg-white/5'
            )}
          >
            <PaintBucket className="w-4 h-4 mr-1.5" />
            填充
          </Button>
        </div>
      </div>

      {/* Color Selection */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">当前:</span>
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg border-2 border-white/30 shadow-lg transition-transform hover:scale-110"
            style={{ backgroundColor: arcColors[selectedColor] }}
            title={`Selected: ${selectedColor}`}
          />
          <span className="text-sm px-2 py-0.5 rounded-full bg-white/5 text-muted-foreground">
            颜色 {selectedColor}
          </span>
        </div>
      </div>
      
      <ToggleGroup
        type="single"
        value={String(selectedColor)}
        onValueChange={(value) => {
          if (value) {
            onColorSelect(parseInt(value))
          }
        }}
        className="flex flex-wrap gap-2 bg-transparent p-0"
      >
        {colors.map((color) => (
          <ToggleGroupItem
            key={color}
            value={String(color)}
            className={cn(
              'w-10 h-10 p-0 rounded-lg border-2 transition-all duration-200',
              selectedColor === color
                ? 'border-white ring-2 ring-white/30 scale-110 shadow-lg'
                : 'border-transparent hover:border-white/40 hover:scale-105'
            )}
            style={{ 
              backgroundColor: arcColors[color],
              boxShadow: selectedColor === color ? `0 0 20px ${arcColors[color]}40` : undefined
            }}
            title={`Color ${color}`}
          >
            <span
              className={cn(
                'text-xs font-bold drop-shadow-md',
                color === 0 ? 'text-white/80' : color === 4 ? 'text-black/80' : 'text-white/90'
              )}
            >
              {color}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

export default ColorPalette
