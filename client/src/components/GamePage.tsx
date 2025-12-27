import { useEffect } from 'react'
import { useGameStore } from '@/stores/gameStore'
import { useAuthStore } from '@/stores/authStore'
import { GridDisplay } from '@/components/GridDisplay'
import { GridEditor } from '@/components/GridEditor'
import { ColorPalette } from '@/components/ColorPalette'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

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
    loadNewPuzzle,
    submitAnswer,
    resetGame,
    fetchDailyRemaining,
  } = useGameStore()

  // Auth store
  const { 
    user, 
    isAuthenticated, 
    isLoading: authLoading,
    login,
    logout,
  } = useAuthStore()

  // Fetch daily remaining when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchDailyRemaining()
    }
  }, [isAuthenticated, fetchDailyRemaining])

  // Handle next puzzle
  const handleNextPuzzle = () => {
    resetGame()
    loadNewPuzzle()
  }

  // Handle logout with game reset
  const handleLogout = async () => {
    await logout()
    resetGame()
  }

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground p-8">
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

  // Not authenticated - show login
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl">🧩 图形解谜</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <p className="text-muted-foreground text-center">
              一款考验模式识别能力的益智游戏
              <br />
              使用 linux.do 账号登录开始挑战！
            </p>
            <Button size="lg" onClick={login}>
              使用 linux.do 登录
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">🧩 图形解谜</h1>
            <p className="text-muted-foreground">
              观察规律，推理答案
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* Status Badges */}
            <div className="flex gap-2">
              <Badge variant="outline">
                今日剩余: {dailyRemaining}/5
              </Badge>
              {gameStatus === 'playing' && (
                <Badge variant={remainingAttempts <= 1 ? 'destructive' : 'secondary'}>
                  尝试次数: {remainingAttempts}/2
                </Badge>
              )}
            </div>
            {/* User Info */}
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback>
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">
                {user?.username} <span className="text-muted-foreground">(ID: {user?.id})</span>
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                退出
              </Button>
            </div>
          </div>
        </header>

        {/* Error Display */}
        {error && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive rounded-lg text-destructive">
            {error}
          </div>
        )}

        {/* Game Content */}
        {gameStatus === 'idle' && (
          <Card className="max-w-md mx-auto">
            <CardContent className="flex flex-col items-center gap-4 pt-6">
              <p className="text-muted-foreground text-center">
                准备好挑战你的模式识别能力了吗？
              </p>
              <Button 
                size="lg" 
                onClick={loadNewPuzzle}
                disabled={isLoading || dailyRemaining <= 0}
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
          <Card className="max-w-md mx-auto">
            <CardContent className="flex flex-col items-center gap-4 pt-6">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        )}

        {gameStatus === 'limit_reached' && (
          <Card className="max-w-md mx-auto">
            <CardContent className="flex flex-col items-center gap-4 pt-6">
              <p className="text-xl font-semibold">今日次数已达上限</p>
              <p className="text-muted-foreground text-center">
                你今天已完成 5 道谜题，明天再来挑战更多吧！
              </p>
            </CardContent>
          </Card>
        )}

        {gameStatus === 'playing' && currentPuzzle && (
          <>
            {/* Training Examples Section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">示例</h2>
              <div className="flex flex-wrap gap-8">
                {currentPuzzle.train.map((pair, index) => (
                  <div key={index} className="flex gap-4 items-center">
                    <GridDisplay grid={pair.input} label={`输入 ${index + 1}`} />
                    <span className="text-2xl text-muted-foreground">→</span>
                    <GridDisplay grid={pair.output} label={`输出 ${index + 1}`} />
                  </div>
                ))}
              </div>
            </section>

            {/* Test Section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">测试</h2>
              <div className="flex flex-wrap gap-8 items-start">
                <GridDisplay grid={currentPuzzle.testInput} label="测试输入" />
                <span className="text-2xl text-muted-foreground self-center">→</span>
                <div className="flex flex-col gap-4">
                  <span className="text-sm font-medium text-muted-foreground">你的答案</span>
                  <GridEditor
                    grid={answerGrid}
                    selectedColor={selectedColor}
                    onCellClick={handleCellClick}
                    onGridChange={setAnswerGrid}
                    testInput={currentPuzzle.testInput}
                    hints={currentPuzzle.hints}
                  />
                </div>
              </div>
            </section>

            {/* Color Palette Section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">调色板</h2>
              <ColorPalette
                selectedColor={selectedColor}
                onColorSelect={setSelectedColor}
                paintMode={paintMode}
                onPaintModeChange={setPaintMode}
              />
            </section>

            {/* Actions */}
            <section className="flex gap-4">
              <Button 
                onClick={submitAnswer}
                disabled={isSubmitting}
              >
                {isSubmitting ? '提交中...' : '提交答案'}
              </Button>
              <Button 
                variant="outline"
                onClick={handleNextPuzzle}
                disabled={isLoading}
              >
                跳过此题
              </Button>
            </section>
          </>
        )}

        {/* Success Dialog */}
        <Dialog open={gameStatus === 'success'} onOpenChange={() => {}}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-2xl text-green-500">🎉 恭喜你！</DialogTitle>
              <DialogDescription>
                你成功解开了这道谜题！
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              {pointsAwarded !== null && (
                <div className="bg-muted p-4 rounded-lg text-center">
                  <p className="text-sm text-muted-foreground mb-2">获得积分：</p>
                  <p className="text-3xl font-bold text-green-500">+{pointsAwarded}</p>
                  {pointsBalance !== null && (
                    <p className="text-sm text-muted-foreground mt-2">
                      当前余额：{pointsBalance} 积分
                    </p>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={handleNextPuzzle} disabled={dailyRemaining <= 0}>
                {dailyRemaining > 0 ? '下一题' : '今日次数已用完'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Failed Dialog */}
        <Dialog open={gameStatus === 'failed'} onOpenChange={() => {}}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl text-red-500">😔 挑战失败</DialogTitle>
              <DialogDescription>
                你已用完所有尝试次数，正确答案如下：
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              {correctAnswer && (
                <div className="flex justify-center">
                  <GridDisplay grid={correctAnswer} label="正确答案" />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={handleNextPuzzle} disabled={dailyRemaining <= 0}>
                {dailyRemaining > 0 ? '再试一题' : '今日次数已用完'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

export default GamePage
