import { useEffect } from 'react'
import { useGameStore } from '@/stores/gameStore'
import { useAuthStore } from '@/stores/authStore'
import { GridDisplay } from '@/components/GridDisplay'
import { GridEditor } from '@/components/GridEditor'
import { ColorPalette } from '@/components/ColorPalette'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Sparkles, Target, Palette, Send, SkipForward, Trophy, XCircle } from 'lucide-react'

/**
 * GamePage - 游戏主页面组件
 */
export function GamePage() {
  // Game store
  const {
    currentPuzzle,
    answerGrid,
    selectedColor,
    paintMode,
    gameStatus,
    remainingAttempts,
    dailyRemaining,
    pointsAwarded,
    pointsBalance,
    correctAnswer,
    isLoading,
    isSubmitting,
    error,
    setAnswerGrid,
    setSelectedColor,
    setPaintMode,
    handleCellClick,
    handleCellSmear,
    loadNewPuzzle,
    submitAnswer,
    resetGame,
    fetchDailyRemaining,
  } = useGameStore()

  // Auth store
  const { 
    isAuthenticated, 
    isLoading: authLoading,
  } = useAuthStore()

  // Fetch daily remaining when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchDailyRemaining()
    }
  }, [isAuthenticated, fetchDailyRemaining])

  // 数字键选色功能
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 只在游戏进行中响应
      if (gameStatus !== 'playing') return
      
      // 忽略输入框中的按键
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      
      // 数字键 0-9 选择颜色
      const key = e.key
      if (key >= '0' && key <= '9') {
        setSelectedColor(parseInt(key))
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameStatus, setSelectedColor])

  // Handle next puzzle
  const handleNextPuzzle = () => {
    resetGame()
    loadNewPuzzle()
  }

  // Loading state (should not happen as App handles auth loading)
  if (authLoading) {
    return (
      <div className="min-h-screen p-8">
        <div className="max-w-6xl mx-auto">
          <Skeleton className="h-12 w-64 mb-4" />
          <Skeleton className="h-6 w-96 mb-8" />
          <div className="grid grid-cols-2 gap-8">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in w-full">
      {/* Header */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 max-w-6xl mx-auto">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold flex items-center gap-3">
            <span className="text-gradient">Cogito Ergo Loot</span>
          </h1>
          <p className="text-muted-foreground mt-1">
            我思故我得 - 观察规律，推理答案
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Badges */}
          <Badge 
            variant="outline" 
            className="px-3 py-1.5 bg-blue-500/10 border-blue-500/30 text-blue-400"
          >
            <Target className="w-3.5 h-3.5 mr-1.5" />
            今日剩余: {dailyRemaining}/5
          </Badge>
          {gameStatus === 'playing' && (
            <Badge 
              variant={remainingAttempts <= 1 ? 'destructive' : 'secondary'}
              className={`px-3 py-1.5 ${remainingAttempts <= 1 ? 'bg-red-500/20 border-red-500/30' : 'bg-white/5'}`}
            >
              尝试次数: {remainingAttempts}/2
            </Badge>
          )}
        </div>
      </header>

      {/* Error Display */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center gap-3">
          <XCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Game Content */}
      {gameStatus === 'idle' && (
        <Card className="max-w-md mx-auto glass border-white/10 card-hover">
          <CardContent className="flex flex-col items-center gap-6 py-12">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center glow-success">
              <Target className="w-10 h-10 text-white" />
            </div>
            <p className="text-muted-foreground text-center">
              准备好挑战你的解密能力了吗？
            </p>
            <Button 
              size="lg" 
              onClick={loadNewPuzzle}
              disabled={isLoading || dailyRemaining <= 0}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 btn-shine"
            >
              {isLoading ? '加载中...' : '开始新谜题'}
            </Button>
            {dailyRemaining <= 0 && (
              <p className="text-sm text-muted-foreground">
                今日次数已用完，明天再来吧！
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {gameStatus === 'loading' && (
        <Card className="max-w-md mx-auto glass border-white/10">
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <div className="w-16 h-16 rounded-full border-4 border-blue-500/30 border-t-blue-500 animate-spin" />
            <p className="text-muted-foreground">加载谜题中...</p>
          </CardContent>
        </Card>
      )}

      {gameStatus === 'limit_reached' && (
        <Card className="max-w-md mx-auto glass border-white/10">
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center glow-warning">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <p className="text-xl font-semibold">今日次数已达上限</p>
            <p className="text-muted-foreground text-center">
              你今天已完成 5 道谜题，明天再来挑战更多吧！
            </p>
          </CardContent>
        </Card>
      )}

      {gameStatus === 'points_cap_reached' && (
        <Card className="max-w-md mx-auto glass border-white/10">
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-yellow-500 to-amber-600 flex items-center justify-center glow-warning">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
            <p className="text-xl font-semibold">积分已达上限</p>
            <p className="text-muted-foreground text-center">
              你的积分已达到 100 上限，请先在礼品商店消费后再继续游戏！
            </p>
            <Button 
              variant="outline"
              onClick={() => window.location.href = '/gifts'}
              className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
            >
              前往礼品商店
            </Button>
          </CardContent>
        </Card>
      )}

      {gameStatus === 'playing' && currentPuzzle && (
        <div className="space-y-8">
          {/* Training Examples Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 max-w-6xl mx-auto w-full">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-blue-400" />
              </div>
              <h2 className="text-xl font-semibold">示例</h2>
            </div>
            <div className="flex flex-wrap gap-6 justify-center">
              {currentPuzzle.train.map((pair, index) => (
                <Card key={index} className="glass border-white/10 p-4 card-hover">
                  <div className="flex gap-4 items-center">
                    <GridDisplay grid={pair.input} label={`输入 ${index + 1}`} />
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
                        <span className="text-muted-foreground">→</span>
                      </div>
                    </div>
                    <GridDisplay grid={pair.output} label={`输出 ${index + 1}`} />
                  </div>
                </Card>
              ))}
            </div>
          </section>

          {/* Test Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 max-w-6xl mx-auto w-full">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Target className="w-4 h-4 text-purple-400" />
              </div>
              <h2 className="text-xl font-semibold">测试</h2>
            </div>
            <div className="flex flex-wrap gap-6 items-start justify-center">
              <Card className="glass border-white/10 p-4">
                <GridDisplay grid={currentPuzzle.testInput} label="测试输入" />
              </Card>
              <div className="flex flex-col items-center justify-center py-8">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                  <span className="text-xl text-muted-foreground">→</span>
                </div>
              </div>
              <Card className="glass border-white/10 border-purple-500/30 p-4">
                <div className="flex flex-col gap-4">
                  <span className="text-sm font-medium text-purple-400">你的答案</span>
                  <GridEditor
                    grid={answerGrid}
                    selectedColor={selectedColor}
                    paintMode={paintMode}
                    onCellClick={handleCellClick}
                    onCellSmear={handleCellSmear}
                    onGridChange={setAnswerGrid}
                    testInput={currentPuzzle.testInput}
                    hints={currentPuzzle.hints}
                  />
                </div>
              </Card>
            </div>
          </section>

          {/* Color Palette Section */}
          <section className="space-y-4 max-w-6xl mx-auto w-full">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                <Palette className="w-4 h-4 text-green-400" />
              </div>
              <h2 className="text-xl font-semibold">调色板</h2>
            </div>
            <Card className="glass border-white/10 p-4 inline-block">
              <ColorPalette
                selectedColor={selectedColor}
                onColorSelect={setSelectedColor}
                paintMode={paintMode}
                onPaintModeChange={setPaintMode}
              />
            </Card>
          </section>

          {/* Actions */}
          <section className="flex gap-3 pt-4 max-w-6xl mx-auto w-full">
            <Button 
              onClick={submitAnswer}
              disabled={isSubmitting}
              size="lg"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 btn-shine"
            >
              <Send className="w-4 h-4 mr-2" />
              {isSubmitting ? '提交中...' : '提交答案'}
            </Button>
            <Button 
              variant="outline"
              onClick={handleNextPuzzle}
              disabled={isLoading}
              size="lg"
              className="border-white/10 hover:bg-white/5"
            >
              <SkipForward className="w-4 h-4 mr-2" />
              跳过此题
            </Button>
          </section>
        </div>
      )}

      {/* Success Dialog */}
      <Dialog open={gameStatus === 'success'} onOpenChange={(open) => { if (!open) resetGame() }}>
        <DialogContent className="glass border-white/10">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <span className="text-3xl">🎉</span>
              <span className="text-green-400">恭喜你！</span>
            </DialogTitle>
            <DialogDescription>
              你成功解开了这道谜题！
            </DialogDescription>
          </DialogHeader>
          <div className="py-6">
            {pointsAwarded !== null && (
              <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 p-6 rounded-xl text-center border border-green-500/30">
                <p className="text-sm text-muted-foreground mb-2">获得积分</p>
                <p className="text-5xl font-bold text-green-400 number-pop">+{pointsAwarded}</p>
                {pointsBalance !== null && (
                  <p className="text-sm text-muted-foreground mt-4">
                    当前余额：<span className="text-white font-medium">{pointsBalance}</span> 积分
                  </p>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button 
              onClick={handleNextPuzzle} 
              disabled={dailyRemaining <= 0}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500"
            >
              {dailyRemaining > 0 ? '下一题' : '今日次数已用完'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Failed Dialog */}
      <Dialog open={gameStatus === 'failed'} onOpenChange={(open) => { if (!open) resetGame() }}>
        <DialogContent className="max-w-2xl glass border-white/10">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <span className="text-3xl">😔</span>
              <span className="text-red-400">挑战失败</span>
            </DialogTitle>
            <DialogDescription>
              你已用完所有尝试次数，正确答案如下：
            </DialogDescription>
          </DialogHeader>
          <div className="py-6">
            {correctAnswer && (
              <div className="flex justify-center">
                <Card className="glass border-white/10 p-4">
                  <GridDisplay grid={correctAnswer} label="正确答案" />
                </Card>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button 
              onClick={handleNextPuzzle} 
              disabled={dailyRemaining <= 0}
              className="w-full"
            >
              {dailyRemaining > 0 ? '再试一题' : '今日次数已用完'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default GamePage
