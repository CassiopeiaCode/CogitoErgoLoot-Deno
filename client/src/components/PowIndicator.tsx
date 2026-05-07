import { usePowStore } from '@/stores/powStore'
import { Shield, ShieldAlert, Loader2 } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

/**
 * PoW Status Indicator
 * Shows the current PoW verification status
 */
export function PowIndicator() {
  const { hasValidPow, isWorking } = usePowStore()
  
  if (isWorking) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
              <span className="text-xs text-amber-400">验证中</span>
            </div>
          </TooltipTrigger>
          <TooltipContent className="glass border-white/10">
            <p>正在进行人机验证</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }
  
  if (hasValidPow) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-green-500/10 border border-green-500/30">
              <Shield className="h-3.5 w-3.5 text-green-400" />
              <span className="text-xs text-green-400">已验证</span>
            </div>
          </TooltipTrigger>
          <TooltipContent className="glass border-white/10">
            <p>人机验证有效</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/30">
            <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
            <span className="text-xs text-red-400">未验证</span>
          </div>
        </TooltipTrigger>
        <TooltipContent className="glass border-white/10">
          <p>人机验证已过期</p>
          <p className="text-xs text-muted-foreground">将自动重新验证</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
