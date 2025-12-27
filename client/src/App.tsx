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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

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
  const { isAuthenticated, checkAuth } = useAuthStore()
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
          <Button variant="outline" size="sm" onClick={() => navigateTo('game')}>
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
      <div className="min-h-screen bg-background">
        {/* Navigation */}
        {isAuthenticated && (
          <div className="border-b">
            <div className="max-w-6xl mx-auto px-8 py-2 flex items-center justify-between">
              <Tabs value={currentPage} onValueChange={(v) => navigateTo(v as Page)}>
                <TabsList>
                  <TabsTrigger value="game">🧩 解谜</TabsTrigger>
                  <TabsTrigger value="shop">🎁 商城</TabsTrigger>
                  <TabsTrigger value="my-gifts">📦 我的</TabsTrigger>
                  <TabsTrigger value="create">➕ 发布</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="flex items-center gap-4">
                <PowIndicator />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigateTo('admin')}
                >
                  管理后台
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {/* Page Content */}
        <div className={isAuthenticated ? 'p-8' : ''}>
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
      </div>
      <Toaster position="top-right" richColors closeButton />
    </>
  )
}

export default App
