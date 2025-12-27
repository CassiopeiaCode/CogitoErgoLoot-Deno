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
    <div className="flex flex-col gap-3">
      {/* Paint Mode Toggle */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">模式:</span>
        <div className="flex gap-1">
          <Button
            variant={paintMode === 'paint' ? 'default' : 'outline'}
            size="sm"
            onClick={() => onPaintModeChange('paint')}
            title="涂抹模式：点击填充单个格子"
          >
            <Paintbrush className="w-4 h-4 mr-1" />
            涂抹
          </Button>
          <Button
            variant={paintMode === 'fill' ? 'default' : 'outline'}
            size="sm"
            onClick={() => onPaintModeChange('fill')}
            title="填充模式：点击填充相邻同色区域"
          >
            <PaintBucket className="w-4 h-4 mr-1" />
            填充
          </Button>
        </div>
      </div>

      {/* Color Selection */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">颜色:</span>
        <div
          className="w-6 h-6 rounded border border-border"
          style={{ backgroundColor: arcColors[selectedColor] }}
          title={`Selected: ${selectedColor}`}
        />
        <span className="text-xs text-muted-foreground">({selectedColor})</span>
      </div>
      
      <ToggleGroup
        type="single"
        value={String(selectedColor)}
        onValueChange={(value) => {
          if (value) {
            onColorSelect(parseInt(value))
          }
        }}
        className="flex flex-wrap gap-1 bg-transparent p-0"
      >
        {colors.map((color) => (
          <ToggleGroupItem
            key={color}
            value={String(color)}
            className={cn(
              'w-8 h-8 p-0 rounded border-2 transition-all',
              selectedColor === color
                ? 'border-white ring-2 ring-white/50 scale-110'
                : 'border-transparent hover:border-white/30'
            )}
            style={{ backgroundColor: arcColors[color] }}
            title={`Color ${color}`}
          >
            <span
              className={cn(
                'text-xs font-bold',
                color === 0 ? 'text-white' : color === 4 ? 'text-black' : 'text-white'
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
