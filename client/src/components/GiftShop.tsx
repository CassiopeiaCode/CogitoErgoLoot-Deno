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
import { Gift, Coins, Package, ArrowLeft, ShoppingCart, Sparkles, User } from 'lucide-react'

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
  const [detailProject, setDetailProject] = useState<GiftProject | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  
  useEffect(() => {
    fetchProjects()
    if (isAuthenticated) fetchBalance()
  }, [fetchProjects, fetchBalance, isAuthenticated])
  
  useEffect(() => {
    if (initialProjectId) {
      setIsLoadingDetail(true)
      giftsApi.getProject(initialProjectId)
        .then(res => setDetailProject(res.project))
        .catch(() => setDetailProject(null))
        .finally(() => setIsLoadingDetail(false))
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
      fetchBalance()
      if (detailProject && detailProject.id === selectedProject) {
        giftsApi.getProject(selectedProject).then(res => setDetailProject(res.project))
      }
    }
  }
  
  const openPurchaseDialog = (projectId: string) => {
    setSelectedProject(projectId)
    setShowPurchaseDialog(true)
  }
  
  const selectedProjectData = projects.find(p => p.id === selectedProject) || detailProject
  
  if (isLoadingProjects && projects.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-56 rounded-xl" />)}
        </div>
      </div>
    )
  }

  // Project detail view
  if (initialProjectId) {
    if (isLoadingDetail) {
      return (
        <div className="space-y-6 animate-fade-in">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      )
    }
    
    if (!detailProject) {
      return (
        <div className="space-y-6 animate-fade-in">
          <Button variant="outline" onClick={() => onProjectSelect?.(undefined)} className="border-white/10 hover:bg-white/5">
            <ArrowLeft className="w-4 h-4 mr-2" />返回商城
          </Button>
          <Card className="glass border-white/10">
            <CardContent className="py-12 text-center text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              项目不存在或已被删除
            </CardContent>
          </Card>
        </div>
      )
    }
    
    return (
      <div className="space-y-6 max-w-2xl mx-auto animate-fade-in">
        <Button variant="outline" onClick={() => onProjectSelect?.(undefined)} className="border-white/10 hover:bg-white/5">
          <ArrowLeft className="w-4 h-4 mr-2" />返回商城
        </Button>
        
        <Card className="glass border-white/10 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">{detailProject.title}</CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  由 <UserDisplay username={detailProject.creatorUsername} userId={detailProject.creatorId} /> 发布
                </CardDescription>
              </div>
              <Badge className={detailProject.status === 'active' ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-white/10 text-white/60'}>
                {detailProject.status === 'active' ? '进行中' : detailProject.status === 'sold_out' ? '已售罄' : '已关闭'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-muted-foreground leading-relaxed">{detailProject.description || '暂无描述'}</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20">
                <div className="flex items-center gap-2 text-blue-400 mb-2">
                  <Coins className="w-4 h-4" /><span className="text-sm">价格</span>
                </div>
                <p className="text-3xl font-bold">{detailProject.price}</p>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20">
                <div className="flex items-center gap-2 text-purple-400 mb-2">
                  <Package className="w-4 h-4" /><span className="text-sm">剩余数量</span>
                </div>
                <p className="text-3xl font-bold">{detailProject.remainingCount} <span className="text-lg text-muted-foreground">/ {detailProject.totalCount}</span></p>
              </div>
            </div>
            {isAuthenticated && (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">你的积分余额</span>
                  <span className="text-xl font-bold text-gradient">{balance} 积分</span>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="pt-2">
            <Button
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 btn-shine"
              size="lg"
              onClick={() => openPurchaseDialog(detailProject.id)}
              disabled={!isAuthenticated || balance < detailProject.price || detailProject.remainingCount <= 0 || detailProject.status !== 'active'}
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              {!isAuthenticated ? '请先登录' : balance < detailProject.price ? '积分不足' : detailProject.remainingCount <= 0 || detailProject.status !== 'active' ? '已售罄' : `购买 (${detailProject.price} 积分)`}
            </Button>
          </CardFooter>
        </Card>
        
        <Dialog open={showPurchaseDialog} onOpenChange={setShowPurchaseDialog}>
          <DialogContent className="glass border-white/10">
            <DialogHeader>
              <DialogTitle>确认购买</DialogTitle>
              <DialogDescription>你确定要购买这个礼盒吗？</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="font-medium text-lg mb-4">{detailProject.title}</p>
              <div className="space-y-3 p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between"><span className="text-muted-foreground">消耗积分</span><span className="font-bold text-red-400">-{detailProject.price}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">当前余额</span><span className="font-bold">{balance}</span></div>
                <div className="h-px bg-white/10" />
                <div className="flex justify-between"><span className="text-muted-foreground">购买后余额</span><span className="font-bold text-green-400">{balance - detailProject.price}</span></div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowPurchaseDialog(false)} className="border-white/10">取消</Button>
              <Button onClick={handlePurchase} disabled={isPurchasing} className="bg-gradient-to-r from-blue-600 to-purple-600">{isPurchasing ? '购买中...' : '确认购买'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
          <DialogContent className="glass border-white/10">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><span className="text-2xl">🎉</span><span className="text-green-400">购买成功！</span></DialogTitle>
              <DialogDescription>这是你的礼盒内容，请妥善保存</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30">
                <p className="text-sm text-muted-foreground mb-2">礼盒内容</p>
                <p className="font-mono text-lg break-all select-all bg-black/20 p-3 rounded-lg">{lastPurchasedContent}</p>
              </div>
            </div>
            <DialogFooter><Button onClick={() => setShowResultDialog(false)} className="w-full">关闭</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
              <Gift className="w-5 h-5 text-white" />
            </div>
            <span>礼盒商城</span>
          </h2>
          <p className="text-muted-foreground mt-1">使用积分兑换礼盒</p>
        </div>
        {isAuthenticated && (
          <Badge variant="outline" className="text-lg px-4 py-2 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/30">
            <Coins className="w-4 h-4 mr-2 text-amber-400" />
            <span className="text-amber-400 font-bold">{balance}</span>
            <span className="text-muted-foreground ml-1">积分</span>
          </Badge>
        )}
      </div>
      
      {projects.length === 0 ? (
        <Card className="glass border-white/10">
          <CardContent className="py-16 text-center">
            <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">暂无可用礼盒</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map(project => (
            <Card key={project.id} className="glass border-white/10 card-hover overflow-hidden group">
              <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 opacity-60 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2">
                  <span className="truncate">{project.title}</span>
                  <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 flex-shrink-0">
                    <Coins className="w-3 h-3 mr-1" />{project.price}
                  </Badge>
                </CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <User className="w-3 h-3" />由 <UserDisplay username={project.creatorUsername} userId={project.creatorId} /> 发布
                </CardDescription>
              </CardHeader>
              <CardContent className="pb-3">
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{project.description || '暂无描述'}</p>
                <div className="flex items-center gap-2 text-sm">
                  <Package className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">剩余:</span>
                  <span className="font-medium">{project.remainingCount}</span>
                  <span className="text-muted-foreground">/ {project.totalCount}</span>
                </div>
              </CardContent>
              <CardFooter className="gap-2 pt-3 border-t border-white/5">
                <Button className="flex-1" variant="outline" onClick={() => onProjectSelect?.(project.id)} size="sm">查看详情</Button>
                <Button
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500"
                  onClick={() => openPurchaseDialog(project.id)}
                  disabled={!isAuthenticated || balance < project.price || project.remainingCount <= 0}
                  size="sm"
                >
                  {!isAuthenticated ? '请先登录' : balance < project.price ? '积分不足' : project.remainingCount <= 0 ? '已售罄' : '购买'}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
      
      <Dialog open={showPurchaseDialog} onOpenChange={setShowPurchaseDialog}>
        <DialogContent className="glass border-white/10">
          <DialogHeader>
            <DialogTitle>确认购买</DialogTitle>
            <DialogDescription>你确定要购买这个礼盒吗？</DialogDescription>
          </DialogHeader>
          {selectedProjectData && (
            <div className="py-4">
              <p className="font-medium text-lg mb-2">{selectedProjectData.title}</p>
              <p className="text-sm text-muted-foreground mb-4">{selectedProjectData.description || '暂无描述'}</p>
              <div className="space-y-3 p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between"><span className="text-muted-foreground">消耗积分</span><span className="font-bold text-red-400">-{selectedProjectData.price}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">当前余额</span><span className="font-bold">{balance}</span></div>
                <div className="h-px bg-white/10" />
                <div className="flex justify-between"><span className="text-muted-foreground">购买后余额</span><span className="font-bold text-green-400">{balance - selectedProjectData.price}</span></div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowPurchaseDialog(false)} className="border-white/10">取消</Button>
            <Button onClick={handlePurchase} disabled={isPurchasing} className="bg-gradient-to-r from-blue-600 to-purple-600">{isPurchasing ? '购买中...' : '确认购买'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
        <DialogContent className="glass border-white/10">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Sparkles className="w-6 h-6 text-green-400" /><span className="text-green-400">购买成功！</span></DialogTitle>
            <DialogDescription>这是你的礼盒内容，请妥善保存</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-4 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30">
              <p className="text-sm text-muted-foreground mb-2">礼盒内容</p>
              <p className="font-mono text-lg break-all select-all bg-black/20 p-3 rounded-lg">{lastPurchasedContent}</p>
            </div>
          </div>
          <DialogFooter><Button onClick={() => setShowResultDialog(false)} className="w-full">关闭</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
