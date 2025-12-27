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
            <div className="flex items-center gap-1 text-yellow-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-xs">验证中...</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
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
            <div className="flex items-center gap-1 text-green-600">
              <Shield className="h-4 w-4" />
              {remainingTime && (
                <span className="text-xs">{remainingTime}</span>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent>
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
          <div className="flex items-center gap-1 text-red-600">
            <ShieldAlert className="h-4 w-4" />
            <span className="text-xs">未验证</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>人机验证已过期</p>
          <p className="text-xs text-muted-foreground">将自动重新验证</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
