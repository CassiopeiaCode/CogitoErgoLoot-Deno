import { create } from 'zustand'
import { giftsApi, type GiftProject, type PurchasedGift } from '@/lib/api'
import { toast } from 'sonner'

interface GiftState {
  // Marketplace
  projects: GiftProject[]
  isLoadingProjects: boolean
  
  // My projects
  myProjects: GiftProject[]
  isLoadingMyProjects: boolean
  
  // My purchases
  myPurchases: PurchasedGift[]
  isLoadingMyPurchases: boolean
  
  // Purchase state
  isPurchasing: boolean
  lastPurchasedContent: string | null
  
  // Create project state
  isCreating: boolean
  
  error: string | null
  
  // Actions
  fetchProjects: (limit?: number, offset?: number) => Promise<void>
  fetchMyProjects: () => Promise<void>
  fetchMyPurchases: () => Promise<void>
  purchaseGift: (projectId: string) => Promise<boolean>
  createProject: (title: string, description: string | null, price: number, contents: string[]) => Promise<boolean>
  closeProject: (projectId: string) => Promise<boolean>
  reset: () => void
}

export const useGiftStore = create<GiftState>((set, get) => ({
  projects: [],
  isLoadingProjects: false,
  myProjects: [],
  isLoadingMyProjects: false,
  myPurchases: [],
  isLoadingMyPurchases: false,
  isPurchasing: false,
  lastPurchasedContent: null,
  isCreating: false,
  error: null,
  
  fetchProjects: async (limit = 50, offset = 0) => {
    set({ isLoadingProjects: true, error: null })
    try {
      const response = await giftsApi.getProjects(limit, offset)
      set({ projects: response.projects, isLoadingProjects: false })
    } catch (err) {
      set({
        isLoadingProjects: false,
        error: err instanceof Error ? err.message : '获取礼盒列表失败',
      })
    }
  },
  
  fetchMyProjects: async () => {
    set({ isLoadingMyProjects: true, error: null })
    try {
      const response = await giftsApi.getMyProjects()
      set({ myProjects: response.projects, isLoadingMyProjects: false })
    } catch (err) {
      set({
        isLoadingMyProjects: false,
        error: err instanceof Error ? err.message : '获取我的项目失败',
      })
    }
  },
  
  fetchMyPurchases: async () => {
    set({ isLoadingMyPurchases: true, error: null })
    try {
      const response = await giftsApi.getMyPurchases()
      set({ myPurchases: response.purchases, isLoadingMyPurchases: false })
    } catch (err) {
      set({
        isLoadingMyPurchases: false,
        error: err instanceof Error ? err.message : '获取购买记录失败',
      })
    }
  },
  
  purchaseGift: async (projectId: string) => {
    set({ isPurchasing: true, error: null, lastPurchasedContent: null })
    try {
      const response = await giftsApi.purchaseGift(projectId)
      set({ 
        isPurchasing: false, 
        lastPurchasedContent: response.gift.content,
      })
      toast.success('购买成功！', {
        description: '礼盒内容已显示',
        duration: 3000,
      })
      // Refresh projects list
      get().fetchProjects()
      return true
    } catch (err) {
      set({
        isPurchasing: false,
        error: err instanceof Error ? err.message : '购买失败',
      })
      return false
    }
  },
  
  createProject: async (title, description, price, contents) => {
    set({ isCreating: true, error: null })
    try {
      await giftsApi.createProject(title, description, price, contents)
      set({ isCreating: false })
      toast.success('项目创建成功！')
      // Refresh my projects
      get().fetchMyProjects()
      return true
    } catch (err) {
      set({
        isCreating: false,
        error: err instanceof Error ? err.message : '创建失败',
      })
      return false
    }
  },
  
  closeProject: async (projectId: string) => {
    try {
      await giftsApi.closeProject(projectId)
      toast.success('项目已关闭')
      // Refresh my projects
      get().fetchMyProjects()
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '关闭失败')
      return false
    }
  },
  
  reset: () => set({
    projects: [],
    myProjects: [],
    myPurchases: [],
    isLoadingProjects: false,
    isLoadingMyProjects: false,
    isLoadingMyPurchases: false,
    isPurchasing: false,
    lastPurchasedContent: null,
    isCreating: false,
    error: null,
  }),
}))
