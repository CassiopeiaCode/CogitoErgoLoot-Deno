import { useEffect, useState } from 'react'
import { adminApi, type AdminUser, type GiftProject } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toast } from 'sonner'
import { Shield, Users, Coins, Package, ShoppingCart, LogOut, Settings, AlertTriangle, Lock } from 'lucide-react'

export function AdminPage() {
  const [token, setToken] = useState<string | null>(() => 
    localStorage.getItem('admin_token')
  )
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null)
  
  // Login form
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  
  // Data
  const [stats, setStats] = useState<{
    totalUsers: number
    totalPoints: number
    totalProjects: number
    totalPurchases: number
  } | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [projects, setProjects] = useState<GiftProject[]>([])
  const [isLoading, setIsLoading] = useState(false)
  
  // Adjust points dialog
  const [adjustUser, setAdjustUser] = useState<AdminUser | null>(null)
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustReason, setAdjustReason] = useState('')
  const [isAdjusting, setIsAdjusting] = useState(false)
  
  // Check if admin is configured
  useEffect(() => {
    adminApi.getStatus()
      .then(res => setIsConfigured(res.configured))
      .catch(() => setIsConfigured(false))
  }, [])
  
  // Load data when logged in
  useEffect(() => {
    if (token) {
      loadData()
    }
  }, [token])
  
  const loadData = async () => {
    if (!token) return
    setIsLoading(true)
    
    try {
      const [statsRes, usersRes, projectsRes] = await Promise.all([
        adminApi.getStats(token),
        adminApi.getUsers(token),
        adminApi.getProjects(token),
      ])
      
      setStats(statsRes.stats)
      setUsers(usersRes.users)
      setProjects(projectsRes.projects)
    } catch (err) {
      if (err instanceof Error && err.message.includes('401')) {
        handleLogout()
        toast.error('登录已过期，请重新登录')
      }
    } finally {
      setIsLoading(false)
    }
  }
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoggingIn(true)
    
    try {
      const res = await adminApi.login(username, password)
      setToken(res.token)
      localStorage.setItem('admin_token', res.token)
      setUsername('')
      setPassword('')
      toast.success('登录成功')
    } catch {
      // Error already shown by API
    } finally {
      setIsLoggingIn(false)
    }
  }
  
  const handleLogout = () => {
    if (token) {
      adminApi.logout(token).catch(() => {})
    }
    setToken(null)
    localStorage.removeItem('admin_token')
    setStats(null)
    setUsers([])
    setProjects([])
  }
  
  const handleAdjustPoints = async () => {
    if (!token || !adjustUser) return
    
    const amount = parseInt(adjustAmount, 10)
    if (isNaN(amount) || amount === 0) {
      toast.error('请输入有效的调整数量')
      return
    }
    
    setIsAdjusting(true)
    try {
      await adminApi.adjustPoints(token, adjustUser.id, amount, adjustReason || undefined)
      toast.success('积分调整成功')
      setAdjustUser(null)
      setAdjustAmount('')
      setAdjustReason('')
      loadData()
    } catch {
      // Error already shown
    } finally {
      setIsAdjusting(false)
    }
  }
  
  const handleCloseProject = async (projectId: string) => {
    if (!token) return
    
    try {
      await adminApi.closeProject(token, projectId)
      toast.success('项目已关闭')
      loadData()
    } catch {
      // Error already shown
    }
  }
  
  // Not configured
  if (isConfigured === false) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Card className="max-w-md glass border-white/10">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-white" />
            </div>
            <CardTitle>管理功能未配置</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-center">
              请在服务器环境变量中配置 ADMIN_USERNAME 和 ADMIN_PASSWORD
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  // Loading config status
  if (isConfigured === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 rounded-full border-4 border-blue-500/30 border-t-blue-500 animate-spin" />
      </div>
    )
  }
  
  // Login form
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Card className="w-full max-w-md glass border-white/10 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-4">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl">管理后台</CardTitle>
            <CardDescription>请输入管理员凭据</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">用户名</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoComplete="username"
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="bg-white/5 border-white/10"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500" 
                disabled={isLoggingIn}
              >
                {isLoggingIn ? '登录中...' : '登录'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Admin dashboard
  return (
    <div className="min-h-screen p-8 animate-fade-in">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">管理后台</h1>
              <p className="text-muted-foreground">系统管理与数据统计</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={handleLogout}
            className="border-white/10 hover:bg-white/5"
          >
            <LogOut className="w-4 h-4 mr-2" />
            退出登录
          </Button>
        </div>
        
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="glass border-white/10 card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-400" />
                  </div>
                  <p className="text-sm text-muted-foreground">总用户数</p>
                </div>
                <p className="text-3xl font-bold">{stats.totalUsers}</p>
              </CardContent>
            </Card>
            <Card className="glass border-white/10 card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <Coins className="w-5 h-5 text-amber-400" />
                  </div>
                  <p className="text-sm text-muted-foreground">流通积分</p>
                </div>
                <p className="text-3xl font-bold">{stats.totalPoints}</p>
              </CardContent>
            </Card>
            <Card className="glass border-white/10 card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Package className="w-5 h-5 text-purple-400" />
                  </div>
                  <p className="text-sm text-muted-foreground">礼盒项目</p>
                </div>
                <p className="text-3xl font-bold">{stats.totalProjects}</p>
              </CardContent>
            </Card>
            <Card className="glass border-white/10 card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 text-green-400" />
                  </div>
                  <p className="text-sm text-muted-foreground">总购买数</p>
                </div>
                <p className="text-3xl font-bold">{stats.totalPurchases}</p>
              </CardContent>
            </Card>
          </div>
        )}
        
        {/* Tabs */}
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="glass border-white/10 p-1">
            <TabsTrigger value="users" className="data-[state=active]:bg-white/10">
              <Users className="w-4 h-4 mr-2" />用户管理
            </TabsTrigger>
            <TabsTrigger value="projects" className="data-[state=active]:bg-white/10">
              <Package className="w-4 h-4 mr-2" />礼盒项目
            </TabsTrigger>
          </TabsList>
          
          {/* Users */}
          <TabsContent value="users">
            {isLoading ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : (
              <Card className="glass border-white/10 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10 hover:bg-white/5">
                      <TableHead>用户名</TableHead>
                      <TableHead>积分余额</TableHead>
                      <TableHead>累计获得</TableHead>
                      <TableHead>注册时间</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map(user => (
                      <TableRow key={user.id} className="border-white/10 hover:bg-white/5">
                        <TableCell className="font-medium">
                          {user.username} 
                          <span className="text-muted-foreground ml-1">(ID: {user.id})</span>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                            {user.pointsBalance}
                          </Badge>
                        </TableCell>
                        <TableCell>{user.totalEarned}</TableCell>
                        <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setAdjustUser(user)}
                            className="border-white/10 hover:bg-white/5"
                          >
                            <Settings className="w-4 h-4 mr-1" />
                            调整积分
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>
          
          {/* Projects */}
          <TabsContent value="projects">
            {isLoading ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : (
              <Card className="glass border-white/10 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10 hover:bg-white/5">
                      <TableHead>标题</TableHead>
                      <TableHead>发布者</TableHead>
                      <TableHead>价格</TableHead>
                      <TableHead>销量</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projects.map(project => (
                      <TableRow key={project.id} className="border-white/10 hover:bg-white/5">
                        <TableCell className="font-medium">{project.title}</TableCell>
                        <TableCell>
                          {project.creatorUsername}
                          <span className="text-muted-foreground ml-1">(ID: {project.creatorId})</span>
                        </TableCell>
                        <TableCell>{project.price}</TableCell>
                        <TableCell>{project.totalCount - project.remainingCount} / {project.totalCount}</TableCell>
                        <TableCell>
                          <Badge className={
                            project.status === 'active' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                            project.status === 'sold_out' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 
                            'bg-white/10 text-white/60'
                          }>
                            {project.status === 'active' ? '进行中' :
                             project.status === 'sold_out' ? '已售罄' : '已关闭'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {project.status === 'active' && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleCloseProject(project.id)}
                              className="bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/30"
                            >
                              关闭
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>
        </Tabs>
        
        {/* Adjust Points Dialog */}
        <Dialog open={!!adjustUser} onOpenChange={() => setAdjustUser(null)}>
          <DialogContent className="glass border-white/10">
            <DialogHeader>
              <DialogTitle>调整积分</DialogTitle>
              <DialogDescription>
                为用户 {adjustUser?.username} (ID: {adjustUser?.id}) 调整积分
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <p className="text-sm text-muted-foreground mb-1">当前余额</p>
                <p className="text-2xl font-bold text-amber-400">{adjustUser?.pointsBalance}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">调整数量</Label>
                <Input
                  id="amount"
                  type="number"
                  value={adjustAmount}
                  onChange={e => setAdjustAmount(e.target.value)}
                  placeholder="正数增加，负数扣除"
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">原因 (可选)</Label>
                <Input
                  id="reason"
                  value={adjustReason}
                  onChange={e => setAdjustReason(e.target.value)}
                  placeholder="调整原因"
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setAdjustUser(null)} className="border-white/10">取消</Button>
              <Button 
                onClick={handleAdjustPoints} 
                disabled={isAdjusting}
                className="bg-gradient-to-r from-blue-600 to-purple-600"
              >
                {isAdjusting ? '处理中...' : '确认调整'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
