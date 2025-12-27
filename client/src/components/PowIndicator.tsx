import { useState, useEffect } from 'react'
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
  const { hasValidPow, powExpiresAt, isWorking } = usePowStore()
  const [remainingTime, setRemainingTime] = useState<string | null>(null)
  
  // Update remaining time every second
  useEffect(() => {
    const updateTime = () => {
      if (!powExpiresAt) {
        setRemainingTime(null)
        return
      }
      const remaining = powExpiresAt - Date.now()
      if (remaining <= 0) {
        setRemainingTime(null)
        return
      }
      const minutes = Math.floor(remaining / 60000)
      const seconds = Math.floor((remaining % 60000) / 1000)
      setRemainingTime(`${minutes}:${seconds.toString().padStart(2, '0')}`)
    }
    
    // Initial update
    updateTime()
    
    // Update every second
    const timer = setInterval(updateTime, 1000)
    
    return () => clearInterval(timer)
  }, [powExpiresAt])
  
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
              {remainingTime && (
                <span className="text-xs text-green-400 font-mono">{remainingTime}</span>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent className="glass border-white/10">
            <p>人机验证有效</p>
            {remainingTime && <p className="text-xs text-muted-foreground">剩余 {remainingTime}</p>}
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
