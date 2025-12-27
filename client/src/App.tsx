import { useState, useEffect, useCallback } from 'react'
import { GamePage } from '@/components/GamePage'
import { GiftShop } from '@/components/GiftShop'
import { MyGifts } from '@/components/MyGifts'
import { CreateGift } from '@/components/CreateGift'
import { AdminPage } from '@/components/AdminPage'
import { PowIndicator } from '@/components/PowIndicator'
import { Toaster } from '@/components/ui/sonner'
import { useAuthStore } from '@/stores/authStore'
import { usePowStore } from '@/stores/powStore'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Puzzle, Gift, Package, PlusCircle, Settings, LogOut } from 'lucide-react'

type Page = 'game' | 'shop' | 'my-gifts' | 'create' | 'admin'

// URL path to page mapping
const pathToPage: Record<string, Page> = {
  '/': 'game',
  '/game': 'game',
  '/shop': 'shop',
  '/my-gifts': 'my-gifts',
  '/create': 'create',
  '/admin': 'admin',
}

const pageToPath: Record<Page, string> = {
  'game': '/',
  'shop': '/shop',
  'my-gifts': '/my-gifts',
  'create': '/create',
  'admin': '/admin',
}

const navItems = [
  { id: 'game' as Page, label: '解谜', icon: Puzzle },
  { id: 'shop' as Page, label: '商城', icon: Gift },
  { id: 'my-gifts' as Page, label: '我的', icon: Package },
  { id: 'create' as Page, label: '发布', icon: PlusCircle },
]

/**
 * Parse current URL to get page and optional project ID
 */
function parseUrl(): { page: Page; projectId?: string } {
  const path = window.location.pathname
  const searchParams = new URLSearchParams(window.location.search)
  const projectId = searchParams.get('project') || undefined
  
  // Check for /shop/:id pattern
  if (path.startsWith('/shop/')) {
    const id = path.slice(6) // Remove '/shop/'
    if (id) {
      return { page: 'shop', projectId: id }
    }
  }
  
  const page = pathToPage[path] || 'game'
  return { page, projectId }
}

/**
 * Main App component
 * Includes Toaster for global toast notifications
 * 
 * Requirements: 1.4, 9.4 - Display error messages and feedback
 */
function App() {
  const [currentPage, setCurrentPage] = useState<Page>(() => parseUrl().page)
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(() => parseUrl().projectId)
  const { isAuthenticated, user, checkAuth, logout } = useAuthStore()
  const { startPowTimer, stopPowTimer } = usePowStore()
  
  // Check auth on app mount (only once)
  useEffect(() => {
    checkAuth()
  }, [checkAuth])
  
  // Start/stop PoW timer based on auth state
  useEffect(() => {
    if (isAuthenticated) {
      startPowTimer()
    } else {
      stopPowTimer()
    }
    
    return () => {
      stopPowTimer()
    }
  }, [isAuthenticated, startPowTimer, stopPowTimer])
  
  // Handle browser back/forward
  useEffect(() => {
    const handlePopState = () => {
      const { page, projectId } = parseUrl()
      setCurrentPage(page)
      setSelectedProjectId(projectId)
    }
    
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])
  
  // Navigate to a page with URL update
  const navigateTo = useCallback((page: Page, projectId?: string) => {
    setCurrentPage(page)
    setSelectedProjectId(projectId)
    
    let path = pageToPath[page]
    if (page === 'shop' && projectId) {
      path = `/shop/${projectId}`
    }
    
    window.history.pushState({}, '', path)
  }, [])
  
  // Admin page is standalone
  if (currentPage === 'admin') {
    return (
      <>
        <div className="fixed top-4 left-4 z-50">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigateTo('game')}
            className="glass hover:bg-white/10 transition-all"
          >
            ← 返回游戏
          </Button>
        </div>
        <AdminPage />
        <Toaster position="top-right" richColors closeButton />
      </>
    )
  }
  
  return (
    <>
      <div className="min-h-screen">
        {/* Navigation */}
        {isAuthenticated && (
          <nav className="sticky top-0 z-40 glass border-b border-white/5">
            <div className="max-w-6xl mx-auto px-6 py-3">
              <div className="flex items-center justify-between">
                {/* Logo */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                    <Puzzle className="w-5 h-5 text-white" />
                  </div>
                  <span className="font-semibold text-lg hidden sm:block">Cogito Ergo Loot</span>
                </div>
                
                {/* Nav Items */}
                <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1">
                  {navItems.map((item) => {
                    const Icon = item.icon
                    const isActive = currentPage === item.id
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigateTo(item.id)}
                        className={`
                          flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                          transition-all duration-200
                          ${isActive 
                            ? 'bg-white/10 text-white shadow-lg' 
                            : 'text-white/60 hover:text-white hover:bg-white/5'
                          }
                        `}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="hidden sm:inline">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
                
                {/* Right Side */}
                <div className="flex items-center gap-3">
                  <PowIndicator />
                  
                  {/* User Info */}
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                        {user?.username?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm hidden sm:inline">
                      {user?.username}
                    </span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6 text-muted-foreground hover:text-white hover:bg-white/10"
                      onClick={logout}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigateTo('admin')}
                    className="text-white/60 hover:text-white hover:bg-white/10"
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </nav>
        )}
        
        {/* Page Content */}
        <main className={`${isAuthenticated ? 'p-6 md:p-8' : ''} animate-fade-in`}>
          <div className="max-w-6xl mx-auto">
            {currentPage === 'game' && <GamePage />}
            {currentPage === 'shop' && (
              <GiftShop 
                initialProjectId={selectedProjectId} 
                onProjectSelect={(id) => navigateTo('shop', id)}
              />
            )}
            {currentPage === 'my-gifts' && <MyGifts />}
            {currentPage === 'create' && (
              <div className="max-w-md mx-auto">
                <CreateGift onSuccess={() => navigateTo('my-gifts')} />
              </div>
            )}
          </div>
        </main>
      </div>
      <Toaster position="top-right" richColors closeButton />
    </>
  )
}

export default App
