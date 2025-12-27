import { useEffect, useState } from 'react'
import { useGiftStore } from '@/stores/giftStore'
import { usePointsStore } from '@/stores/pointsStore'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { giftsApi, type GiftProject } from '@/lib/api'
import { UserDisplay } from '@/components/UserDisplay'

interface GiftShopProps {
  initialProjectId?: string
  onProjectSelect?: (projectId: string | undefined) => void
}

export function GiftShop({ initialProjectId, onProjectSelect }: GiftShopProps) {
  const { isAuthenticated } = useAuthStore()
  const { balance, fetchBalance } = usePointsStore()
  const {
    projects,
    isLoadingProjects,
    isPurchasing,
    lastPurchasedContent,
    fetchProjects,
    purchaseGift,
  } = useGiftStore()
  
  const [selectedProject, setSelectedProject] = useState<string | null>(null)
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false)
  const [showResultDialog, setShowResultDialog] = useState(false)
  
  // Detail view state
  const [detailProject, setDetailProject] = useState<GiftProject | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  
  useEffect(() => {
    fetchProjects()
    if (isAuthenticated) {
      fetchBalance()
    }
  }, [fetchProjects, fetchBalance, isAuthenticated])
  
  // Load project detail if initialProjectId is provided
  useEffect(() => {
    if (initialProjectId) {
      setIsLoadingDetail(true)
      giftsApi.getProject(initialProjectId)
        .then(res => {
          setDetailProject(res.project)
        })
        .catch(() => {
          setDetailProject(null)
        })
        .finally(() => {
          setIsLoadingDetail(false)
        })
    } else {
      setDetailProject(null)
    }
  }, [initialProjectId])
  
  const handlePurchase = async () => {
    if (!selectedProject) return
    
    const success = await purchaseGift(selectedProject)
    setShowPurchaseDialog(false)
    
    if (success) {
      setShowResultDialog(true)
      fetchBalance() // Refresh balance
      // Refresh detail if viewing
      if (detailProject && detailProject.id === selectedProject) {
        giftsApi.getProject(selectedProject).then(res => setDetailProject(res.project))
      }
    }
  }
  
  const openPurchaseDialog = (projectId: string) => {
    setSelectedProject(projectId)
    setShowPurchaseDialog(true)
  }
  
  const viewProjectDetail = (projectId: string) => {
    onProjectSelect?.(projectId)
  }
  
  const backToList = () => {
    onProjectSelect?.(undefined)
  }
  
  const selectedProjectData = projects.find(p => p.id === selectedProject) || detailProject
  
  if (isLoadingProjects && projects.length === 0) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    )
  }
  
  // Project detail view
  if (initialProjectId) {
    if (isLoadingDetail) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-64" />
        </div>
      )
    }
    
    if (!detailProject) {
      return (
        <div className="space-y-4">
          <Button variant="outline" onClick={backToList}>← 返回商城</Button>
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              项目不存在或已被删除
            </CardContent>
          </Card>
        </div>
      )
    }
    
    return (
      <div className="space-y-6 max-w-2xl mx-auto">
        <Button variant="outline" onClick={backToList}>← 返回商城</Button>
        
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">{detailProject.title}</CardTitle>
              <Badge variant={
                detailProject.status === 'active' ? 'default' :
                detailProject.status === 'sold_out' ? 'secondary' : 'outline'
              }>
                {detailProject.status === 'active' ? '进行中' :
                 detailProject.status === 'sold_out' ? '已售罄' : '已关闭'}
              </Badge>
            </div>
            <CardDescription>由 <UserDisplay username={detailProject.creatorUsername} userId={detailProject.creatorId} /> 发布</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              {detailProject.description || '暂无描述'}
            </p>
            <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">价格</p>
                <p className="text-2xl font-bold">{detailProject.price} 积分</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">剩余数量</p>
                <p className="text-2xl font-bold">{detailProject.remainingCount} / {detailProject.totalCount}</p>
              </div>
            </div>
            {isAuthenticated && (
              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">你的积分余额</p>
                <p className="text-xl font-bold">{balance} 积分</p>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button
              className="w-full"
              size="lg"
              onClick={() => openPurchaseDialog(detailProject.id)}
              disabled={!isAuthenticated || balance < detailProject.price || detailProject.remainingCount <= 0 || detailProject.status !== 'active'}
            >
              {!isAuthenticated
                ? '请先登录'
                : balance < detailProject.price
                ? '积分不足'
                : detailProject.remainingCount <= 0 || detailProject.status !== 'active'
                ? '已售罄'
                : `购买 (${detailProject.price} 积分)`}
            </Button>
          </CardFooter>
        </Card>
        
        {/* Purchase dialogs */}
        <Dialog open={showPurchaseDialog} onOpenChange={setShowPurchaseDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>确认购买</DialogTitle>
              <DialogDescription>
                你确定要购买这个礼盒吗？
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="font-medium">{detailProject.title}</p>
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="text-sm">消耗积分: <span className="font-bold">{detailProject.price}</span></p>
                <p className="text-sm">当前余额: <span className="font-bold">{balance}</span></p>
                <p className="text-sm">购买后余额: <span className="font-bold">{balance - detailProject.price}</span></p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPurchaseDialog(false)}>
                取消
              </Button>
              <Button onClick={handlePurchase} disabled={isPurchasing}>
                {isPurchasing ? '购买中...' : '确认购买'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-green-500">🎉 购买成功！</DialogTitle>
              <DialogDescription>
                这是你的礼盒内容，请妥善保存
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">礼盒内容：</p>
                <p className="font-mono text-lg break-all select-all">{lastPurchasedContent}</p>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setShowResultDialog(false)}>
                关闭
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">🎁 礼盒商城</h2>
          <p className="text-muted-foreground">使用积分兑换礼盒</p>
        </div>
        {isAuthenticated && (
          <Badge variant="outline" className="text-lg px-4 py-2">
            💰 {balance} 积分
          </Badge>
        )}
      </div>
      
      {/* Projects Grid */}
      {projects.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            暂无可用礼盒
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map(project => (
            <Card key={project.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="truncate">{project.title}</span>
                  <Badge variant="secondary">{project.price} 积分</Badge>
                </CardTitle>
                <CardDescription>
                  由 <UserDisplay username={project.creatorUsername} userId={project.creatorId} /> 发布
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {project.description || '暂无描述'}
                </p>
                <p className="text-sm mt-2">
                  剩余: {project.remainingCount} / {project.totalCount}
                </p>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button
                  className="flex-1"
                  variant="outline"
                  onClick={() => viewProjectDetail(project.id)}
                >
                  查看详情
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => openPurchaseDialog(project.id)}
                  disabled={!isAuthenticated || balance < project.price || project.remainingCount <= 0}
                >
                  {!isAuthenticated
                    ? '请先登录'
                    : balance < project.price
                    ? '积分不足'
                    : project.remainingCount <= 0
                    ? '已售罄'
                    : '购买'}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
      
      {/* Purchase Confirmation Dialog */}
      <Dialog open={showPurchaseDialog} onOpenChange={setShowPurchaseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认购买</DialogTitle>
            <DialogDescription>
              你确定要购买这个礼盒吗？
            </DialogDescription>
          </DialogHeader>
          {selectedProjectData && (
            <div className="py-4">
              <p className="font-medium">{selectedProjectData.title}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {selectedProjectData.description || '暂无描述'}
              </p>
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="text-sm">消耗积分: <span className="font-bold">{selectedProjectData.price}</span></p>
                <p className="text-sm">当前余额: <span className="font-bold">{balance}</span></p>
                <p className="text-sm">购买后余额: <span className="font-bold">{balance - selectedProjectData.price}</span></p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPurchaseDialog(false)}>
              取消
            </Button>
            <Button onClick={handlePurchase} disabled={isPurchasing}>
              {isPurchasing ? '购买中...' : '确认购买'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Purchase Result Dialog */}
      <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-green-500">🎉 购买成功！</DialogTitle>
            <DialogDescription>
              这是你的礼盒内容，请妥善保存
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">礼盒内容：</p>
              <p className="font-mono text-lg break-all select-all">{lastPurchasedContent}</p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowResultDialog(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
