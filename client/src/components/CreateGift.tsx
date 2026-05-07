import { useState } from 'react'
import { useGiftStore } from '@/stores/giftStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Gift, FileText, Coins, Package, Sparkles } from 'lucide-react'

interface CreateGiftProps {
  onSuccess?: () => void
}

export function CreateGift({ onSuccess }: CreateGiftProps) {
  const { isCreating, createProject } = useGiftStore()
  
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [contents, setContents] = useState('')
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!title.trim()) {
      toast.error('请输入标题')
      return
    }
    
    const priceNum = parseInt(price, 10)
    if (isNaN(priceNum) || priceNum < 1) {
      toast.error('价格必须大于0')
      return
    }
    
    const contentList = contents
      .split('\n')
      .map(c => c.trim())
      .filter(c => c.length > 0)
    
    if (contentList.length === 0) {
      toast.error('请输入至少一个礼盒内容')
      return
    }
    
    const success = await createProject(
      title.trim(),
      description.trim() || null,
      priceNum,
      contentList
    )
    
    if (success) {
      // Reset form
      setTitle('')
      setDescription('')
      setPrice('')
      setContents('')
      onSuccess?.()
    }
  }
  
  const contentCount = contents
    .split('\n')
    .map(c => c.trim())
    .filter(c => c.length > 0).length
  
  return (
    <Card className="glass border-white/10 overflow-hidden animate-fade-in">
      <div className="h-2 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500" />
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
            <Gift className="w-6 h-6 text-white" />
          </div>
          <div>
            <CardTitle className="text-xl">发布礼盒</CardTitle>
            <CardDescription>
              创建一个礼盒项目，每行一个兑换码或内容
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="flex items-center gap-2 text-sm">
              <FileText className="w-4 h-4 text-muted-foreground" />
              标题 <span className="text-red-400">*</span>
            </Label>
            <Input
              id="title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="例如：Steam 游戏兑换码"
              maxLength={100}
              className="bg-white/5 border-white/10 focus:border-blue-500/50"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-2 text-sm">
              <Sparkles className="w-4 h-4 text-muted-foreground" />
              描述
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="可选，描述礼盒内容"
              maxLength={500}
              rows={2}
              className="bg-white/5 border-white/10 focus:border-blue-500/50 resize-none"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="price" className="flex items-center gap-2 text-sm">
              <Coins className="w-4 h-4 text-muted-foreground" />
              价格 (积分) <span className="text-red-400">*</span>
            </Label>
            <Input
              id="price"
              type="number"
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder="每个礼盒的价格"
              min={1}
              max={10000}
              className="bg-white/5 border-white/10 focus:border-blue-500/50"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="contents" className="flex items-center gap-2 text-sm">
              <Package className="w-4 h-4 text-muted-foreground" />
              礼盒内容 <span className="text-red-400">*</span>
              {contentCount > 0 && (
                <span className="ml-auto px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs">
                  {contentCount} 个
                </span>
              )}
            </Label>
            <Textarea
              id="contents"
              value={contents}
              onChange={e => setContents(e.target.value)}
              placeholder="每行一个兑换码或内容&#10;例如：&#10;XXXXX-XXXXX-XXXXX&#10;YYYYY-YYYYY-YYYYY"
              rows={6}
              className="font-mono bg-white/5 border-white/10 focus:border-blue-500/50 resize-none"
            />
            <p className="text-xs text-muted-foreground">
              每行一个内容，将创建 <span className="text-white font-medium">{contentCount}</span> 个礼盒
            </p>
          </div>
          
          <Button 
            type="submit" 
            className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 btn-shine" 
            disabled={isCreating}
            size="lg"
          >
            {isCreating ? '创建中...' : '创建项目'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
