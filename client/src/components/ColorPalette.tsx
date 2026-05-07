import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn, arcColors } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { MousePointerClick, Paintbrush, PaintBucket, Eye } from 'lucide-react'
import { useSettingsStore } from '@/stores/settingsStore'

export type PaintMode = 'tap' | 'smear' | 'fill'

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
  const { colorBlindMode, toggleColorBlindMode } = useSettingsStore()

  return (
    <div className="flex flex-col gap-4">
      {/* Paint Mode & Color Blind Mode */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-muted-foreground">模式:</span>
          <div className="flex gap-1 p-1 rounded-lg bg-white/5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPaintModeChange('tap')}
              title="点按模式：点击填充单个格子"
              className={cn(
                'h-8 px-3 transition-all',
                paintMode === 'tap' 
                  ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' 
                  : 'text-muted-foreground hover:text-white hover:bg-white/5'
              )}
            >
              <MousePointerClick className="w-4 h-4 mr-1.5" />
              点按
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPaintModeChange('smear')}
              title="涂抹模式：按住拖动涂抹多个格子"
              className={cn(
                'h-8 px-3 transition-all',
                paintMode === 'smear' 
                  ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' 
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
        
        {/* Color Blind Mode Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleColorBlindMode}
          title="色盲模式：在格子中显示数字"
          className={cn(
            'h-8 px-3 transition-all gap-1.5',
            colorBlindMode 
              ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30' 
              : 'text-muted-foreground hover:text-white hover:bg-white/5'
          )}
        >
          <Eye className="w-4 h-4" />
          色盲模式
          {colorBlindMode && (
            <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-300">
              ON
            </span>
          )}
        </Button>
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
                color === 0 ? 'text-white/90' : 'text-gray-800'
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
