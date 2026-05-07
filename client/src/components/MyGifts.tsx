import { useEffect, useState } from 'react'
import { useGiftStore } from '@/stores/giftStore'
import { usePointsStore } from '@/stores/pointsStore'
import { giftsApi } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatUser } from '@/components/UserDisplay'
import { Package, Coins, ShoppingBag, FolderOpen, History, Eye, XCircle, FileText, Puzzle, Gift, Settings } from 'lucide-react'

interface PurchaseRecord {
  id: number
  buyerId: string
  buyerUsername: string
  purchasedAt: string
}

export function MyGifts() {
  const { balance, transactions, fetchBalance, fetchHistory } = usePointsStore()
  const {
    myProjects,
    myPurchases,
    isLoadingMyProjects,
    isLoadingMyPurchases,
    fetchMyProjects,
    fetchMyPurchases,
    closeProject,
  } = useGiftStore()
  
  const [selectedContent, setSelectedContent] = useState<string | null>(null)
  const [projectToClose, setProjectToClose] = useState<string | null>(null)
  const [recordsProject, setRecordsProject] = useState<{ id: string; title: string } | null>(null)
  const [purchaseRecords, setPurchaseRecords] = useState<PurchaseRecord[]>([])
  const [isLoadingRecords, setIsLoadingRecords] = useState(false)
  
  useEffect(() => {
    fetchBalance()
    fetchHistory()
    fetchMyProjects()
    fetchMyPurchases()
  }, [fetchBalance, fetchHistory, fetchMyProjects, fetchMyPurchases])
  
  const handleCloseProject = async () => {
    if (!projectToClose) return
    await closeProject(projectToClose)
    setProjectToClose(null)
  }
  
  const handleViewRecords = async (projectId: string, projectTitle: string) => {
    setRecordsProject({ id: projectId, title: projectTitle })
    setIsLoadingRecords(true)
    try {
      const res = await giftsApi.getProjectRecords(projectId)
      setPurchaseRecords(res.records)
    } catch {
      setPurchaseRecords([])
    } finally {
      setIsLoadingRecords(false)
    }
  }
  
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span>我的礼盒</span>
          </h2>
          <p className="text-muted-foreground mt-1">管理你的礼盒和积分</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/30">
          <Coins className="w-4 h-4 mr-2 text-amber-400" />
          <span className="text-amber-400 font-bold">{balance}</span>
          <span className="text-muted-foreground ml-1">积分</span>
        </Badge>
      </div>
      
      <Tabs defaultValue="purchases" className="space-y-6">
        <TabsList className="glass border-white/10 p-1">
          <TabsTrigger value="purchases" className="data-[state=active]:bg-white/10">
            <ShoppingBag className="w-4 h-4 mr-2" />已购买
          </TabsTrigger>
          <TabsTrigger value="projects" className="data-[state=active]:bg-white/10">
            <FolderOpen className="w-4 h-4 mr-2" />我发布的
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-white/10">
            <History className="w-4 h-4 mr-2" />积分记录
          </TabsTrigger>
        </TabsList>
        
        {/* Purchased Gifts */}
        <TabsContent value="purchases" className="space-y-4">
          {isLoadingMyPurchases ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          ) : myPurchases.length === 0 ? (
            <Card className="glass border-white/10">
              <CardContent className="py-16 text-center">
                <ShoppingBag className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">还没有购买过礼盒</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {myPurchases.map(purchase => (
                <Card key={purchase.id} className="glass border-white/10 card-hover">
                  <CardContent className="py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center">
                        <Gift className="w-5 h-5 text-blue-400" />
                      </div>
                      <div>
                        <p className="font-medium">{purchase.projectTitle}</p>
                        <p className="text-sm text-muted-foreground">
                          {purchase.projectPrice} 积分 · {new Date(purchase.purchasedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedContent(purchase.content)}
                      className="border-white/10 hover:bg-white/5"
                    >
                      <Eye className="w-4 h-4 mr-2" />查看内容
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* My Projects */}
        <TabsContent value="projects" className="space-y-4">
          {isLoadingMyProjects ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
            </div>
          ) : myProjects.length === 0 ? (
            <Card className="glass border-white/10">
              <CardContent className="py-16 text-center">
                <FolderOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">还没有发布过礼盒项目</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {myProjects.map(project => (
                <Card key={project.id} className="glass border-white/10 card-hover overflow-hidden">
                  <div className={`h-1 ${project.status === 'active' ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-white/10'}`} />
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{project.title}</CardTitle>
                      <Badge className={
                        project.status === 'active' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                        project.status === 'sold_out' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 
                        'bg-white/10 text-white/60'
                      }>
                        {project.status === 'active' ? '进行中' : project.status === 'sold_out' ? '已售罄' : '已关闭'}
                      </Badge>
                    </div>
                    <CardDescription>{project.description || '暂无描述'}</CardDescription>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="flex gap-6 text-sm">
                      <div className="flex items-center gap-2">
                        <Coins className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">价格:</span>
                        <span className="font-medium">{project.price}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">已售:</span>
                        <span className="font-medium">{project.totalCount - project.remainingCount} / {project.totalCount}</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="gap-2 pt-3 border-t border-white/5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewRecords(project.id, project.title)}
                      className="border-white/10 hover:bg-white/5"
                    >
                      <FileText className="w-4 h-4 mr-2" />查看领取记录
                    </Button>
                    {project.status === 'active' && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setProjectToClose(project.id)}
                        className="bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/30"
                      >
                        <XCircle className="w-4 h-4 mr-2" />关闭项目
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        {/* Points History */}
        <TabsContent value="history" className="space-y-4">
          {transactions.length === 0 ? (
            <Card className="glass border-white/10">
              <CardContent className="py-16 text-center">
                <History className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">暂无积分记录</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {transactions.map(tx => (
                <Card key={tx.id} className="glass border-white/10 card-hover">
                  <CardContent className="py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        tx.type === 'puzzle_reward' ? 'bg-green-500/20' :
                        tx.type === 'gift_purchase' ? 'bg-blue-500/20' : 'bg-purple-500/20'
                      }`}>
                        {tx.type === 'puzzle_reward' ? <Puzzle className="w-5 h-5 text-green-400" /> :
                         tx.type === 'gift_purchase' ? <Gift className="w-5 h-5 text-blue-400" /> :
                         <Settings className="w-5 h-5 text-purple-400" />}
                      </div>
                      <div>
                        <p className="font-medium">
                          {tx.type === 'puzzle_reward' ? '解谜奖励' :
                           tx.type === 'gift_purchase' ? '购买礼盒' :
                           tx.type === 'admin_adjust' ? '管理员调整' : tx.type}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {tx.description || '-'} · {new Date(tx.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <span className={`text-lg font-bold ${tx.amount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      {/* Content Dialog */}
      <Dialog open={!!selectedContent} onOpenChange={() => setSelectedContent(null)}>
        <DialogContent className="glass border-white/10">
          <DialogHeader>
            <DialogTitle>礼盒内容</DialogTitle>
            <DialogDescription>请妥善保存</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/30">
              <p className="font-mono text-lg break-all select-all bg-black/20 p-3 rounded-lg">{selectedContent}</p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setSelectedContent(null)} className="w-full">关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Close Project Confirmation */}
      <AlertDialog open={!!projectToClose} onOpenChange={() => setProjectToClose(null)}>
        <AlertDialogContent className="glass border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle>确认关闭项目？</AlertDialogTitle>
            <AlertDialogDescription>
              关闭后项目将不再显示在商城中，未售出的礼盒将无法被购买。此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10">取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleCloseProject} className="bg-red-500/80 hover:bg-red-500">确认关闭</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Purchase Records Dialog */}
      <Dialog open={!!recordsProject} onOpenChange={() => setRecordsProject(null)}>
        <DialogContent className="max-w-2xl glass border-white/10">
          <DialogHeader>
            <DialogTitle>领取记录</DialogTitle>
            <DialogDescription>{recordsProject?.title}</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {isLoadingRecords ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-10" />)}
              </div>
            ) : purchaseRecords.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">暂无领取记录</p>
            ) : (
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10 hover:bg-white/5">
                      <TableHead>用户</TableHead>
                      <TableHead>领取时间</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchaseRecords.map(record => (
                      <TableRow key={record.id} className="border-white/10 hover:bg-white/5">
                        <TableCell className="font-medium">{formatUser(record.buyerUsername, record.buyerId)}</TableCell>
                        <TableCell>{new Date(record.purchasedAt).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setRecordsProject(null)} className="w-full">关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
