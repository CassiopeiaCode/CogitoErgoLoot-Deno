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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">📦 我的礼盒</h2>
          <p className="text-muted-foreground">管理你的礼盒和积分</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2">
          💰 {balance} 积分
        </Badge>
      </div>
      
      <Tabs defaultValue="purchases">
        <TabsList>
          <TabsTrigger value="purchases">已购买</TabsTrigger>
          <TabsTrigger value="projects">我发布的</TabsTrigger>
          <TabsTrigger value="history">积分记录</TabsTrigger>
        </TabsList>
        
        {/* Purchased Gifts */}
        <TabsContent value="purchases" className="space-y-4">
          {isLoadingMyPurchases ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}
            </div>
          ) : myPurchases.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                还没有购买过礼盒
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {myPurchases.map(purchase => (
                <Card key={purchase.id}>
                  <CardContent className="py-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{purchase.projectTitle}</p>
                      <p className="text-sm text-muted-foreground">
                        {purchase.projectPrice} 积分 · {new Date(purchase.purchasedAt).toLocaleString()}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedContent(purchase.content)}
                    >
                      查看内容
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
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-32" />)}
            </div>
          ) : myProjects.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                还没有发布过礼盒项目
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {myProjects.map(project => (
                <Card key={project.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{project.title}</CardTitle>
                      <Badge variant={
                        project.status === 'active' ? 'default' :
                        project.status === 'sold_out' ? 'secondary' : 'outline'
                      }>
                        {project.status === 'active' ? '进行中' :
                         project.status === 'sold_out' ? '已售罄' : '已关闭'}
                      </Badge>
                    </div>
                    <CardDescription>{project.description || '暂无描述'}</CardDescription>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="flex gap-4 text-sm">
                      <span>价格: {project.price} 积分</span>
                      <span>已售: {project.totalCount - project.remainingCount} / {project.totalCount}</span>
                    </div>
                  </CardContent>
                  <CardFooter className="gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewRecords(project.id, project.title)}
                    >
                      查看领取记录
                    </Button>
                    {project.status === 'active' && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setProjectToClose(project.id)}
                      >
                        关闭项目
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
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                暂无积分记录
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {transactions.map(tx => (
                <Card key={tx.id}>
                  <CardContent className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium">
                        {tx.type === 'puzzle_reward' ? '🧩 解谜奖励' :
                         tx.type === 'gift_purchase' ? '🎁 购买礼盒' :
                         tx.type === 'admin_adjust' ? '⚙️ 管理员调整' : tx.type}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {tx.description || '-'} · {new Date(tx.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className={`font-bold ${tx.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>礼盒内容</DialogTitle>
            <DialogDescription>请妥善保存</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted p-4 rounded-lg">
              <p className="font-mono text-lg break-all select-all">{selectedContent}</p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setSelectedContent(null)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Close Project Confirmation */}
      <AlertDialog open={!!projectToClose} onOpenChange={() => setProjectToClose(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认关闭项目？</AlertDialogTitle>
            <AlertDialogDescription>
              关闭后项目将不再显示在商城中，未售出的礼盒将无法被购买。此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleCloseProject}>确认关闭</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Purchase Records Dialog */}
      <Dialog open={!!recordsProject} onOpenChange={() => setRecordsProject(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>领取记录</DialogTitle>
            <DialogDescription>
              {recordsProject?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {isLoadingRecords ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-10" />)}
              </div>
            ) : purchaseRecords.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">暂无领取记录</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>用户</TableHead>
                    <TableHead>领取时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchaseRecords.map(record => (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">{formatUser(record.buyerUsername, record.buyerId)}</TableCell>
                      <TableCell>{new Date(record.purchasedAt).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setRecordsProject(null)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
